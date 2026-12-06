#!/usr/bin/env node
// PROPOSED ONLY — not registered in .claude/settings.json and not active (deploy_on_request v5 §11.2).
// PreToolUse hook for mcp__Supabase__execute_sql. Reads {tool_name, tool_input:{query}} on stdin.
// Technical bound: auto-approves EXACTLY one statement shape and nothing else; every other query is left
// to the normal permission flow (this hook never denies, never widens, never approves anything else).
//   select public.refresh_traffic_daily(<integer 1..120>)      (optional trailing semicolon, any whitespace/case)
// The hash, cadence and measurement-window preconditions of §11.2 are checked by the agent before the call and
// logged in the AFTER row; they cannot be enforced by a regex, so this hook is a floor, not the whole control.
import { readFileSync } from 'node:fs';
const EXACT = /^\s*select\s+public\.refresh_traffic_daily\(\s*([0-9]{1,3})\s*\)\s*;?\s*$/i;
export function decide(input) {
  const q = input?.tool_input?.query;
  if (input?.tool_name !== 'mcp__Supabase__execute_sql' || typeof q !== 'string') return null;
  if (q.length > 80) return null;
  const m = EXACT.exec(q);
  if (!m) return null;
  const n = Number(m[1]);
  if (!(n >= 1 && n <= 120)) return null;
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: 'deploy_on_request v5 §11.2: exact refresh_traffic_daily(1..120)' } };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const out = decide(JSON.parse(readFileSync(0, 'utf8') || '{}'));
  if (out) process.stdout.write(JSON.stringify(out));
}
