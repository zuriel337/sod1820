// Closure picture for the admin centre (ZURIEL 1.12.2026): open work by task from the existing work log, and the open PRs from the
// closure gate's snapshot (scripts/closure-gate-2029.mjs --snapshot). Pure functions; the reads stay in the gate component.
// Status words follow the existing ladder (CLAUDE.md §12, deploy_on_request v4); nothing here writes or decides for ZURIEL.

export const FREEZE_TASK_KEY = "CLOSURE_GATE_FREEZE_337_20261201";

export const WORK_BUCKETS = Object.freeze([
  { id: "awaiting", label: "ממתינה להכרעתך", re: /AWAITING|READY_FOR|REVIEW|ממתין|לאישור|MERGED_NOT_DEPLOYED|PROPOSAL|NOT APPLIED|NOT_APPLIED/i },
  { id: "blocked", label: "חסומה", re: /BLOCKED|חסום|FAILED|נכשל/i },
  { id: "active", label: "בעבודה", re: /IN_PROGRESS|BEFORE|CLAIM|WORKING|בעבודה/i },
  { id: "branch", label: "בענף בלבד", re: /BRANCH[-_ ]ONLY|COMMITTED|IMPLEMENTED|PREVIEW/i },
  { id: "closed", label: "נסגרה", re: /\b(COMPLETED|DONE|VERIFIED|LIVE|CLOSED|AFTER_DONE|SUPERSEDED)\b|הושלם|נסגר/i },
]);

// The latest row per task_key decides its state; a task whose latest row names no actor or no next step is "without an owner or decision".
export function workClosure(rows, { now = Date.now(), staleDays = 7 } = {}) {
  const latest = new Map();
  for (const r of rows || []) {
    if (!r || !r.task_key) continue;
    const seen = latest.get(r.task_key);
    if (!seen || Date.parse(r.created_at) > Date.parse(seen.created_at)) latest.set(r.task_key, r);
  }
  const tasks = [...latest.values()].map(r => {
    const status = String(r.status || "");
    const bucket = (WORK_BUCKETS.find(b => b.id === "closed").re.test(status) && !/NOT[ _]?(MERGED|DEPLOYED)|BRANCH[-_ ]ONLY/i.test(status))
      ? "closed" : (WORK_BUCKETS.find(b => b.id !== "closed" && b.re.test(status))?.id || "unknown");
    const idleDays = Math.floor((now - Date.parse(r.created_at)) / 864e5);
    const noDecision = bucket !== "closed" && (!r.from_actor || !String(r.open_threads || "").trim());
    return { taskKey: r.task_key, actor: r.from_actor || null, at: r.created_at, status: status.slice(0, 80), topic: String(r.topic || "").slice(0, 140),
      next: String(r.open_threads || "").slice(0, 220), bucket, idleDays, stale: bucket !== "closed" && idleDays > staleDays, noDecision };
  }).filter(t => t.taskKey !== FREEZE_TASK_KEY).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const count = id => tasks.filter(t => t.bucket === id).length;
  return { tasks, open: tasks.filter(t => t.bucket !== "closed"), counts: Object.fromEntries([...WORK_BUCKETS.map(b => [b.id, count(b.id)]), ["unknown", count("unknown")],
    ["stale", tasks.filter(t => t.stale).length], ["noDecision", tasks.filter(t => t.noDecision).length]]) };
}

// The freeze is a work-log row by ZURIEL's instruction; it is active until a later row of the same key says it is lifted.
export function freezeState(rows) {
  const mine = (rows || []).filter(r => r && r.task_key === FREEZE_TASK_KEY).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
  if (!mine) return { active: false };
  const lifted = /LIFTED|בוטל|הוסר/i.test(String(mine.status || ""));
  return { active: !lifted, since: mine.created_at, note: String(mine.topic || "").slice(0, 160) };
}

// Board snapshot → groups in the order ZURIEL acts on them: present for release, close what is proven replaced, decide the rest.
// The snapshot is a reflection made by scripts/closure-gate-2029.mjs; the authority stays in the work log, GitHub and ZURIEL.
export const BOARD_ORDER = Object.freeze(["READY_FOR_APPROVAL", "SUPERSEDED_PROVEN", "SUPERSEDED_CANDIDATE", "BLOCKED", "AWAITING_DECISION", "IN_PROGRESS", "PARKED_RECORDED"]);
export function boardSummary(board) {
  const prs = board?.prs || [];
  return BOARD_ORDER.map(cls => ({ cls, ...(board?.classes?.[cls] || {}), prs: prs.filter(p => p.cls === cls) })).filter(g => g.prs.length);
}
export function closureCounts(board) {
  const n = cls => (board?.prs || []).filter(p => [].concat(cls).includes(p.cls)).length;
  return { ready: n("READY_FOR_APPROVAL"), replaced: n("SUPERSEDED_PROVEN"), review: n("SUPERSEDED_CANDIDATE"), decide: n(["AWAITING_DECISION", "BLOCKED"]) };
}
