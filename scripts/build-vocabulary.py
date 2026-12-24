#!/usr/bin/env python3
"""Build attributed learning packs from pinned public lexical and frequency sources.

Usage: python3 scripts/build-vocabulary.py /path/to/kaikki-Dutch.jsonl /path/to/dutch10000-utf8.txt
Downloads are deliberately separate from this reproducible, offline transformation.
"""
import collections
import hashlib
import json
import pathlib
import re
import sys
import urllib.parse

REJECT_TAGS = {'obsolete', 'archaic', 'vulgar', 'offensive', 'derogatory', 'rare', 'dated', 'historical', 'nonstandard'}
POS = {'noun': 'noun', 'verb': 'verb', 'adj': 'adjective', 'adv': 'adverb', 'prep': 'preposition', 'pron': 'pronoun', 'num': 'number', 'conj': 'conjunction', 'det': 'determiner', 'intj': 'interjection', 'phrase': 'expression', 'article': 'article'}
PREFERRED_POS = {'de':'article','het':'article','een':'article','zijn':'verb','haar':'pron','dat':'pron','die':'pron','dit':'pron','deze':'det','ons':'pron','hun':'pron','welke':'det','geen':'det','meer':'adv','maar':'conj','bij':'prep','voor':'prep','naar':'prep','om':'prep','of':'conj','als':'conj','over':'prep','tot':'prep','door':'prep','aan':'prep','uit':'prep','zo':'adv','je':'pron','we':'pron','ze':'pron'}
SOURCE = {'id': 'wiktionary-20261001', 'license': 'CC-BY-SA-4.0', 'attribution': 'English Wiktionary contributors, extracted by Kaikki.org / Wiktextract. Selected senses and formatting adapted for this app.'}


def clean(value):
    return re.sub(r'\s+', ' ', value or '').strip()


def noun_article(entry):
    for head in entry.get('head_templates', []):
        if head.get('name') != 'nl-noun':
            continue
        gender = head.get('args', {}).get('1', '')
        genders = set(gender.replace('mf', 'm,f').split(','))
        if 'n' in genders and genders & {'m', 'f', 'c'}:
            return 'de/het'
        if genders == {'n'}:
            return 'het'
        if genders and genders <= {'m', 'f', 'c', 'mfbysense', 'p'}:
            return 'de'
    return None


def useful_senses(entry):
    return [sense for sense in entry.get('senses', [])
            if not sense.get('alt_of') and (not sense.get('form_of') or entry.get('pos') == 'article')
            and not set(sense.get('tags', [])) & REJECT_TAGS
            and any(0 < len(clean(gloss)) <= 220 for gloss in sense.get('glosses', []))]


def examples(senses):
    result = []
    for sense in senses:
        for example in sense.get('examples', []):
            nl = clean(example.get('text'))
            en = clean(example.get('translation') or example.get('english'))
            if example.get('ref') or example.get('type') == 'quotation':
                continue
            if 5 <= len(nl) <= 220 and 3 <= len(en) <= 250:
                result.append({'nl': nl, 'en': en})
    return result


def inflections(entry):
    forms = entry.get('forms', [])
    result = {}
    for form in forms:
        tags = set(form.get('tags', []))
        value = clean(form.get('form'))
        if not value or len(value) > 80 or tags & {'obsolete', 'archaic', 'alternative'}:
            continue
        if tags == {'plural'}:
            result.setdefault('plural', value)
        if {'past', 'participle'} <= tags:
            result.setdefault('pastParticiple', value)
    ipa = next((sound['ipa'] for sound in entry.get('sounds', []) if sound.get('ipa', '').startswith('/')), None)
    if ipa:
        result['ipa'] = ipa
    return result


def build(dictionary, frequency):
    ranks = {}
    for index, line in enumerate(frequency.read_text().splitlines(), 1):
        ranks.setdefault(line.strip().lower(), index)
    candidates = collections.defaultdict(list)
    for line in dictionary.open():
        entry = json.loads(line)
        word, pos = entry.get('word', ''), entry.get('pos')
        if entry.get('lang_code') != 'nl' or pos not in POS or word not in ranks:
            continue
        if word != word.lower() or not re.fullmatch(r'[a-zà-ÿ][a-zà-ÿ-]{1,39}', word):
            continue
        senses = useful_senses(entry)
        if not senses:
            continue
        candidates[word].append((entry, senses, examples(senses)))
    audio_path = pathlib.Path('public/audio/manifest.json')
    audio = json.loads(audio_path.read_text()) if audio_path.exists() else {}
    topic_labels = json.loads(pathlib.Path('data/sources/topic-labels.json').read_text())
    words = []
    for word in sorted(candidates, key=lambda value: ranks[value])[:4000]:
        # Prefer an entry with context; keep alternate senses and word classes explicit.
        variants = sorted(candidates[word], key=lambda value: (value[0]['pos'] != PREFERRED_POS.get(word, value[0]['pos']), list(POS).index(value[0]['pos']), not bool(value[2])))
        entry, senses, sentences = variants[0]
        meanings = list(dict.fromkeys(clean(gloss) for sense in senses for gloss in sense.get('glosses', []) if 0 < len(clean(gloss)) <= 220))[:4]
        classes = list(dict.fromkeys(POS[value[0]['pos']] for value in variants))
        article = noun_article(entry) if entry['pos'] == 'noun' else None
        rank = ranks[word]
        topic = 'Core words' if rank <= 1000 else 'Everyday words' if rank <= 4000 else 'Build your range'
        item = {'id': 'lexicon-' + word, 'dutch': word, 'english': meanings[0], 'meanings': meanings,
                'pos': ' / '.join(classes), 'level': 'unassessed', 'categories': [name for name, lemmas in topic_labels.items() if word in lemmas] or [topic],
                'frequencyRank': rank, 'progress': 'new', 'packId': 'lexicon',
                'source': {**SOURCE, 'url': 'https://en.wiktionary.org/wiki/' + urllib.parse.quote(word, safe='') + '#Dutch'}}
        if word in audio:
            item['audio'] = audio[word]
        if article:
            item['article'] = article
        if sentences:
            item['example'] = sentences[0]
            item['practice'] = [f"{pair['nl']} | {pair['en']}" for pair in sentences[1:3]]
        forms = inflections(entry)
        if forms:
            item['forms'] = forms
        words.append(item)
    return words


def main():
    dictionary, frequency = map(pathlib.Path, sys.argv[1:3])
    words = build(dictionary, frequency)
    if len(words) < 3000:
        raise ValueError('Too few eligible lemmas: check the source extraction before publishing.')
    root = pathlib.Path('public/data/lexicon')
    root.mkdir(parents=True, exist_ok=True)
    chunks = []
    for offset in range(0, len(words), 250):
        name = f'words-{offset // 250 + 1:02d}.json'
        path = root / name
        path.write_text('[\n' + ',\n'.join(json.dumps(word, ensure_ascii=False, separators=(',', ':')) for word in words[offset:offset+250]) + '\n]\n')
        chunks.append(name)
    manifest = {'id': 'lexicon', 'version': '2026-10-01.2', 'title': 'Everyday Dutch lexicon', 'count': len(words),
                'withExamples': sum('example' in word for word in words), 'withArticles': sum('article' in word for word in words),
                'files': chunks, 'license': 'CC-BY-SA-4.0', 'source': SOURCE}
    (root / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    provenance = {'dictionary': {'url': 'https://kaikki.org/dictionary/Dutch/kaikki.org-dictionary-Dutch.jsonl', 'dump': '2026-10-01', 'extraction': '2026-10-30', 'sha256': hashlib.sha256(dictionary.read_bytes()).hexdigest()},
                  'frequency': {'url': 'https://github.com/leukeleu/dutch-words', 'revision': 'f6dd646623bf21037504c23aca37f38f261ac2a2', 'attribution': 'University of Leipzig / Leipzig Corpora Collection; distributed by Leukeleu', 'license': 'CC-BY-4.0', 'sha256': hashlib.sha256(frequency.read_bytes()).hexdigest()},
                  'adaptation': 'Frequency-selected lemmas, selected modern senses, structured articles and inflections; quotations excluded. Editorial topic labels are supplied separately; licensed human recordings have per-file attribution in public/audio/manifest.json.', 'manifest': manifest}
    pathlib.Path('data/sources/lexicon-provenance.json').write_text(json.dumps(provenance, indent=2) + '\n')
    print(json.dumps({key: manifest[key] for key in ['count', 'withExamples', 'withArticles']}, indent=2))


if __name__ == '__main__':
    main()
