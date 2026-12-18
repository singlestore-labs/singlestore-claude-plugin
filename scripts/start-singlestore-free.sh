#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${SINGLESTORE_FREE_CONTAINER:-singlestore-free-dev}"
IMAGE="${SINGLESTORE_FREE_IMAGE:-ghcr.io/singlestore-labs/singlestoredb-dev:latest}"
HOST_PORT="${SINGLESTORE_FREE_PORT:-3306}"
# One credentials file per container, so a second container never overwrites the first one's password.
CREDS_FILE="${SINGLESTORE_FREE_CREDS_FILE:-${HOME}/.${CONTAINER_NAME}.env}"
# Earlier versions wrote every container's password here.
LEGACY_CREDS_FILE="${HOME}/.singlestore-free-dev.env"

usage() {
  cat <<EOF
Usage: $(basename "$0") [--stop] [--rm]

  Start SingleStore Free in Docker for local development (Alpha helper).

  Environment:
    SINGLESTORE_FREE_CONTAINER  Docker container name (default: singlestore-free-dev)
    SINGLESTORE_FREE_IMAGE      Image reference (default: ghcr.io/singlestore-labs/singlestoredb-dev:latest)
    SINGLESTORE_FREE_PORT       Host port mapped to 3306 (default: 3306)
    SINGLESTORE_FREE_CREDS_FILE Where to write connection details for a newly created container
                                (default: ~/.<container name>.env, e.g. ~/.singlestore-free-dev.env)
    SINGLESTORE_ROOT_PASSWORD   Root password for a new container (default: randomly generated)

  --stop   Stop the container
  --rm     Remove the container (implies stop)
EOF
}

require_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    echo "Error: docker is not installed or not on PATH." >&2
    exit 1
  fi
  if ! docker info >/dev/null 2>&1; then
    echo "Error: Docker daemon is not running." >&2
    exit 1
  fi
}

stop_container() {
  require_docker
  if docker ps -a --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
    docker stop "$CONTAINER_NAME" >/dev/null 2>&1 || true
    echo "Stopped container: $CONTAINER_NAME"
  fi
}

remove_container() {
  stop_container
  if docker ps -a --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
    docker rm "$CONTAINER_NAME" >/dev/null 2>&1 || true
    echo "Removed container: $CONTAINER_NAME"
  fi
}

generate_password() {
  LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 24 || true
}

write_creds_file() {
  local port="$1" password="$2"
  mkdir -p "$(dirname "$CREDS_FILE")"
  (
    umask 077
    cat >"$CREDS_FILE" <<ENV
# SingleStore Free local dev (do not commit)
SINGLESTORE_CONTAINER=${CONTAINER_NAME}
SINGLESTORE_HOST=127.0.0.1
SINGLESTORE_PORT=${port}
SINGLESTORE_USER=root
SINGLESTORE_PASSWORD=${password}
ENV
  )
  chmod 600 "$CREDS_FILE" 2>/dev/null || true
}

start_container() {
  require_docker

  local created=0 root_password=""
  if docker ps --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
    echo "Container already running: $CONTAINER_NAME"
  elif docker ps -a --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
    docker start "$CONTAINER_NAME" >/dev/null
    echo "Started existing container: $CONTAINER_NAME"
  else
    root_password="${SINGLESTORE_ROOT_PASSWORD:-$(generate_password)}"
    if [[ -z "$root_password" ]]; then
      echo "Error: could not generate a root password; set SINGLESTORE_ROOT_PASSWORD." >&2
      exit 1
    fi
    echo "Pulling image: $IMAGE"
    docker pull "$IMAGE"
    # Create and start separately so cleanup only ever touches the container this run created.
    local container_id
    if ! container_id="$(docker create \
      --name "$CONTAINER_NAME" \
      -p "127.0.0.1:${HOST_PORT}:3306" \
      -e ROOT_PASSWORD="$root_password" \
      "$IMAGE")"; then
      echo "Error: failed to create ${CONTAINER_NAME}." >&2
      exit 1
    fi
    if ! docker start "$container_id" >/dev/null; then
      # Remove the container we just created (by ID) so a later run starts fresh and saves its password.
      docker rm -f "$container_id" >/dev/null 2>&1 || true
      echo "Error: failed to start ${CONTAINER_NAME} (is port ${HOST_PORT} already in use?)." >&2
      echo "       Set SINGLESTORE_FREE_PORT to a free port and re-run." >&2
      exit 1
    fi
    created=1
    echo "Created container: $CONTAINER_NAME"
  fi

  # A reused container keeps the port it was created with, so read the mapping back.
  local binding actual_port
  binding="$(docker port "$CONTAINER_NAME" 3306/tcp 2>/dev/null | head -n 1 || true)"
  actual_port="${binding##*:}"
  actual_port="${actual_port:-$HOST_PORT}"

  if [[ "$binding" == 0.0.0.0:* || "$binding" == "[::]:"* ]]; then
    echo "Warning: ${CONTAINER_NAME} is reachable from other machines (${binding})." >&2
    echo "         Recreate it with --rm and re-run to bind to 127.0.0.1 only." >&2
  fi

  local password_hint
  if [[ "$created" == 1 ]]; then
    # The password is only known at creation time; it is never read back from Docker.
    write_creds_file "$actual_port" "$root_password"
    password_hint="(stored in ${CREDS_FILE})"
  elif [[ -f "$CREDS_FILE" ]]; then
    password_hint="(unchanged; see ${CREDS_FILE})"
  elif [[ -z "${SINGLESTORE_FREE_CREDS_FILE:-}" && -f "$LEGACY_CREDS_FILE" ]]; then
    password_hint="(unchanged; containers created by earlier versions saved it in ${LEGACY_CREDS_FILE})"
  else
    password_hint="(unchanged; set when the container was created)"
  fi

  cat <<OUT

SingleStore Free is running locally.

  Host:     127.0.0.1
  Port:     ${actual_port}
  User:     root
  Password: ${password_hint}

Next: query this container with a terminal client (mysql or docker exec).
The plugin's hosted Helios MCP works with cloud clusters only.

OUT
}

ACTION="start"
for arg in "$@"; do
  case "$arg" in
    --stop)
      ACTION="stop"
      ;;
    --rm)
      ACTION="rm"
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      usage >&2
      exit 1
      ;;
  esac
done

case "$ACTION" in
  start) start_container ;;
  stop) stop_container ;;
  rm) remove_container ;;
esac
