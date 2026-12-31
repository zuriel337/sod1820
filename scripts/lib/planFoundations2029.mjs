// The open foundations of the canonical plan (docs/2029-implementation-dependency-plan-v1.md#foundations-20261226), read for the session-start report
// (ZURIEL 26.12.2026: the system reminds, the owner does not have to remember). Report only: it never blocks and holds no list of its own.
export const PLAN_FILE = "docs/2029-implementation-dependency-plan-v1.md";
const DAY = 86400000, CLASSES = ["חוסם", "במקביל", "אחר כך"];
const cells = line => line.split("|").slice(1, -1).map(cell => cell.trim());

export function planFoundations(text) {
  const from = String(text || "").indexOf("<!-- foundations-checked:");
  if (from < 0) return null;
  const part = text.slice(from), checked = part.match(/^<!-- foundations-checked: (\d{4}-\d{2}-\d{2})/)?.[1] || null, rows = [];
  for (const line of part.split("\n").slice(1)) {
    if (/^#/.test(line)) break;
    if (!/^\| י\d+ \|/.test(line)) continue;
    const [id, name, packages, kind, needs, twice, closes] = cells(line);
    rows.push({ id, name, packages, kind, needs, twice, closes });
  }
  // The plan itself says which foundations are closed, in one sentence above the table of what remains. Only the marks up to its full stop count:
  // the next sentences speak of foundations that are open, or were opened again.
  const closed = part.match(/^היסודות שנסגרו:([^.\n]*)\./m)?.[1].match(/י\d+/g) || [];
  return { checked, rows, closed };
}

export function planProblems(plan) {
  if (!plan) return ["the plan has no list of foundations"];
  const seen = new Set(), problems = [];
  if (!plan.checked) problems.push("the list has no date of its last check");
  for (const row of plan.rows) {
    if (seen.has(row.id)) problems.push(`${row.id}: the mark is used twice`); seen.add(row.id);
    if (!CLASSES.includes(row.kind)) problems.push(`${row.id}: unknown class ${row.kind}`);
    if (!row.name || !row.packages || !row.closes) problems.push(`${row.id}: a name, a package and what closes it are needed`);
    if (row.kind !== "אחר כך" && (!row.twice || row.twice === "—")) problems.push(`${row.id}: say what would be built twice`);
  }
  for (const row of plan.rows) for (const id of row.needs?.match(/י\d+/g) || []) if (!seen.has(id)) problems.push(`${row.id}: depends on ${id}, which is not in the list`);
  for (const id of plan.closed) if (!seen.has(id)) problems.push(`${id}: closed, and is not in the list`);
  return problems;
}

export function planNotice(text, now = Date.now()) {
  const plan = planFoundations(text);
  if (!plan?.rows.length) return [];
  const open = plan.rows.filter(row => !plan.closed.includes(row.id)), block = open.filter(row => row.kind === "חוסם"), age = plan.checked ? Math.floor((now - Date.parse(plan.checked)) / DAY) : null;
  if (!open.length) return [];
  const shut = plan.rows.length - open.length;
  const out = [`יסודות פתוחים בתוכנית (${open.length}, מהם ${block.length} חוסמים הרחבה שנשענת עליהם${shut ? `; ${shut} סגורים` : ""}). הפירוט: ${PLAN_FILE}#foundations-20261226`];
  if (block.length) out.push(`  ${block.map(row => `${row.id} ${row.name.split(/[:,]/)[0]} (${row.packages})`).join(" · ")}`);
  if (age === null || age > 14) out.push(`  הרשימה לא נבדקה ${age === null ? "במועד ידוע" : `${age} ימים`}: לעדכן אותה לפני פתיחת הרחבה.`);
  return out;
}

// A session that resumes on an older branch loads that branch's instructions, not today's (ZURIEL, 28.12.2026: new and existing sessions read the
// current contracts). `changed` is what main changed since the branch left it. The same line is shown to every agent at the start.
export const GUIDANCE = ["CLAUDE.md", "AGENTS.md", "SOD1820_DESIGN_CONTRACT_V2.md", "docs/agent-workflows"];
export function guidanceNotice(changed) {
  const old = (changed || []).filter(file => GUIDANCE.some(g => file === g || file.startsWith(`${g}/`)));
  if (!old.length) return [];
  return [`הוראות העבודה בענף הזה ישנות (${old.slice(0, 5).join(", ")}${old.length > 5 ? ` ועוד ${old.length - 5}` : ""}). לפני כתיבה או עיצוב: git merge origin/main. עד אז קוראים אותן כך: git show origin/main:<קובץ>.`];
}
