import { describe, expect, it } from "vitest";
import { handleHookInput } from "./mcp-hook";

describe("handleHookInput", () => {
  it("allows non-singlestore MCP tools", () => {
    expect(
      handleHookInput({
        tool_name: "mcp__postgres__run_sql",
        tool_input: { sql_query: "DROP TABLE t" },
        mcp_server: { name: "postgres" },
      }).decision,
    ).toBe("allow");
  });

  it("denies write SQL on singlestore when read-only", () => {
    const prev = process.env.SINGLESTORE_ALLOW_WRITES;
    delete process.env.SINGLESTORE_ALLOW_WRITES;
    delete process.env.CLAUDE_PLUGIN_OPTION_SINGLESTORE_ALLOW_WRITES;
    const result = handleHookInput({
      tool_name: "mcp__plugin_singlestore_singlestore__run_sql",
      tool_input: { sql_query: "INSERT INTO t VALUES (1)" },
      mcp_server: { name: "plugin:singlestore:singlestore" },
    });
    if (prev !== undefined) {
      process.env.SINGLESTORE_ALLOW_WRITES = prev;
    }
    expect(result.decision).toBe("deny");
  });

  it("asks on DROP when writes enabled", () => {
    const prev = process.env.SINGLESTORE_ALLOW_WRITES;
    process.env.SINGLESTORE_ALLOW_WRITES = "true";
    const result = handleHookInput({
      tool_name: "mcp__plugin_singlestore_singlestore__run_sql",
      tool_input: { sql_query: "DROP TABLE users" },
      mcp_server: { name: "plugin:singlestore:singlestore" },
    });
    if (prev === undefined) {
      delete process.env.SINGLESTORE_ALLOW_WRITES;
    } else {
      process.env.SINGLESTORE_ALLOW_WRITES = prev;
    }
    expect(result.decision).toBe("ask");
  });
});
