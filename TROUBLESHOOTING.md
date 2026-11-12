# Troubleshooting — SingleStore Claude Code plugin

## Plugin or skills not loading

- Load with `claude --plugin-dir /path/to/singlestore-claude-plugin` or install from a marketplace.
- After file changes, run **`/reload-plugins`**.
- Run `npm ci && npm run build && npm run validate && npm run validate:claude` after clone or companion changes.
- Guardrails require `companion/dist/mcp-hook.js` (from `npm run build`).

## Configuration dialog never appeared

`--plugin-dir` does not show the `userConfig` dialog. With the plugin enabled, run **`/plugin configure singlestore`**.

## Hosted MCP returns 401 or “unauthorized”

- Confirm **singlestore_mcp_api_key** in `/plugin configure singlestore` (Management API key from the SingleStore portal).
- Rotate the key if expired; avoid pasting keys into project files or git.
- Ensure the MCP URL is exactly `https://mcp.singlestore.com/mcp`.

## Hosted MCP unreachable (timeout, DNS, corporate proxy)

- Check network access to `mcp.singlestore.com`.
- Use **stdio fallback** in user MCP settings:

  ```bash
  uvx singlestore-mcp-server start
  ```

  See [SingleStore MCP server documentation](https://docs.singlestore.com/cloud/ai/singlestore-mcp-server/).

## Writes blocked

- Default is read-only. Set **singlestore_allow_writes** to `true` in plugin configuration.
- Destructive SQL still prompts for approval via the **PreToolUse** guardrail hook.

## Hook / guardrail errors

- Run `npm run build` so `companion/dist/mcp-hook.js` exists.
- Hooks use `onFailure: "block"`; a broken hook blocks SingleStore MCP tool calls until fixed.
- Matcher is `mcp__plugin_singlestore_singlestore__.*` for the bundled hosted server.

## Related

- [SingleStore MCP server docs](https://docs.singlestore.com/cloud/ai/singlestore-mcp-server/)
- [Claude Code plugins](https://code.claude.com/docs/en/plugins/create)
