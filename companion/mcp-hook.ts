#!/usr/bin/env node

import { classifySql, extractSqlFromToolInput } from "./sql-guard";

type HookInput = {
  hook_event_name?: string;
  tool_name?: string;
  tool_input?: string | Record<string, unknown>;
  mcp_server_name?: string;
  mcp_server?: { name?: string };
};

export type GuardrailDecision = "allow" | "deny" | "ask";

export type GuardrailResult = {
  decision: GuardrailDecision;
  reason?: string;
};

const SQL_TOOL_SUFFIXES = new Set(["run_sql", "execute_sql", "sql"]);

function writesAllowed(): boolean {
  for (const envKey of [
    "CLAUDE_PLUGIN_OPTION_SINGLESTORE_ALLOW_WRITES",
    "SINGLESTORE_ALLOW_WRITES",
  ]) {
    const value = process.env[envKey]?.trim().toLowerCase();
    if (value === "true" || value === "1" || value === "yes") {
      return true;
    }
  }
  return false;
}

function isSingleStoreMcp(input: HookInput): boolean {
  const serverName = input.mcp_server?.name ?? input.mcp_server_name ?? "";
  if (/singlestore/i.test(serverName)) {
    return true;
  }
  const toolName = input.tool_name ?? "";
  return (
    toolName.includes("mcp__plugin_singlestore_singlestore__") ||
    toolName.includes("mcp__singlestore__")
  );
}

function toolInputJson(input: HookInput): string {
  const raw = input.tool_input;
  if (raw === undefined || raw === null) {
    return "";
  }
  if (typeof raw === "string") {
    return raw;
  }
  return JSON.stringify(raw);
}

function mcpToolBaseName(toolName: string): string {
  const parts = toolName.split("__");
  return parts[parts.length - 1] ?? toolName;
}

export function handleHookInput(input: HookInput): GuardrailResult {
  if (!isSingleStoreMcp(input)) {
    return { decision: "allow" };
  }

  const toolInput = toolInputJson(input);
  const baseName = mcpToolBaseName(input.tool_name ?? "");

  if (!SQL_TOOL_SUFFIXES.has(baseName)) {
    const sql = extractSqlFromToolInput(toolInput);
    if (!sql) {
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
    reason: `${message} Allow this MCP call?`,
  };
}

function emitClaudeDecision(result: GuardrailResult): void {
  if (result.decision === "allow") {
    return;
  }

  const payload = {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: result.decision,
      permissionDecisionReason: result.reason,
    },
  };
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const raw = await readStdin();
  if (!raw.trim()) {
    return;
  }

  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    emitClaudeDecision({
      decision: "deny",
      reason: "Invalid hook input JSON.",
    });
    return;
  }

  emitClaudeDecision(handleHookInput(input));
}

const isDirectRun =
  process.argv[1]?.includes("mcp-hook") ||
  process.env.SINGLESTORE_MCP_HOOK_CLI === "1";

if (isDirectRun) {
  main().catch(() => {
    emitClaudeDecision({
      decision: "deny",
      reason: "Guardrail hook failed.",
    });
    process.exit(1);
  });
}
