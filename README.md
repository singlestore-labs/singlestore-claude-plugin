# SingleStore plugin for Claude Code

Official Claude Code plugin for [SingleStore](https://www.singlestore.com/): hosted MCP, schema exploration, guardrailed SQL, and a local Docker helper.

> **Attention:** The code in this repository is intended for experimental use only and is not fully tested, documented, or supported by SingleStore. Visit the [SingleStore Forums](https://www.singlestore.com/forum/) to ask questions about this repository.

**Current scope:** setup, explore, query, write guardrails, SingleStore knowledge, SQL, and integrations skills, local SingleStore Free via Docker.

## Install

### Marketplace or git

```bash
claude plugin marketplace add <your-marketplace-url>
claude plugin install singlestore@singlestore-claude
```

For this repository, load locally while developing (see below).

### Configure

1. Run **`/plugin configure singlestore`** (or install via `/plugin` and complete the configuration dialog).
2. Set:
   - **singlestore_mcp_api_key** — SingleStore Management API key (required for hosted MCP).
   - **singlestore_allow_writes** — optional; set to `true` to allow DML/DDL through guardrails (default read-only).
3. Run **`/mcp`** and confirm server **`singlestore`** connects to `https://mcp.singlestore.com/mcp`.

## Skills and commands

| Skill / command | Description |
| --- | --- |
| `/singlestore:setup` | Verify API key, MCP health, capability matrix |
| `/singlestore:explore` | Schema, shard keys, indexes |
| `/singlestore:query` | Natural language → read-only SQL |
| `/singlestore:local` | Start SingleStore Free in Docker |
| `singlestore-knowledge` | Architecture, keys, tuning ([reference.md](skills/singlestore-knowledge/reference.md)) |
| `singlestore-guardrails` | Read-only defaults and destructive-SQL confirmations |
| `singlestore-sql` | DDL and schema idioms |
| `singlestore-integrations` | Drivers, ORMs, and tools that connect to SingleStore |

Commands live under [`commands/`](commands/); skills under [`skills/`](skills/).

## MCP profiles

| Transport | Config | Typical SQL path |
| --- | --- | --- |
| **Hosted Helios** (plugin default) | [`.mcp.json`](.mcp.json) | Management tools; schema/query via **`chat_with_query_tuning_agent`** when Aura is enabled—not direct **`run_sql`**. |
| **Local stdio** | `uvx singlestore-mcp-server start` | Direct **`run_sql`** (see fallback below). |

## Guardrails

- Read-only SQL by default; writes require **singlestore_allow_writes** = `true`.
- Destructive statements (`DROP`, `TRUNCATE`, unbounded `DELETE`/`UPDATE`) require user confirmation via **PreToolUse** hook (`ask`).
- Hook enforcement targets MCP **`run_sql`** (stdio MCP); hosted agent tools have their own read-only constraints on the server.

## Local MCP fallback

If hosted MCP is unreachable, use local stdio (documented in [TROUBLESHOOTING.md](TROUBLESHOOTING.md)):

```json
{
  "mcpServers": {
    "singlestore": {
      "command": "uvx",
      "args": ["singlestore-mcp-server", "start"]
    }
  }
}
```

Requires Python 3.10+ and [uvx](https://docs.astral.sh/uv/guides/tools/). OAuth is handled by the MCP server.

## Local development

```bash
npm ci
npm run build
npm test
npm run validate
npm run validate:claude   # requires Claude Code CLI
```

Load the plugin for one session:

```bash
claude --plugin-dir /path/to/singlestore-claude-plugin
```

Or add the absolute path to `CLAUDE_CODE_PLUGIN_DIRS`.

After editing plugin files, run **`/reload-plugins`** in the session.

To configure without installing, run **`/plugin configure singlestore`** with the plugin loaded.

## Publish

This repo includes [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) with `source: "./"` for a single-plugin marketplace. Validate before push:

```bash
claude plugin validate .
```

## License

MIT
