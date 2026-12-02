# Troubleshooting — SingleStore Claude Code plugin

## Plugin or skills not loading

- Load with `claude --plugin-dir /path/to/singlestore-claude-plugin` or install from a marketplace.
- After file changes, run **`/reload-plugins`**.
- Run `npm ci && npm run build && npm run validate && npm run validate:claude` after clone or companion changes.
- Guardrails require `companion/dist/mcp-hook.js` (from `npm run build`). The bundle is committed; CI fails if it is stale.
- Skills live under `skills/` (e.g. `singlestore-knowledge`, `singlestore-cloud-deploy`); they are picked up with the plugin root—no extra manifest entry.

## Configuration dialog never appeared

`--plugin-dir` does not show the `userConfig` dialog. With the plugin enabled, run **`/plugin configure singlestore`**.

## Hosted MCP shows “needs authentication”, or returns 401 / “unauthorized”

- The `singlestore` server uses OAuth (`oauth.clientId` + scopes in `.mcp.json`). Run **`/mcp`** → `singlestore` → **Authenticate**, or `claude mcp login singlestore`, and complete the browser sign-in.
- No browser (SSH, headless)? Use `claude mcp login singlestore --no-browser` and paste the redirect URL back at the prompt.
- If sign-in is stuck or the token expired, choose **Clear authentication** in `/mcp` (or `claude mcp logout singlestore`) and authenticate again.
- If the browser reports a redirect URI mismatch, update Claude Code (v2.1.229 sent `127.0.0.1` instead of `localhost`).
- Make sure the signed-in SingleStore account has access to the project and clusters you're querying.
- Ensure the MCP URL is exactly `https://mcp.singlestore.com/mcp`.
- Do not paste tokens or keys into project files or chat.

## Hosted MCP unreachable (timeout, DNS, corporate proxy)

- Check network access to `https://mcp.singlestore.com/mcp`.
- Fall back to local stdio MCP: install [uv](https://docs.astral.sh/uv/), then configure `uvx singlestore-mcp-server start` (see README).

## `run_sql` missing on hosted MCP

Hosted Helios exposes management and agent tools, not `run_sql`. Use **`chat_with_query_tuning_agent`** for read-only schema questions, or switch to local stdio MCP for direct SQL.

## `chat_with_query_tuning_agent` errors (Aura / app missing)

The org may not have the Query Tuning / Aura app enabled. Enable it in the SingleStore portal or use stdio MCP with `run_sql`.

## Writes blocked

- Default is read-only. On local stdio MCP, set **singlestore_allow_writes** to `true` in plugin configuration to allow `run_sql` writes. The option does not apply to hosted Helios.
- With writes enabled, destructive SQL (`DROP`, `TRUNCATE`, `ALTER ... DROP`, unbounded `DELETE`/`UPDATE`) still prompts for approval via the **PreToolUse** guardrail hook. In read-only mode those statements are denied outright.
- The guard only sees SQL in the MCP tool input (`run_sql` on stdio MCP). SQL written server-side by `chat_with_query_tuning_agent` is not inspected.

## Hook / guardrail errors

- Run `npm run build` so `companion/dist/mcp-hook.js` exists.
- Hooks use `onFailure: "block"`; a broken hook blocks SingleStore MCP tool calls until fixed.
- Matcher is `mcp__plugin_singlestore_singlestore__.*` for the bundled hosted server.

## Local Docker (`/singlestore:local`)

- Docker must be installed and running.
- Script: `bash scripts/start-singlestore-free.sh` (`--stop`, `--rm` supported). It is safe to re-run; it reuses an existing container.
- The container binds to `127.0.0.1` only. If the script warns that it is reachable from other machines, recreate it with `--rm` and re-run.
- Credentials are written under `~/.singlestore-free-dev.env` (mode 600, not committed).
- The hosted MCP server (`https://mcp.singlestore.com/mcp`) is built around Helios clusters. It cannot reach this local container, so it cannot run SQL against it.
- Chat-driven SQL against the local container needs the MCP server's database-credential mode, which is not available yet. Until then, query the container from a terminal client (`mysql` or `docker exec`). SQL run that way bypasses the plugin's MCP guardrails.

## Related

- [SingleStore MCP server docs](https://docs.singlestore.com/cloud/ai/singlestore-mcp-server/)
- [Claude Code plugins](https://code.claude.com/docs/en/plugins/create)
