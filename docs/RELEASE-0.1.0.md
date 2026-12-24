# Woord 0.1.0

A complete Dutch vocabulary learning release with a private PostgreSQL collection,
practical A1–B2 lessons, persistent games and a polished animated interface.

## Learn through everyday situations

- 4,000 sourced dictionary lemmas plus starter and real-life lesson packs.
- 313 A1–B2 lesson cards, including 160 newly written Dutch situations and English translations.
- Separate editorial lesson levels, memory cues, personal example editing and focused word practice.
- Recommended lessons, favorites, pause controls and an interactive recalled-word collection.

## A more playful learning loop

- Seven practice choices: mixed, typing, multiple choice, de/het, recall, listening and sentence gaps.
- Persistent sessions, current/best answer combos, contextual corrections and mistake rounds.
- Daily missions, a daily-goal stamp, XP, streaks, badges and a level passport.
- Route transitions, card entrances, example flips, button feedback and finite celebrations.
- Reduced-motion support and responsive desktop/mobile layouts.

## Reliability and privacy

- FSRS scheduling, transactional saves, repeat-request safety and stale-edit protection.
- Small dashboard responses and database pagination for the larger word library.
- Versioned lesson updates preserve personal examples, translations, notes and progress.
- Complete JSON recovery, retained local/mirror backups and rollback for invalid recovery files.
- Loopback Docker ports, trusted-host/origin checks and private-file exclusions.
- All authored source modules stay below 500 lines.

## Run or update

Start Docker Desktop, check out `main` or tag `v0.1.0`, then run:

```sh
./scripts/start.sh
```

Open http://localhost:3000. Startup rebuilds the app, applies migrations and installs
bundled packs without resetting the existing database volume. Keep `.env`, personal
files and the PostgreSQL volume local. Do not remove the data volume when updating.

Verification: 63 unit/filesystem/database tests, 16 Chromium browser tests,
TypeScript, ESLint, privacy/module-size checks, production Docker startup and
GitHub Actions. Demo screenshots contain public vocabulary and synthetic activity.
Lesson levels are approximate editorial guides, not certified CEFR assessments.
Some licensed human recordings load from Wikimedia Commons when played.
