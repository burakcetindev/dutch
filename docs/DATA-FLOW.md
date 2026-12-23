# Data flow

## Edit or add a word

```mermaid
sequenceDiagram
  participant UI as Word dialog
  participant State as Shared collection
  participant API as HTTP route
  participant Repo as Repository
  participant DB as PostgreSQL
  UI->>State: Validated form values
  State->>API: JSON + word ID + observed version
  API->>API: Validate origin, body size, types and bounds
  API->>Repo: Apply update
  Repo->>DB: BEGIN / SELECT FOR UPDATE
  alt Version is current
    Repo->>DB: UPDATE all mapped fields / COMMIT
    DB-->>State: Confirmed word
    State-->>UI: Update card and close dialog
  else Stale version, duplicate or database error
    Repo->>DB: ROLLBACK
    API-->>UI: Useful error, no optimistic success
    UI->>UI: Keep edited form values for retry
  end
```

## Practice

```mermaid
sequenceDiagram
  participant Learner
  participant UI as Practice session
  participant API as Review route
  participant DB as PostgreSQL
  UI->>UI: Snapshot due words + up to 5 new words
  UI-->>Learner: Show prompt without answer
  Learner->>UI: Reveal answer and choose rating
  UI->>API: Word, rating, unique request ID
  API->>DB: Lock word / insert idempotent event
  API->>API: Calculate next interval
  API->>DB: Update progress and review date / COMMIT
  API-->>UI: Confirmed word
  UI-->>Learner: Advance after save
  Note over UI,API: A failed request keeps the card; retry uses the same ID and rating.
```

## Import and backup

All supported files normalize to the same validated word format. JSON and CSV
share the parser between browser, CLI and backup recovery. Excel reads the first
worksheet and uses the same row normalization. Imports add metadata and preserve
existing progress; no input file is silently treated as a database replacement.

Backups read one consistent database query result, serialize complete word data,
and write temporary files before atomic renames in each configured directory.
A failed mirror is reported as a failed backup even if the primary copy succeeded.
Old snapshots are never removed by this operation. JSON snapshots preserve word
review counts and schedules; complete event-level recovery uses PostgreSQL dumps.
