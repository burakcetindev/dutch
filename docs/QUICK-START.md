# Quick start

Run `./scripts/start.sh` from the repository, then open
[localhost:3000](http://localhost:3000).
Docker Desktop must be running. Startup rebuilds changed code, applies database
migrations without resetting existing data, and waits for healthy services.

On the overview, add starter vocabulary or import a CSV, JSON, or `.xlsx` file.
Use Word library to search or edit words, and Practice for a short recall session.
Changes save automatically. Create a recovery backup from the overview to keep
snapshots in `input/` and the Docker backup volume.

See the [README](../README.md) for configuration, local development, tests,
import/export compatibility, and data recovery.
