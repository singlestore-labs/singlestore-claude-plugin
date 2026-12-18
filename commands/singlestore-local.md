---
name: singlestore-local
description: Start SingleStore Free in Docker for local development.
---

# /singlestore:singlestore-local — SingleStore Free (Docker)

1. Verify **Docker** is installed and the daemon is running on **this machine** (the script never runs in the cloud; each laptop needs its own Docker).
2. **If they already have local SingleStore Free**, do not assume a fresh install. Optionally check `docker ps --filter name=singlestore-free-dev` (or `SINGLESTORE_FREE_CONTAINER`). **`start-singlestore-free.sh` is safe to re-run:**
   - Container **already running** → script prints *Container already running*, no new pull/run. The password is not read back or rewritten.
   - Container **stopped** → `docker start` on the existing container.
   - **No container** → pull image and create one (default name `singlestore-free-dev`, port `3306`) with a random root password (or `SINGLESTORE_ROOT_PASSWORD` if set), saved only to **`~/.<container name>.env`** (default `~/.singlestore-free-dev.env`, mode 600). If the new container fails to start (e.g. port in use), the script removes only that container so a retry starts clean.
   - If they only want connection info for a running container, use `docker port` to check its mapped port without starting it or displaying credentials.
   - **Port already in use** (e.g. another MySQL on 3306): suggest `SINGLESTORE_FREE_PORT=3307` (and matching env) or `--stop` / `--rm` on *this* plugin container if they want a clean replace—not another product’s DB.
3. Run `bash "${CLAUDE_PLUGIN_ROOT}/scripts/start-singlestore-free.sh"` from Claude Code. For manual testing from the plugin root, use `bash scripts/start-singlestore-free.sh`. Use the same script with `--stop` or `--rm` for teardown.
4. Offer an **interactive terminal client** using the actual host, mapped port, and user from the script output. For example, `mysql -h 127.0.0.1 -P <port> -u root -p` or `docker exec -it singlestore-free-dev singlestore -u root -p` (use the configured container name). Have the user enter the password at the prompt; it is stored locally in `~/.<container name>.env` (default `~/.singlestore-free-dev.env`) when the container is created. Never read that file or display the password in chat.
5. **Local schema and SQL:** hosted MCP, `singlestore-explore`, and `singlestore-query` only target Helios. Never use their results for this container. For schema or performance questions, ask for `SHOW TABLES`, `SHOW CREATE TABLE`, or `EXPLAIN` output from the selected local database, then use **`singlestore-knowledge`**.
6. Only run SQL against the container with a terminal client if the user explicitly requests it.
