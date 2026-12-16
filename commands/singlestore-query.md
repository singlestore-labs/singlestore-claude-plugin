---
name: singlestore-query
description: Natural language to read-only SQL via MCP.
---

# /singlestore:singlestore-query — Natural language SQL

1. Use the verified hosted connection and selected organization from **`/singlestore:singlestore-setup`**. If either is unknown, run setup first. If MCP is unavailable or the URL is unverified, skip MCP calls and use the manual terminal path in step 4.
   - Unless both the cluster ID and tier are already confirmed for this organization, call **`get_onboarding_status`** with `organization_id`. Match the target by name or ID across `starter_clusters` and `dedicated_clusters`.
   - If both lists are empty, report that no cluster is available and stop. If the match is unclear, ask the user to choose. Never substitute another cluster. If discovery fails, report the error and use step 4 for the user's intended target.
2. Interpret the question as **SingleStore SQL**. For shard/sort keys, rowstore vs columnstore, or tuning, read **`singlestore-knowledge`** (`skills/singlestore-knowledge/SKILL.md` and `reference.md` sections as needed) before finalizing recommendations.
3. **Starter only:** for one read-only `SELECT`, call **`execute_query`** with `organization_id`, `cluster_id`, `sql`, and the selected `database` if specified. The tool returns at most 100 rows. For dedicated or unverified tiers, other statements, or tool failures, use step 4.
4. **Terminal fallback:** report any tool error. Give the user the SQL and [terminal `mysql` instructions](../TROUBLESHOOTING.md#run-sql-with-mysql-in-a-terminal) for the same cluster and database.
   - Only with a verified, available hosted server and confirmed cluster, offer `"Connect mysql"`. On that reply, call **`get_connection_info`** for the target and show a password-free connection string and the guide's `mysql -p` command. Otherwise use the Cloud Portal instructions.
   - `--ssl-mode=REQUIRED` encrypts without verifying the server certificate. Use `VERIFY_CA` with the CA bundle for certificate verification.
5. Summarize the rows returned by the tool or the output the user shares. If a result was truncated, say so.
