# Architecture

```mermaid
flowchart LR
  Screens[Overview / Library / Practice] --> State[VocabularyProvider]
  State --> API[Next.js route handlers]
  API --> Validate[Bounded JSON / origin / field validation]
  Validate --> Repo[VocabularyRepository]
  Repo --> DB[(PostgreSQL)]
  API --> Backup[Atomic JSON and CSV backups]
  Backup --> Host[Host input folder]
  Backup --> Mirror[Docker backup volume]
  Pack[Offline starter pack] --> State
  Startup[Container startup] --> Migrate[Versioned transactional migrations]
  Migrate --> DB
```

The shared provider loads once per app mount and keeps confirmed server data
across navigation. Mutations lock an individual word in the interface and only
replace local state after a successful response. A generation counter prevents
an older refresh response from overwriting newer mutation results. Errors and
retry actions are visible; no browser copy is treated as a successful database save.

HTTP handlers validate untrusted input and translate domain and PostgreSQL errors
into 400/403/404/409/500 responses. Error details stay on the server. Queries are
parameterized, and the repository owns field mapping and persistence. The
PostgreSQL pool is reused across development hot reloads and has connection and
statement timeouts.

Imports validate the complete batch first, then acquire a transaction-scoped
advisory lock and row locks. A normalized unique Dutch index closes concurrent
insert races. Merges preserve personal translation, notes, level and learning
history; they enrich missing metadata and combine lists and examples.
Edits carry the last observed update timestamp. A stale version returns 409.

Review requests have UUID idempotency keys. A row lock, review event insert and
schedule update share one transaction. Repeating the same successful request does
not increment learning history again. Review events are removed when their word
is deleted. The scheduling function is pure and can be verified independently.

The library renders at most 24 cards, supports Dutch collation, and stores filters
and page number in the URL. Import/export code loads only when requested; Excel
support is a separate lazy browser chunk. There are no decorative animation loops,
remote fonts or per-card embedded videos on initial load.

Migrations run before the production server starts. Failed migrations roll back
and prevent serving against a partially changed schema. Docker startup rebuilds
changed layers and waits for both database and HTTP health checks. Existing
volumes are not deleted or reset.
