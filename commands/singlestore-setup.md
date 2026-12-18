---
name: singlestore-setup
description: Connect to SingleStore via hosted MCP. Verify OAuth sign-in, select an organization, and report capabilities.
---

# /singlestore:singlestore-setup — Connect and verify

1. In Claude Code's `/mcp`, confirm the plugin's **`singlestore`** server is enabled and points to `https://mcp.singlestore.com/mcp` as configured in [`.mcp.json`](../.mcp.json). If the URL differs or cannot be verified, show the expected URL and stop. Do not sign in or call any MCP tools. Offer only the manual terminal instructions in step 9.
2. The hosted server uses OAuth, not an API key. If prompted, have the user select the server in `/mcp` and complete sign-in in the browser.
3. **Verify the connection and list organizations.** Call **`list_organizations`** (no arguments). A successful response verifies the signed-in MCP session. On a 401 or repeated sign-in prompts, ask the user to re-authenticate in `/mcp` before continuing. If the tool is unavailable or the server is unreachable, use step 9.
4. **Select an organization from that response.** Show each organization's **name** and **`organization_id`**.
   - **None:** stop and say the connection succeeded but no organizations are visible to the signed-in account.
   - **One:** use it, and say which organization you are using.
   - **More than one:** stop and ask the user to pick one by name. Do not call **`list_projects`**, **`list_clusters`**, or any other organization-scoped tool until they choose. If they already named an organization in this chat, use that one.
5. **Prove management access** for the chosen **`organization_id`** (hosted tools require it):
   - **`list_projects`** with that `organization_id`.
   - **`list_clusters`** with that `organization_id`. Summarize name, state, region, and size. Do not dump every field.
   - **`get_cluster`** is optional: one `cluster_id` from the list, plus the same `organization_id`.
6. **Hosted tool inventory** (use what is present; do not assume every org has every agent app):

   Check the `singlestore` server's tool status in Claude Code's `/mcp`. Only call available tools. Pass the chosen **`organization_id`** to every tool that requires it.

   | Area | Tools |
   | --- | --- |
   | Connection and organization selection | `list_organizations` |
   | Starter discovery and SQL | `get_onboarding_status`, `get_connection_info`, `execute_query` |
   | Helios control plane (need `organization_id`) | `list_projects`, `list_clusters`, `get_cluster`, `suspend_cluster`, `resume_cluster`, `get_audit_logs`, `get_usage` |
   | Docs / knowledge (need `organization_id`) | `list_knowledge_sources`, `search_knowledge_base`, `read_knowledge_document` |
   | Agents (need `organization_id` and org apps) | `chat_with_query_tuning_agent`, `chat_with_observability_agent`, `chat_with_flow_agent` |
   | Profiling upload | `get_profile_upload_url` |

7. **SQL smoke test.** Call **`get_onboarding_status`** with the selected `organization_id`. Check both `starter_clusters` and `dedicated_clusters`; `list_clusters` alone can miss Starter clusters.
   - If discovery fails or is incomplete, report that the target could not be verified and skip the test. If both lists are empty, say there is no cluster to test. In either case, print step 8 and stop.
   - Match the requested name or ID across both lists. If the target is unclear or unmatched, ask the user to choose before proceeding.
   - **Starter:** call **`execute_query`** with the selected `organization_id`, matched `cluster_id`, and `sql: "SELECT 1 AS ok"`. This checks the MCP session, not a separate app login.
   - **Dedicated**, or if the Starter test fails or is unavailable: offer `SELECT 1 AS ok;` via terminal `mysql` (step 9). Never call `execute_query` on a dedicated cluster.
8. Print a **capability matrix**, naming the selected organization and marking unavailable tools:

   | Capability | Hosted Helios |
   | --- | --- |
   | Organization picker | Required (`list_organizations`) |
   | Cluster list / suspend / resume | Yes, after an organization is chosen |
   | SQL execution | `execute_query`: one read-only `SELECT` on Starter; up to 100 rows |
   | Query tuning advice | `chat_with_query_tuning_agent` if Aura is enabled; not the SQL execution path |
   | Knowledge search | Yes |

9. **Terminal fallback:** give the user the [terminal `mysql` instructions](../TROUBLESHOOTING.md#run-sql-with-mysql-in-a-terminal). If the server URL is wrong, unverified, or MCP is unavailable, use the Cloud Portal instructions only. Otherwise, for a confirmed target, offer `"Connect mysql"`. On that reply, call **`get_connection_info`** for the same cluster and show a password-free connection string and `mysql -p` command.
