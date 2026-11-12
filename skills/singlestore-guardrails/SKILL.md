---
name: singlestore-guardrails
description: Read-only default and confirmation rules for SingleStore MCP SQL. Apply before any DML, DDL, or destructive operation against SingleStore.
---

SingleStore write guardrails:

- Treat the cluster as **read-only** until the user sets plugin option **singlestore_allow_writes** to `true` (or confirms writes in chat for destructive operations).
- Execute SQL through SingleStore MCP: **`run_sql`** on local stdio MCP, or **read-only** requests via **`chat_with_query_tuning_agent`** on hosted Helios—not ad-hoc shell `mysql`, unless the user explicitly requests CLI debugging.
- **Always require explicit user confirmation** before: `DROP`, `TRUNCATE`, `ALTER ... DROP`, `DELETE` or `UPDATE` without a `WHERE` clause, or any statement that removes data at scale.
- Never put API keys or passwords in committed files, chat logs in repos, or plugin config; use `/plugin configure singlestore`.
- If MCP is unavailable, suggest checking the API key and https://mcp.singlestore.com/mcp before falling back to local `uvx singlestore-mcp-server start`.
