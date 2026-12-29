// One question for every program that wants to change the live project from outside the site: did ZURIEL approve THIS run? (ZURIEL, 27.12.2026, journal d1138a4b)
// The answer comes from the work log and never from the shape of an id. The journal is closed to the public key, so a program reads it the way the merge gate does:
// a fresh export of the journal (scripts/closure-gate-2029.mjs --worklog-query, saved by the tool as a file), whose rows must match the count and digest the database wrote.
//
//   SOD_PRODUCTION_RUN_APPROVED=<id of the approval row>   SOD_PRODUCTION_RUN_JOURNAL=<the export file>
//
// The row: status ZURIEL_APPROVAL_RECORDED, and in what_we_did: ציטוט (the owner's words) · סוג: ריצה-בייצור · תוכנית: <the exact file> ·
// פעולות: POST /functions/v1/x, PATCH /rest/v1/y (exact, no wildcard) · תוקף עד: <time, at most 72 hours after the row>.
// What it does not prove: the digest shows the file was not cut or altered by mistake; it is not a signature. The right to write the row stays with the owner's words alone.
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { APPROVAL_LOG_MAX_AGE_MIN, APPROVAL_MAX_HOURS, APPROVAL_STATUS, parseApproval, readWorklog } from "../closure-gate-2029.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const field = (row, name) => (String(row?.what_we_did || "").match(new RegExp(`(?:^|\\n)\\s*${name}\\s*:\\s*([^\\n]+)`)) || [])[1]?.trim() || "";
export const programOf = file => file ? relative(ROOT, resolve(file)).replaceAll("\\", "/") : "";
export const callOf = (verb, path) => `${String(verb).toUpperCase()} ${String(path).split("?")[0]}`;

export function checkProductionRun({ id, journal, program, calls = [], now = Date.now() }) {
  if (!id || !journal) return ["the run names no approval row and journal export"];
  const log = readWorklog(journal);
  if (!log.rows || !log.meta) return ["the journal export was not read: missing, cut, or without the database's own count and digest"];
  const age = (now - Date.parse(log.meta.at)) / 60000;
  if (!(age <= APPROVAL_LOG_MAX_AGE_MIN && age > -2)) return [`the journal export is not from the last ${APPROVAL_LOG_MAX_AGE_MIN} minutes`];
  // The latest row of a task is exported once more in a short form; the approval is the row that carries its own words.
  const row = log.rows.find(item => item.id === id && item.status === APPROVAL_STATUS && field(item, "ציטוט"));
  if (!row) return ["the journal has no recorded approval with this id"];
  const approval = parseApproval(row), until = Date.parse(approval.until), at = Date.parse(approval.at), problems = [];
  if (!/מאשר|אישור|approve/i.test(approval.quote)) problems.push("the row does not quote the owner's approval");
  if (approval.kind !== "ריצה-בייצור") problems.push("the row approves something else, not a run against the live project");
  if (!(until > now)) problems.push("the approval has expired");
  if (!(until - at <= APPROVAL_MAX_HOURS * 36e5)) problems.push(`the approval is longer than ${APPROVAL_MAX_HOURS} hours`);
  if (!program || field(row, "תוכנית") !== program) problems.push(`the approval is not for ${program || "code typed on the command line"}`);
  const allowed = field(row, "פעולות").split(",").map(item => item.trim());
  for (const call of calls) if (!allowed.includes(call)) problems.push(`the approval does not name ${call}`);
  return problems;
}

// An operational tool asks once, before it does anything. Its scheduled run is the reviewed copy on main, in the site's own GitHub Actions, and goes on as it was.
export function requireProductionRun(calls, { env = process.env, file = process.argv[1], now } = {}) {
  if (env.GITHUB_ACTIONS === "true" && env.GITHUB_REPOSITORY === "zuriel337/sod1820" && env.GITHUB_REF === "refs/heads/main") return;
  const problems = checkProductionRun({ id: env.SOD_PRODUCTION_RUN_APPROVED, journal: env.SOD_PRODUCTION_RUN_JOURNAL, program: programOf(file), calls, now });
  if (problems.length) throw new Error(`production_run_not_approved: ${problems.join("; ")}`);
}
