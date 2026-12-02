# SingleStore plugin for Claude Code

Official Claude Code plugin for [SingleStore](https://www.singlestore.com/): hosted MCP, schema exploration, guardrailed SQL, and a local Docker helper.

**Current scope:** setup, explore, query, write guardrails, SingleStore knowledge, SQL and cloud-deploy skills, local SingleStore Free via Docker.

## Install

### Marketplace or git

```bash
claude plugin marketplace add <your-marketplace-url>
claude plugin install singlestore@singlestore-claude
```

For this repository, load locally while developing (see below).

### Configure

1. Optionally run **`/plugin configure singlestore`** (or complete the configuration dialog on install) and set **singlestore_allow_writes** to `true` to allow DML/DDL through the local stdio `run_sql` guardrails (default read-only). Not needed for hosted Helios, and no API key is needed.
2. Run **`/mcp`**, select **`singlestore`** (`https://mcp.singlestore.com/mcp`), and choose **Authenticate**. The server signs in with OAuth; complete the browser sign-in. From a shell you can also run `claude mcp login singlestore`. Tokens refresh automatically.

## Skills and commands

| Skill / command | Description |
| --- | --- |
| `/singlestore:setup` | Verify OAuth sign-in, MCP health, pick an organization, capability matrix |
| `/singlestore:explore` | Schema, shard keys, indexes |
| `/singlestore:query` | Natural language → read-only SQL |
| `/singlestore:local` | Start SingleStore Free in Docker |
| `singlestore-knowledge` | Architecture, keys, tuning ([reference.md](skills/singlestore-knowledge/reference.md)) |
| `singlestore-cloud-deploy` | Deploy to SingleStore Helios: API key, cluster creation (API/Terraform/SDK), app user + TLS, MySQL/local migration, app config ([SKILL.md](skills/singlestore-cloud-deploy/SKILL.md)) |
| `singlestore-guardrails` | Read-only defaults and destructive-SQL confirmations |
| `singlestore-sql` | DDL and schema idioms |

Commands live under [`commands/`](commands/); skills under [`skills/`](skills/).

## MCP profiles

| Transport | Config | Typical SQL path |
| --- | --- | --- |
| **Hosted Helios** (plugin default) | [`.mcp.json`](.mcp.json) (OAuth) | Management tools; schema/query via **`chat_with_query_tuning_agent`** when Aura is enabled—not direct **`run_sql`**. |
| **Local stdio** | `uvx singlestore-mcp-server start` | Direct **`run_sql`** (see fallback below). |

## Guardrails

- Local stdio MCP: read-only SQL by default; writes via `run_sql` require **singlestore_allow_writes** = `true`.
- Hosted Helios: SQL runs through the read-only query tuning agent, so the option does not apply. Its cluster and Flow tools (`create_cluster`, `suspend_cluster`, `resume_cluster`, `chat_with_flow_agent`) can change state and should be confirmed in chat first.
- Destructive statements (`DROP`, `TRUNCATE`, `ALTER ... DROP`, unbounded `DELETE`/`UPDATE`) are denied in read-only mode; with writes enabled they still require user confirmation via the **PreToolUse** hook (`ask`).
- The SQL guard parses statements (quotes, comments, executable `/*! */` comments, CTEs, `INTO OUTFILE`/`S3`, `SET GLOBAL`, …) rather than matching keywords, so it is harder to bypass.
- Hook enforcement applies only to SQL the plugin can see in the tool input, which means MCP **`run_sql`** (local stdio MCP).
- On **hosted Helios**, `chat_with_query_tuning_agent` receives a natural-language request and the SingleStore agent writes and runs the SQL server-side. The plugin hook cannot inspect that SQL, so **singlestore_allow_writes** and the destructive-statement rules above do **not** apply to it. Read-only behavior there depends on the hosted service, which this plugin does not verify. Use local stdio MCP if you need the plugin's SQL guardrails enforced on every statement.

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

The hosted MCP server is built around Helios clusters and needs a SingleStore account. It cannot reach a local Docker SingleStore instance (`/singlestore:local`). For that container, query from a terminal client (see [TROUBLESHOOTING.md](TROUBLESHOOTING.md)). If you ask the agent to run SQL against it in the terminal, that SQL bypasses the plugin's MCP guardrails, and SingleStore is not responsible for that path.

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
