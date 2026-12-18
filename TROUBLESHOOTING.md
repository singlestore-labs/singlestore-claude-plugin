# Troubleshooting — SingleStore Claude Code plugin

## Local dev: plugin commands or skills not showing

- Start Claude Code with `claude --plugin-dir /absolute/path/to/singlestore-claude-plugin`, or enable the installed plugin under `/plugin`. After edits, run `/reload-plugins`.
- Run `node scripts/validate-plugin.mjs` from the plugin root after cloning or changing commands or skills.
- Skills live under `skills/` (e.g. `singlestore-knowledge`); they are picked up with the plugin root—no extra manifest entry.

## Hosted MCP asks you to sign in, or returns 401 / “unauthorized”

- The `singlestore` server uses OAuth (public client ID in `.mcp.json`). Select the SingleStore server in `/mcp` and follow the browser sign-in prompt.
- Re-authenticate the `singlestore` server from `/mcp` in Claude Code if sign-in is stuck or the token has expired.
- Make sure the signed-in SingleStore account has access to the project and clusters you're querying.
- Ensure the MCP URL is exactly `https://mcp.singlestore.com/mcp`.
- Do not paste tokens or keys into project files or chat.

## Hosted MCP unreachable (timeout, DNS, corporate proxy)

- Check network access to `mcp.singlestore.com`.
- If you're behind a corporate proxy or firewall, allow HTTPS to `mcp.singlestore.com`.
- Restart the `singlestore` server from `/mcp` in Claude Code, then retry.
- While MCP is unavailable, [use `mysql` in a terminal](#run-sql-with-mysql-in-a-terminal).
- See [SingleStore MCP server documentation](https://docs.singlestore.com/cloud/ai/singlestore-mcp-server/).

## Run SQL with mysql in a terminal

Use the `mysql` client if `execute_query` is missing, returns an error, or cannot run your SQL. The tool only accepts one read-only `SELECT` on a Starter database; dedicated clusters and statements such as `SHOW`, `EXPLAIN`, and DDL need a SQL client. The query tuning agent is for advice, not a fallback executor.

For Helios, get the host, **port**, database, and database username from `get_connection_info` or **Clusters → Connect → CLI Client** in the [Cloud Portal](https://portal.singlestore.com). To connect without downloading a CA bundle, substitute those values below. `REQUIRED` encrypts the connection but does not verify the server certificate.

```bash
mysql -h HOST -P PORT -u DB_USER -p --ssl-mode=REQUIRED DB_NAME
```

Enter your database password at the prompt (not your MCP OAuth credentials), then run the SQL at `mysql>`. If your MySQL 8 client reports an authentication plugin mismatch, add `--default-auth=mysql_native_password` before the database name.

To also verify the server certificate against SingleStore’s CA, download `singlestore_bundle.pem` from **Connect → CLI Client → TLS/SSL Certificate** and use its actual path:

```bash
mysql --host=HOST --port=PORT --user=DB_USER --password \
  --default-auth=mysql_native_password --database=DB_NAME \
  --ssl-mode=VERIFY_CA --ssl-ca=/path/to/singlestore_bundle.pem
```

For local Docker, use the container's host, mapped port, and credentials instead (see below).

## Local Docker (`singlestore-local`)

- Docker must be installed and running.
- Script: `bash scripts/start-singlestore-free.sh` (`--stop`, `--rm` supported).
- If the image pull fails with `denied: denied`, Docker is probably sending an expired `ghcr.io` login. The image is public, so run `docker logout ghcr.io` (or sign in again with a valid token) and re-run the script.
- If the port is already in use, the script removes only the container it just created and exits. Re-run with `SINGLESTORE_FREE_PORT` set to a free port.
- Containers with a custom name created by earlier versions of the script saved their password in `~/.singlestore-free-dev.env`; the script points there when the per-container file is missing.
- When the script creates a container, it generates a random root password (unless `SINGLESTORE_ROOT_PASSWORD` is set) and writes it to `~/.<container name>.env` (default `~/.singlestore-free-dev.env`, mode 600, not committed). It never reads the password back from Docker.
- The hosted MCP server (`https://mcp.singlestore.com/mcp`) is built around Helios clusters. It cannot reach this local container, so it cannot run SQL against it.
- Chat-driven SQL against the local container needs the MCP server's database-credential mode, which is not available yet. Until then, query the container from a terminal client (`mysql` or `docker exec`).
