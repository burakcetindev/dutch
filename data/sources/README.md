# Starter vocabulary provenance

The 165-entry starter pack lives in `public/data/starter.json`.
Dutch headwords were selected and spelling-checked against the public
[OpenTaal word list](https://github.com/OpenTaal/opentaal-wordlist),
revision `b250510dda431785f962019167d1415198ff3905`.
Creator: Stichting OpenTaal. Used under its BSD 3-clause license.
The original, unmodified license is included in `OpenTaal-LICENSE.txt`
and served at `/data/OpenTaal-LICENSE.txt`.

English glosses, bilingual example sentences, topic assignments, noun article
annotations and learning bands were written for this app. They are adaptations,
not OpenTaal dictionary definitions or claims of OpenTaal endorsement.
CEFR groupings are approximate, not certified. The pack covers daily life, food,
travel, housing, health, work, time, conversation, verbs, weather and descriptions.
The phrase `enkele reis` combines two checked headwords.

Headwords use lemma form; noun articles appear in the part-of-speech annotation
and personal note. This lets imports enrich an existing bare lemma without
creating a second entry just because the starter pack includes an article.
Existing translations, notes, progress and scheduling are preserved on re-import.
No network connection is required to add or practise the pack.

The same pinned list also checks the 82 legacy lemmas in
`migrations/003_legacy_word_metadata.sql`. This migration fills only missing
part-of-speech metadata; it never replaces existing personal annotations.
