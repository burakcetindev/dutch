# How Woord works

| Operation                      | What happens                                                                                                                                                                                                                                                          |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open Adventure                 | The browser requests collection counts and learning totals. Woord uses your timezone and daily goal to show reviews, missions, streaks and XP.                                                                                                                        |
| Begin or resume a lesson       | The study service locks the learner, returns an active session if present, or saves a new deck. Scheduled sessions prioritize due words. Mixed practice rotates exercise formats and looks at the most recent format for each word.                                   |
| Answer a challenge             | The server grades the saved question and records one event per request ID. It returns the Dutch word, English meaning, example, feedback and XP. Choice feedback can also explain the other options.                                                                  |
| Reveal a recall card           | Woord provides the bilingual pair and example, then waits for Again, Hard, Got it, or Easy. These ratings inform FSRS on scheduled sessions.                                                                                                                          |
| Hear pronunciation             | Open Pronunciation after an answer or on a word card. Choose the word or Dutch example. Bundled recordings work offline. For read-aloud, Woord uses Dutch voices installed on the device. An attributed online recording is a separate action.                        |
| Practise freely                | Woord keeps the review date and records the attempt. XP is capped per word per day.                                                                                                                                                                                   |
| Track progress                 | Word history shows recent attempts for words still in your library. Three different days with Good or Easy results and a strong latest answer earn the Confident label. A latest miss shows Needs review. XP, streaks, exercise variety and milestones unlock badges. |
| Filter or edit the library     | PostgreSQL handles filters, search and pagination. Edits validate fields and check the version the browser edited so two windows cannot silently overwrite one another.                                                                                               |
| Install a pack or import words | Discover installs bundled, versioned packs. Settings imports user files. Both merge into the library and preserve existing learning schedules.                                                                                                                        |
| Change preferences             | Settings saves the daily goal, new word limit, timezone and recording autoplay in PostgreSQL. The display theme lives in browser storage.                                                                                                                             |
| Export, back up or restore     | Export offers JSON and CSV. Save State writes dated JSON backup files. Restoring validated full JSON replaces the active library and progress atomically after confirmation.                                                                                          |
| Check readiness                | `/api/health` runs a database probe. Docker waits for it during startup.                                                                                                                                                                                              |

Use `./scripts/start.sh` for the local Docker setup. For an existing development
database, use `npm run migrate` before `npm run dev`. Use `npm run db:catalog`
to install bundled packs into that database. Run `./scripts/test.sh` for a fresh,
isolated PostgreSQL database plus unit, integration and browser checks. Run
`npm run build` for the production bundle.

Read the [contribution and release instructions](../AGENTS.md) before pushing.
