<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Find your way around Woord

- Start with [system design](docs/ARCHITECTURE.md), [data flow](docs/DATA-FLOW.md), and [operations](docs/OPERATIONS.md).
- Put routes and HTTP handlers in `app/`, feature UI in `src/features/`, shared UI in `src/components/`, and CSS in `src/styles/`.
- Put PostgreSQL workflows in `lib/server/`, reusable learning rules in `lib/learning/`, and API contracts in `types/`.
- Keep route handlers thin, keep recorded answers and bilingual hints behind the reveal or answer step, and respect reduced motion.
- Use reviewed migrations for data changes. Keep sample and test data separate from personal inputs, backups and local databases. Run `./scripts/test.sh` for the full check and `npm run build` before publishing.

## Commits, pushes, and releases

- Use Conventional Commits such as `feat(learning): explain the answer`, `fix(study): resume the saved question`, or `docs: explain backup recovery`. Keep commits focused and independently reviewable.
- Use the configured human Git author identity. Add co-author trailers only for human collaborators who participated and authorized attribution.
- Fetch origin and check the latest GitHub release before starting release work. Sync the VS Code checkout after each push by fetching origin and fast-forwarding where possible. Preserve staged changes, unstaged changes and local commits.
- Before a release push, choose its SemVer version, update `package.json` and `package-lock.json` together, and include release notes. The usual increments are patch for fixes, minor for new compatible features, and major for breaking changes. Honor the explicitly requested version when one is given.
- Tag a verified commit on the release branch as `vMAJOR.MINOR.PATCH` and publish the matching GitHub release. Compare it with the previous release and verify that the tag points to the intended commit. Feature and documentation pushes can share the next release version.
