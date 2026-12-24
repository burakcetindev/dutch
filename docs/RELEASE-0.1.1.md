# Woord 0.1.1

Practice shows highlighted Dutch and English pairs, with examples and
comparisons for multiple-choice options. Mixed decks rotate exercise formats.
Word history shows recent attempts and confidence based on recall across days.
Five new achievements reward a broader range of practice.

New Docker installations use Woord names. Updating with the existing `.env`
and `./scripts/start.sh` adopts the previous data and backup volumes. The
upgrade was checked against an existing installation with matching counts for
words, reviews and sessions.

See the [developer guide](README.md) and the [GitHub release](https://github.com/burakcetindev/dutch/releases/tag/v0.1.1).

## Checklist

- [x] Fetch origin and check the latest release.
- [x] Show highlighted Dutch and English vocabulary and useful examples in exercise feedback.
- [x] Vary mixed sessions and reward useful learning milestones.
- [x] Add word history with evidence of confidence across days.
- [x] Polish layout, alignment, and motion across the learning flow.
- [x] Organize source files and document system design, data flow, and day-to-day operations.
- [x] Document conventional commits and SemVer release workflow in AGENTS.md.
- [x] Replace README previews with dark mode screenshots at 16:9.
- [x] Rename new installations, Docker and database defaults to Woord and verify existing installations can upgrade.
- [x] Pass 65 unit and integration tests, 84 browser tests, the production build, and the fresh and existing Docker startup checks.
- [x] Push the commits, publish v0.1.1, and verify the VS Code checkout.
