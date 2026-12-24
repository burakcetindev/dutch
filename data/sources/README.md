# Vocabulary provenance and attribution

## Everyday Dutch: 4,000 dictionary lemmas

Definitions, selected examples, inflections and IPA are adapted from English
Wiktionary contributors through [Kaikki / Wiktextract](https://kaikki.org/dictionary/Dutch/).
The source was the 2026-10-01 Wiktionary dump, extracted 2026-10-30. Content is
adapted under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The [full legal text](../../public/data/lexicon/CC-BY-SA-4.0.txt) ships with the app.
Each word retains its Wiktionary source URL, attribution and license.

Frequency ordering comes from the University of Leipzig / Leipzig Corpora
Collection, distributed by [Leukeleu / dutch-words](https://github.com/leukeleu/dutch-words)
at revision `f6dd646623bf21037504c23aca37f38f261ac2a2`, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Its [full legal text](../../public/data/lexicon/CC-BY-4.0.txt) is also included.
Corpus rank is not a CEFR assessment or a guarantee of conversational frequency.

The offline transformation in `scripts/build-vocabulary.py` selects eligible
modern lemmas, excludes inflection-only/obsolete/offensive senses and quotations,
keeps short source glosses, structures known noun articles and forms, and retains
available bilingual examples. Editorial topic labels live in `topic-labels.json`.
No missing example, unknown gender or CEFR level is invented. A word can have
several senses and classes; primary displays are learning selections, not complete
dictionary entries. The adapted dictionary files are distributed under CC BY-SA 4.0.

Exact input URLs, dates, source hashes and adaptation notes are recorded in
[lexicon-provenance.json](lexicon-provenance.json). Generated chunks are in
`public/data/lexicon/`; the app installs those files without downloading a dictionary
at runtime. To regenerate from the same raw inputs:

```sh
python3 scripts/build-vocabulary.py /path/to/kaikki-Dutch.jsonl /path/to/dutch10000-utf8.txt
```

Compare inputs with the recorded hashes first. The upstream latest-dump URL can
change: a newer dump requires reviewing the resulting content, dates, version and
provenance together before publishing an updated pack.

## First steps: 165 entries

Starter Dutch headwords were selected and spelling-checked against the public
[OpenTaal word list](https://github.com/OpenTaal/opentaal-wordlist), revision
`b250510dda431785f962019167d1415198ff3905`. Creator: Stichting OpenTaal. Used under
its BSD 3-clause license; the unmodified text is in
[OpenTaal-LICENSE.txt](OpenTaal-LICENSE.txt) and `/data/OpenTaal-LICENSE.txt`.

English glosses, bilingual examples, topic assignments, noun annotations and
approximate learning bands were written for this app. They are not OpenTaal
dictionary definitions or claims of endorsement. The phrase `enkele reis` combines
two checked headwords. The starter pack also enriches legacy entries without
replacing personal annotations. The same pinned headwords inform the metadata
migration that fills missing parts of speech.

## Existing human pronunciation recordings

`public/audio/manifest.json` indexes 184 existing Dutch word recordings from
Wikimedia Commons, with original source page, creator and license per recording.
Four are cached locally as `pronunciation-0001.ogg` through `0004.ogg`; their
original filenames and creators are identified by the corresponding manifest
entries. Other URLs are remote and loaded on explicit playback (or optional
listening autoplay). No speech or music was generated.

The metadata indexer accepts CC0/public-domain, CC BY 3.0/4.0, and CC BY-SA 3.0/4.0.
Use each manifest entry’s specific license:
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/),
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
[CC0](https://creativecommons.org/publicdomain/zero/1.0/).
Recordings are unmodified. Attribution is also available in word details.

`scripts/fetch-pronunciations.py` refreshes a bounded Commons metadata index; it
does not bulk-download recordings. Preserve creator/license/source metadata and
review source availability before publishing changes. Commons can rate-limit or
remove files, so the interface reports playback failures without losing study data.

## Real-life A1–B2 lessons

The situation pack has 313 cards: 160 newly written everyday situations plus
153 additional starter entries. The original Dutch situations, English
translations and memory cues are supplied under CC BY 4.0. Raw editorial files
are in `data/editorial/a1.tsv` through `b2.tsv`; regenerate the pack with
`python3 scripts/build-situations.py`. Starter headword attribution above still
applies. This pack does not claim to be an officially graded CEFR dictionary.

Lesson labels are approximate editorial guides, stored separately from personal
word labels. Existing broad starter bands retain their lower-band chapter unless
one of the new situations provides a specific editorial lesson. New lesson
editions can correct supplied content while retaining personal examples, notes,
translations and review schedules. Missing dictionary examples remain empty;
these original lessons are an additional, identified source of context.
