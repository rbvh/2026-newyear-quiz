#!/usr/bin/env python3
"""Build a browser-readable catalogue from the frozen research pool."""
import hashlib
import json
from copy import deepcopy
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
POOL = ROOT / 'pool-2026-12-13.json'


def image_path(url):
    return 'media/' + hashlib.sha256(url.encode()).hexdigest()[:20] + '.webp'


def build():
    pool = json.loads(POOL.read_text())
    originals = {pair['id']: pair for pair in pool['pairs']}
    curated = json.loads((ROOT / 'curated-pairs.json').read_text())
    for pair in pool['pairs']:
        pair['rating_metric'] = ('scrandle-score' if all(item['rating_source'] == 'scrandle' for item in pair['items'])
                                 else 'archive-live-percentage')
    for spec in curated['pairs']:
        if spec['id'] in originals:
            raise ValueError('Curated pair IDs must be new.')
        items, origins = [], []
        for ref in spec['items']:
            original = originals[ref['pair_id']]
            item = original['items'][{'A': 0, 'B': 1}[ref['side']]]
            if item['rating_source'] != 'scrandle':
                raise ValueError('Only canonical Scrandle scores can be remixed; keep live archive pairs together.')
            items.append(deepcopy(item))
            origins.append({**ref, 'source': original['source']})
        if len(items) != 2 or items[0]['id'] == items[1]['id']:
            raise ValueError('A remix needs two distinct foods.')
        pool['pairs'].append({'id': spec['id'], 'batch': 'curated', 'source': pool['source_game'],
                              'game_date': None, 'category': spec['category'], 'remixed': True,
                              'rating_metric': 'scrandle-score', 'origins': origins, 'items': items})
    pool['favourite_pair_ids'] = curated['favourites']
    pool['recommended_pair_ids'] = curated['favourites'] + [pair['id'] for pair in curated['pairs']]
    for number, pair in enumerate(pool['pairs'], 1):
        pair['number'] = number
        for item in pair['items']:
            url = item['images_new'][0]
            if urlparse(url).hostname != 'scrandle.com':
                raise ValueError('Unexpected photo host in source pool.')
            item['local_image'] = image_path(url)
    target = ROOT / 'catalog.js'
    target.write_text('// Generated from the frozen pool and curated-pairs.json by build_catalog.py.\nwindow.FOOD_RATINGS_POOL = '
                      + json.dumps(pool, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'Built {len(pool["pairs"])} pairs in {target.name}')


if __name__ == '__main__':
    build()
