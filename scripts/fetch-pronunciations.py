#!/usr/bin/env python3
"""Index a bounded set of existing, openly licensed Dutch word recordings.

No speech is generated or bulk-downloaded. Playback is an explicit user action.
Per-file authors, source pages and licenses are retained.
Usage: python3 scripts/fetch-pronunciations.py /path/to/kaikki-Dutch.jsonl
"""
import html
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request
import urllib.error

ROOT = pathlib.Path('public/audio')
AGENT = 'DutchVocabularyNotebook/0.3 (offline educational pronunciation cache)'
ALLOWED = {'CC0', 'CC0 1.0', 'Public domain', 'CC BY 4.0', 'CC BY-SA 4.0', 'CC BY 3.0', 'CC BY-SA 3.0'}


def fetch(url):
    request = urllib.request.Request(url, headers={'User-Agent': AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 2:
                raise
            time.sleep(max(5, min(60, int(error.headers.get('Retry-After', '15')))))


def text(value):
    return html.unescape(re.sub('<[^>]+>', '', value or '')).strip()


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    selected = {}
    for path in pathlib.Path('public/data/lexicon').glob('words-*.json'):
        for word in json.loads(path.read_text()):
            selected[word['dutch']] = word['frequencyRank']
    recordings = {}
    for line in pathlib.Path(sys.argv[1]).open():
        entry = json.loads(line)
        word = entry.get('word')
        if word not in selected or entry.get('lang_code') != 'nl':
            continue
        for sound in entry.get('sounds', []):
            name = sound.get('audio', '')
            if re.match(r'(?i)^nl[-_].+\.ogg$', name):
                recordings.setdefault(word, name)
                break
    candidates = sorted(recordings, key=lambda word: selected[word])[:200]
    result = {}
    for offset in range(0, len(candidates), 25):
        batch = candidates[offset:offset+25]
        titles = '|'.join('File:' + recordings[word] for word in batch)
        query = urllib.parse.urlencode({'action':'query', 'format':'json', 'prop':'imageinfo', 'iiprop':'url|extmetadata|size|mediatype', 'titles':titles})
        info = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + query))
        pages = {page['title'].removeprefix('File:').replace('_',' '):page for page in info.get('query',{}).get('pages',{}).values()}
        jobs = []
        for word in batch:
            page = pages.get(recordings[word].replace('_',' '))
            if not page or not page.get('imageinfo'):
                continue
            item = page['imageinfo'][0]
            metadata = item.get('extmetadata', {})
            license_name = text(metadata.get('LicenseShortName', {}).get('value'))
            if license_name not in ALLOWED or item.get('mediatype') != 'AUDIO' or item.get('size', 1000001) > 250000:
                continue
            index = candidates.index(word) + 1
            filename = f'pronunciation-{index:04d}.ogg'
            entry = {'url':'/audio/' + filename, 'sourceUrl':item['descriptionurl'], 'license':license_name, 'attribution':text(metadata.get('Artist',{}).get('value'))[:450] or 'Wikimedia Commons contributor'}
            jobs.append((word, item['url'], filename, entry))
        for word, url, filename, entry in jobs:
            entry['url'] = '/audio/' + filename if (ROOT / filename).exists() else url.split('?')[0]
            result[word] = entry
        (ROOT / 'manifest.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
        print(f'Cached {len(result)} attributed recordings', flush=True)
        time.sleep(0.25)
    print('Completed:', len(result))


if __name__ == '__main__':
    main()
