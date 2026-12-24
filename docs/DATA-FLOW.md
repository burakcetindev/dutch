# Data flow

## Word edit

```mermaid
sequenceDiagram
  participant UI as Word card or dialog
  participant Provider
  participant API
  participant DB as PostgreSQL
  UI->>Provider: Fields and observed version
  Provider->>API: Bounded same-origin JSON
  API->>API: Validate fields and trusted host
  API->>DB: BEGIN / SELECT FOR UPDATE
  alt Current version
    API->>DB: UPDATE / COMMIT
    DB-->>Provider: Confirmed word and new version
    Provider-->>UI: Publish confirmed word, then unlock
    Provider->>API: Refresh bounded page and overview
  else Stale version or invalid data
    API->>DB: ROLLBACK
    API-->>UI: Useful 400 or 409 response
    UI->>UI: Keep form content and show error
  end
```

## A learning session

```mermaid
sequenceDiagram
  participant Learner
  participant UI
  participant API as Study service
  participant DB as PostgreSQL
  UI->>API: Start options and unique request ID
  API->>DB: Lock learner, resume active session or snapshot bounded deck
  API-->>UI: Prompt and choices without hidden answer
  Learner->>UI: Type, choose, or reveal and rate
  UI->>API: Session ID, position, answer, unique request ID
  API->>DB: Lock learner, session and word
  API->>API: Check request/position, grade snapshot, compute FSRS state
  API->>DB: Save event, schedule, capped daily XP, badges and next position
  API->>DB: COMMIT
  API-->>UI: Bilingual correction, XP and confirmed next state
  UI-->>Learner: Feedback, then next challenge
  Note over UI,DB: Refresh resumes persisted position; retries reuse the same request ID.
```

Only self-rated recall reveals an answer before grading. Typed/choice/article/
listening/cloze answers are checked on the server. Sessions are capped at 30
questions; UI presets are 5, 10 and 20. Free practice preserves scheduling, while
scheduled practice prioritizes due reviews and respects the new-word daily budget.
Completed results link back to a focused free-practice round for missed words.

## Word history and confidence

Progress requests eight entries at a time from `/api/learning/history`. The
server joins live vocabulary with its scored review events and returns the last
five attempts per word. The confidence label uses distinct local days with Good
or Easy results plus the latest grade. Repeating a word many times on the same
day adds attempts but only one recall day. A subsequent miss marks it for review.
Free practice counts as evidence and leaves the FSRS schedule unchanged.
Deleted words leave the word history because their events no longer point to a
library entry. Their activity still counts in progress totals.

## Content installation

Docker applies migrations, reads bundled manifests and validates all word files.
A pack-version lock prevents duplicate installation; the repository merges data
and marks the pack installed in the same transaction. Importing content never
replaces personal translations or resets progress. Dictionary source links,
licenses, article labels and frequency ranks travel with each word.

## Backup and recovery

A complete JSON export reads all tables from one consistent snapshot. Dated host
and mirror backups retain older versions. CSV is a spreadsheet-safe word export,
not a substitute for complete game recovery.

The recovery screen previews a complete version 2 file and requires `RESTORE`.
The server validates its shape, settings, scheduler states and session snapshots,
then replaces all dependent records in one transaction. Invalid foreign keys,
duplicates or malformed records cause rollback. The ordinary import path is a
separate merge operation and cannot silently replace the collection.
