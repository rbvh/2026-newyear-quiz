#!/usr/bin/env python3
"""Download public Originle archive clues for this local quiz (Python 3.9+)."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parent


def download(url, destination):
    destination.parent.mkdir(parents=True, exist_ok=True)
    partial = destination.with_suffix(destination.suffix + '.part')
    try:
        subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error',
                        '--retry', '2', '--max-time', '120', url, '-o', str(partial)], check=True)
        partial.replace(destination)
    finally:
        partial.unlink(missing_ok=True)


def assignment(source):
    """The public day.js contains a JSON object; never execute downloaded code."""
    return json.loads(source[source.index('{'):source.rindex('}') + 1])


def timecode(seconds):
    ms = round(seconds * 1000)
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}.{ms % 1000:03}'


def import_guest(slug, refresh=False):
    page = f'https://originle.io/{slug}/'
    with tempfile.TemporaryDirectory(prefix='originle-') as temporary:
        metadata = Path(temporary) / 'day.js'
        download(urljoin(page, 'day.js'), metadata)
        day = assignment(metadata.read_text())
        if not day.get('clues') or not day.get('country'):
            raise ValueError(f'No published guest at {page}')
        caption_file = Path(temporary) / 'captions.js'
        # Captions are an optional extra; the videos do not depend on them.
        captions = {}
        try:
            download(urljoin(page, 'captions.js'), caption_file)
            captions = assignment(caption_file.read_text())
        except (subprocess.CalledProcessError, ValueError):
            print(f'No captions for {slug}; keeping video playback available.')
        guest = {'id': slug, 'name': day['name'], 'country': day['country'],
                 'edition': day.get('edition', ''), 'source': page, 'clues': []}
        def import_clip(clip_id, title, basename):
            if not re.fullmatch(r'[a-zA-Z0-9_-]+', clip_id):
                raise ValueError('Unexpected clip ID in source metadata.')
            url = day.get('clipSources', {}).get(clip_id) or urljoin(page, f"{day.get('assetBase', 'assets/')}clips/{clip_id}.mp4")
            if not url.startswith('https://'):
                raise ValueError('Expected an HTTPS video URL.')
            local = ROOT / 'media' / slug / f'{basename}.mp4'
            if refresh or not local.exists():
                download(url, local)
            record = {'id': clip_id, 'title': title.title(),
                      'src': 'rounds/originle/' + local.relative_to(ROOT).as_posix(),
                      'source': url, 'bytes': local.stat().st_size,
                      'sha256': hashlib.sha256(local.read_bytes()).hexdigest()}
            if shutil.which('ffprobe'):
                probe = json.loads(subprocess.check_output([
                    'ffprobe', '-v', 'error', '-show_entries',
                    'format=duration:stream=codec_type,width,height', '-of', 'json', str(local)]))
                video = next(stream for stream in probe['streams'] if stream['codec_type'] == 'video')
                record.update(duration=round(float(probe['format']['duration']), 3),
                              width=video['width'], height=video['height'],
                              hasAudio=any(stream['codec_type'] == 'audio' for stream in probe['streams']))
            if shutil.which('ffmpeg'):
                poster = local.with_suffix('.jpg')
                if refresh or not poster.exists():
                    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(local),
                                    '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '3',
                                    '-update', '1', str(poster)], check=True)
                record['poster'] = 'rounds/originle/' + poster.relative_to(ROOT).as_posix()
            if captions.get(clip_id):
                vtt = local.with_suffix('.vtt')
                lines = ['WEBVTT', '']
                for cue in captions[clip_id]:
                    lines += [f"{timecode(cue['start'])} --> {timecode(cue['end'])}", cue['text'], '']
                vtt.write_text('\n'.join(lines), encoding='utf-8')
                record['captions'] = 'rounds/originle/' + vtt.relative_to(ROOT).as_posix()
            return record

        for number, clue in enumerate(day['clues'], 1):
            record = import_clip(clue[0], clue[1], f'hint-{number:02}')
            guest['clues'].append({'number': number, **record})
            print(f'{slug}: clue {number}/{len(day["clues"])} ready ({record["bytes"]:,} bytes)', flush=True)
        guest['intro'] = dict(guest['clues'][0])
        if not day.get('reveal'):
            raise ValueError(f'No published reveal video at {page}')
        guest['reveal'] = import_clip(day['reveal'], 'The reveal', 'reveal')
        print(f'{slug}: welcome and reveal ready', flush=True)
        return guest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('guests', nargs='+', help='Published archive slugs, e.g. mattias tugi')
    parser.add_argument('--refresh', action='store_true', help='Replace previously downloaded videos')
    args = parser.parse_args()
    if not shutil.which('curl'):
        parser.error('curl is required to download public files.')
    if any(not re.fullmatch(r'[a-z][a-z0-9-]{0,63}', slug) for slug in args.guests):
        parser.error('Guest slugs must contain lowercase letters, digits or hyphens.')
    target = ROOT / 'guests.json'
    guests = json.loads(target.read_text()) if target.exists() else {}
    for slug in args.guests:
        guests[slug] = import_guest(slug, args.refresh)
    target.write_text(json.dumps(guests, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    (ROOT / 'guests.js').write_text('// Generated by download.py. Includes host answers.\nwindow.ORIGINLE_GUESTS = '
                                   + json.dumps(guests, indent=2, ensure_ascii=False) + ';\n', encoding='utf-8')


if __name__ == '__main__':
    main()
