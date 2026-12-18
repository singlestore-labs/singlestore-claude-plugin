---
name: singlestore-explore
description: Summarize database schema with shard keys, sort keys, and indexes.
---

# /singlestore:singlestore-explore — Schema summary

1. If the connection status or selected organization is unknown, run **`/singlestore:singlestore-setup`** first. If the hosted URL is unverified or MCP is unavailable, skip MCP calls and use the manual terminal path in step 3.
2. Call **`get_onboarding_status`** with the selected `organization_id` and check both `starter_clusters` and `dedicated_clusters`. Use the requested database or, if none was specified, the matched Starter cluster's reported database. Ask which cluster or database to explore if either is unclear. If the cluster is suspended, confirm before calling **`resume_cluster`**.
3. **Introspect the schema:**

   - On Starter, pass `organization_id`, `cluster_id`, the selected `database`, and one read-only `SELECT` as `sql` on **every** `execute_query` call. For example: `SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name`. Filter column and index queries by table when needed; the tool returns at most 100 rows per call.
   - If the tool fails or is unavailable, the target isn't Starter, or you need `SHOW CREATE TABLE` / `SHOW INDEX`, give the user those statements to [run with `mysql` in their terminal](../TROUBLESHOOTING.md#run-sql-with-mysql-in-a-terminal) against the selected database. Only offer `"Connect mysql"` for a verified hosted server and confirmed target. On that reply, use `get_connection_info` for that cluster to show a password-free connection string and `mysql -p` command. Otherwise use the Cloud Portal instructions. Use the shared output to finish the summary.

4. Produce a concise markdown summary grouped by table: inferred purpose, keys, store type, notable indexes.
5. Flag tables missing **shard keys** on distributed workloads or obvious skew risks. When explaining shard/sort keys or table types, use the **`singlestore-knowledge`** skill for accurate SingleStore terminology and tradeoffs.
6. Keep schema exploration read-only.
7. Do **not** use **`search_knowledge_base`** as a substitute for live schema; it is for SingleStore documentation, not the user’s database.
