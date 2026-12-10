# SingleStore plugin for Claude Code

Claude Code plugin for [SingleStore](https://www.singlestore.com/): connect to hosted MCP, explore schemas, run SQL queries, and start SingleStore Free locally with Docker.

> **Attention:** The code in this repository is intended for experimental use only and is not fully tested, documented, or supported by SingleStore. Visit the [SingleStore Forums](https://www.singlestore.com/forum/) to ask questions about this repository.

## Install

```bash
claude plugin marketplace add singlestore-labs/singlestore-claude-plugin
claude plugin install singlestore@singlestore-claude
```

In Claude Code, open `/mcp`, select the plugin’s SingleStore server, and follow the OAuth browser sign-in. No Management API key is needed for hosted MCP.

## Commands

| Command | Description |
| --- | --- |
| `singlestore-setup` | Verify OAuth sign-in, MCP health, and capability matrix (`/singlestore:singlestore-setup`) |
| `singlestore-explore` | Summarize schema, shard keys, indexes (`/singlestore:singlestore-explore`) |
| `singlestore-query` | Natural language → read-only SQL (`/singlestore:singlestore-query`) |
| `singlestore-local` | Start SingleStore Free in Docker (`/singlestore:singlestore-local`) |

## Skills

| Skill | Description |
| --- | --- |
| `singlestore-knowledge` | SingleStore fundamentals + tuning ([`reference.md`](skills/singlestore-knowledge/reference.md)). Use for architecture, keys, table types, compatibility, and performance. |
| `singlestore-cloud-deploy` | Deploy to SingleStore Helios: cluster creation (MCP `create_cluster`/API/Terraform/SDK), API key, app user + TLS, MySQL/local migration, app config ([`SKILL.md`](skills/singlestore-cloud-deploy/SKILL.md)). |
| `singlestore-integrations` | Drivers, ORMs, frameworks, and tools that work with SingleStore, with links to their official docs ([`SKILL.md`](skills/singlestore-integrations/SKILL.md)). |

Entry point: [`skills/singlestore-knowledge/SKILL.md`](skills/singlestore-knowledge/SKILL.md). Claude Code discovers skills under the plugin `skills/` directory.

## MCP server

The plugin uses the hosted SingleStore MCP server at `https://mcp.singlestore.com/mcp` ([`.mcp.json`](.mcp.json)). Use **`execute_query`** to run one read-only `SELECT` on a Starter database (up to 100 rows). If it fails, is unavailable, or doesn't support your cluster or statement, [run the SQL with `mysql` in your terminal](TROUBLESHOOTING.md#run-sql-with-mysql-in-a-terminal). **`chat_with_query_tuning_agent`** is for tuning advice, not for executing SQL.

The hosted MCP server is built around Helios clusters and needs a SingleStore account. It signs in with OAuth. It cannot reach a local Docker SingleStore instance. For that container, query from a terminal client (see [TROUBLESHOOTING.md](TROUBLESHOOTING.md)).

## Local development

Load your checkout for one session:

```bash
claude --plugin-dir /absolute/path/to/singlestore-claude-plugin
```

After editing plugin files, run `/reload-plugins`. Validate from the repository root with Node.js 18+ and the Claude Code CLI:

```bash
npm run validate
npm run validate:claude
```

## Publish

This repo includes [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) with `source: "./"` for a single-plugin marketplace. Validate before push:

```bash
claude plugin validate .
```

For the full release and publishing process (Claude Code marketplace, Anthropic's directory, and the Cursor Marketplace), see [docs/PUBLISHING.md](docs/PUBLISHING.md).

## License

MIT
