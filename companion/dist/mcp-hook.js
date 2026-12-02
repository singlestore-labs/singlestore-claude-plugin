#!/usr/bin/env node

// companion/sql-guard.ts
var WRITE_VERBS = /* @__PURE__ */ new Set([
  "INSERT",
  "UPDATE",
  "DELETE",
  "REPLACE",
  "MERGE",
  "CREATE",
  "ALTER",
  "DROP",
  "TRUNCATE",
  "RENAME",
  "GRANT",
  "REVOKE",
  "CALL",
  "ECHO",
  "LOAD",
  "LOCK",
  "UNLOCK",
  "OPTIMIZE",
  "ANALYZE",
  "REPAIR",
  "BACKUP",
  "RESTORE",
  "START",
  "STOP",
  "KILL",
  "FLUSH",
  "ATTACH",
  "DETACH",
  "REBALANCE",
  "SNAPSHOT"
]);
var READ_VERBS = /* @__PURE__ */ new Set(["SELECT", "SHOW", "DESCRIBE", "DESC", "EXPLAIN", "USE", "SET"]);
var CTE_MAIN_VERBS = /* @__PURE__ */ new Set(["SELECT", "INSERT", "UPDATE", "DELETE", "REPLACE"]);
var EXPORT_TARGET = /\bINTO\s+(OUTFILE|DUMPFILE|S3|FS|KAFKA|AZURE|GCS|LINK)\b/i;
var NON_SESSION_SET = /\b(GLOBAL|PERSIST|PERSIST_ONLY|CLUSTER|PASSWORD)\b/i;
var WRITES_HINT = "Set SINGLESTORE_ALLOW_WRITES=true (plugin option singlestore_allow_writes, via /plugin configure singlestore) to opt in.";
function scanStatements(sql, backslashEscapes) {
  const statements = [];
  let text = "";
  let masked = "";
  let quote = null;
  let inExecutableComment = false;
  const flush = () => {
    if (text.trim()) {
      statements.push({ text: text.trim(), masked: masked.trim() });
    }
    text = "";
    masked = "";
  };
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    const next = sql[i + 1];
    if (quote) {
      text += c;
      if (backslashEscapes && c === "\\" && quote !== "`" && next !== void 0) {
        text += next;
        i++;
      } else if (c === quote) {
        if (next === quote) {
          text += next;
          i++;
        } else {
          masked += c;
          quote = null;
        }
      }
      continue;
    }
    if (c === "'" || c === '"' || c === "`") {
      quote = c;
      text += c;
      masked += c;
      continue;
    }
    const isDashComment = c === "-" && next === "-" && (i + 2 >= sql.length || sql.charCodeAt(i + 2) <= 32);
    if (c === "#" || isDashComment) {
      const newline = sql.indexOf("\n", i);
      i = newline === -1 ? sql.length : newline - 1;
      text += " ";
      masked += " ";
      continue;
    }
    if (c === "/" && next === "*") {
      if (sql[i + 2] === "!") {
        inExecutableComment = true;
        i += 2;
        while (/[0-9]/.test(sql[i + 1] ?? "")) {
          i++;
        }
      } else {
        const end = sql.indexOf("*/", i + 2);
        i = end === -1 ? sql.length : end + 1;
      }
      text += " ";
      masked += " ";
      continue;
    }
    if (inExecutableComment && c === "*" && next === "/") {
      inExecutableComment = false;
      i++;
      text += " ";
      masked += " ";
      continue;
    }
    if (c === ";") {
      flush();
      continue;
    }
    text += c;
    masked += c;
  }
  flush();
  return statements;
}
function topLevelOnly(masked) {
  let depth = 0;
  let out = "";
  for (const c of masked) {
    if (c === "(") {
      depth++;
      out += " ";
    } else if (c === ")") {
      depth = Math.max(0, depth - 1);
      out += " ";
    } else {
      out += depth === 0 ? c : " ";
    }
  }
  return out;
}
function words(text) {
  return (text.match(/[A-Za-z_]+/g) ?? []).map((word) => word.toUpperCase());
}
function leadingVerb(masked) {
  const first = /^[\s(]*([A-Za-z_]+)/.exec(masked)?.[1]?.toUpperCase();
  if (first !== "WITH") {
    return first;
  }
  return words(topLevelOnly(masked)).find((word) => CTE_MAIN_VERBS.has(word));
}
function decisionRank(decision) {
  switch (decision) {
    case "deny":
      return 3;
    case "ask":
      return 2;
    case "allow":
      return 1;
  }
}
function strictestResult(a, b) {
  const rankA = decisionRank(a.decision);
  const rankB = decisionRank(b.decision);
  if (rankB > rankA) {
    return b;
  }
  if (rankA > rankB) {
    return a;
  }
  return a.reason ? a : b;
}
function destructiveReason(masked, verb) {
  if (verb === "DROP" || verb === "TRUNCATE") {
    return "Destructive statement";
  }
  if (verb === "ALTER" && /\bDROP\b/i.test(masked)) {
    return "ALTER ... DROP";
  }
  if ((verb === "DELETE" || verb === "UPDATE") && !/\bWHERE\b/i.test(topLevelOnly(masked))) {
    return `${verb} without WHERE`;
  }
  return null;
}
function classifySingleStatement(masked, allowWrites) {
  let verb = leadingVerb(masked);
  if (!verb) {
    return allowWrites ? { decision: "allow" } : { decision: "deny", reason: "Unclassified SQL blocked in read-only mode." };
  }
  if (verb === "PROFILE") {
    return classifySingleStatement(masked.replace(/^[\s(]*PROFILE\b/i, ""), allowWrites);
  }
  const destructive = destructiveReason(masked, verb);
  if (destructive) {
    if (!allowWrites) {
      return { decision: "deny", reason: `${destructive} is blocked in read-only mode. ${WRITES_HINT}` };
    }
    return { decision: "ask", reason: `${destructive} requires explicit user confirmation.` };
  }
  const isWrite = WRITE_VERBS.has(verb) || EXPORT_TARGET.test(masked) || verb === "SET" && NON_SESSION_SET.test(masked);
  if (isWrite) {
    return allowWrites ? { decision: "allow" } : { decision: "deny", reason: `Write SQL is blocked. ${WRITES_HINT}` };
  }
  if (READ_VERBS.has(verb)) {
    return { decision: "allow" };
  }
  return allowWrites ? { decision: "allow" } : { decision: "deny", reason: "Unclassified SQL blocked in read-only mode." };
}
function classifySql(sql, allowWrites) {
  if (!sql || !sql.trim()) {
    return { decision: "allow" };
  }
  let combined = { decision: "allow" };
  for (const backslashEscapes of [true, false]) {
    for (const statement of scanStatements(sql, backslashEscapes)) {
      combined = strictestResult(combined, classifySingleStatement(statement.masked, allowWrites));
    }
  }
  return combined;
}
function extractSqlFromToolInput(toolInput) {
  let parsed;
  try {
    parsed = JSON.parse(toolInput);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") {
    return null;
  }
  const record = parsed;
  for (const key of ["sql_query", "sql", "query", "statement"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return null;
}

// companion/mcp-hook.ts
var SQL_TOOL_SUFFIXES = /* @__PURE__ */ new Set(["run_sql", "execute_sql", "sql"]);
function writesAllowed() {
  for (const envKey of [
    "CLAUDE_PLUGIN_OPTION_SINGLESTORE_ALLOW_WRITES",
    "SINGLESTORE_ALLOW_WRITES"
  ]) {
    const value = process.env[envKey]?.trim().toLowerCase();
    if (value === "true" || value === "1" || value === "yes") {
      return true;
    }
  }
  return false;
}
function isSingleStoreMcp(input) {
  const serverName = input.mcp_server?.name ?? input.mcp_server_name ?? "";
  if (/singlestore/i.test(serverName)) {
    return true;
  }
  const toolName = input.tool_name ?? "";
  return toolName.includes("mcp__plugin_singlestore_singlestore__") || toolName.includes("mcp__singlestore__");
}
function toolInputJson(input) {
  const raw = input.tool_input;
  if (raw === void 0 || raw === null) {
    return "";
  }
  if (typeof raw === "string") {
    return raw;
  }
  return JSON.stringify(raw);
}
function mcpToolBaseName(toolName) {
  const parts = toolName.split("__");
  return parts[parts.length - 1] ?? toolName;
}
function handleHookInput(input) {
  if (!isSingleStoreMcp(input)) {
    return { decision: "allow" };
  }
  const toolInput = toolInputJson(input);
  const baseName = mcpToolBaseName(input.tool_name ?? "");
  if (!SQL_TOOL_SUFFIXES.has(baseName)) {
    const sql2 = extractSqlFromToolInput(toolInput);
    if (!sql2) {
      return { decision: "allow" };
    }
  }
  const sql = extractSqlFromToolInput(toolInput);
  if (!sql) {
    return { decision: "allow" };
  }
  const allowWrites = writesAllowed();
  const classified = classifySql(sql, allowWrites);
  if (classified.decision === "allow") {
    return { decision: "allow" };
  }
  const message = classified.reason ?? "SingleStore guardrail blocked this SQL.";
  if (classified.decision === "deny") {
    return { decision: "deny", reason: message };
  }
  return {
    decision: "ask",
    reason: `${message} Allow this MCP call?`
  };
}
function emitClaudeDecision(result) {
  if (result.decision === "allow") {
    return;
  }
  const payload = {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: result.decision,
      permissionDecisionReason: result.reason
    }
  };
  process.stdout.write(`${JSON.stringify(payload)}
`);
}
async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function main() {
  const raw = await readStdin();
  if (!raw.trim()) {
    return;
  }
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    emitClaudeDecision({
      decision: "deny",
      reason: "Invalid hook input JSON."
    });
    return;
  }
  emitClaudeDecision(handleHookInput(input));
}
var isDirectRun = process.argv[1]?.includes("mcp-hook") || process.env.SINGLESTORE_MCP_HOOK_CLI === "1";
if (isDirectRun) {
  main().catch(() => {
    emitClaudeDecision({
      decision: "deny",
      reason: "Guardrail hook failed."
    });
    process.exit(1);
  });
}
export {
  handleHookInput
};
