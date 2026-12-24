#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v docker >/dev/null || ! docker compose version >/dev/null; then
  echo 'Docker Desktop with Compose is required.' >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo 'Start Docker Desktop, then run ./scripts/start.sh again.' >&2
  exit 1
fi

export LOCAL_UID="$(id -u)" LOCAL_GID="$(id -g)"
compose=(docker compose --env-file .env -f infra/docker-compose.yml)
legacy=()
if [[ -z "${COMPOSE_PROJECT_NAME:-}" || "${COMPOSE_PROJECT_NAME}" == woord ]] &&
    ! docker volume inspect woord_postgres_data >/dev/null 2>&1 &&
    docker volume inspect dutch-vocab_postgres_data >/dev/null 2>&1; then
  if [[ ! -f .env ]]; then
    echo 'Restore your existing .env before starting Woord with the previous database volume.' >&2
    exit 1
  fi
  compose+=(-f infra/docker-compose.legacy.yml)
  for volume in dutch-vocab_vocab_docker_backups dutch-vocab_vocab_backups; do
    if docker volume inspect "$volume" >/dev/null 2>&1; then
      export WOORD_BACKUP_VOLUME="$volume"
      break
    fi
  done
  # Only stop running containers from the old Compose project.
  while IFS= read -r container; do
    [[ -z "$container" ]] || legacy+=("$container")
  done < <(docker ps -q --filter label=com.docker.compose.project=dutch-vocab)
fi

if [[ ! -f .env ]]; then cp .env.example .env; fi
mkdir -p input
"${compose[@]}" build app
if [[ ${#legacy[@]} -gt 0 ]]; then
  echo 'Switching the existing database and backups to the Woord services.'
  docker stop "${legacy[@]}" >/dev/null
fi
if ! "${compose[@]}" up -d --wait --wait-timeout 120; then
  if [[ ${#legacy[@]} -gt 0 ]]; then
    # Ensure only one PostgreSQL server can use the existing volume.
    "${compose[@]}" stop
    docker start "${legacy[@]}" >/dev/null
  fi
  exit 1
fi
app_address="$("${compose[@]}" port app 3000)"
printf '\nWoord is ready at http://localhost:%s\n' "${app_address##*:}"
