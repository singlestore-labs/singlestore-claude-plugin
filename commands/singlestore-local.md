---
name: singlestore-local
description: Explain how to run SingleStore Free in Docker for local development.
---

# /singlestore:singlestore-local — SingleStore Free (Docker)

This command is guidance only. The plugin does not pull images, start containers, or handle passwords. The user runs Docker on their own machine.

1. **Point the user to the official instructions.** SingleStore publishes the local dev image and its setup steps at <https://github.com/singlestore-labs/singlestoredb-dev-image>. Send the user there for the current image name, the `docker run` command, and the required settings. Do not write out a pull or run command yourself, and do not run one.
2. **Explain what to choose** while they follow those steps:
   - **Root password:** the user picks it and types it only in their own terminal or secrets manager, never in chat or a file in the repo.
   - **Port binding:** bind the SQL port to `127.0.0.1` only, so the database isn't reachable from other machines. If `3306` is taken (for example by MySQL), map a different host port such as `3307`.
   - **Container name:** a fixed name (for example `singlestore-free-dev`) makes later `docker start`/`docker stop` easy.
3. **If they already have a container**, don't assume a fresh install. Have them check with `docker ps -a` and start it with `docker start <name>` rather than creating a new one.
4. **Connecting:** suggest an interactive terminal client, for example `mysql -h 127.0.0.1 -P <port> -u root -p`, and have the user type the password at the prompt. Never ask for the password, and never read environment variables or files that may contain it.
5. **Local schema and SQL:** hosted MCP, `singlestore-explore`, and `singlestore-query` only target Helios. Never use their results for this container. For schema or performance questions, ask the user to paste `SHOW TABLES`, `SHOW CREATE TABLE`, or `EXPLAIN` output from the local database, then use **`singlestore-knowledge`**.
6. **Teardown:** `docker stop <name>` stops it; `docker rm <name>` deletes the container and its data. Confirm the user wants to delete data before suggesting `docker rm`.
