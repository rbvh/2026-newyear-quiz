#!/usr/bin/env python3
"""Cache the frozen pool's photos locally for the host picker."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
from urllib.parse import urlparse

from build_catalog import ROOT, POOL, build, image_path


def download(url):
    if urlparse(url).hostname != 'scrandle.com':
        raise ValueError('Unexpected photo host.')
    target = ROOT / image_path(url)
    if target.exists() and target.stat().st_size:
        return
    partial = target.with_suffix('.part')
    try:
        subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error',
                        '--retry', '2', '--max-time', '45', url, '-o', str(partial)], check=True)
        partial.replace(target)
    finally:
        partial.unlink(missing_ok=True)


def main():
    pool = json.loads(POOL.read_text())
    urls = sorted({item['images_new'][0] for pair in pool['pairs'] for item in pair['items']})
    (ROOT / 'media').mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as executor:
        for count, _ in enumerate(executor.map(download, urls), 1):
            if count % 10 == 0 or count == len(urls):
                print(f'{count}/{len(urls)} photos ready', flush=True)
    build()


if __name__ == '__main__':
    main()
