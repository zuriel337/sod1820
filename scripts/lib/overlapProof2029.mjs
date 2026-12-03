// Overlap proof (337, 3.12.2026). Prepared policy, OFF by default: it acts only when the ownership-lease policy `weakOverlapOpens` is on (the same switch as the lease).
//
// The question: two writers whose work is linked ONLY by an import edge (no common file, no common route). May they work in parallel?
//   Yes, when it is PROVEN that (1) there is no write collision (no common file or surface: already the definition of a "weak" overlap) and (2) the work on the other side
//   does not change the contract that this side imports. Whatever cannot be read is UNKNOWN, and UNKNOWN keeps the gate blocking.
// The contract here is the EXPORT SURFACE: the exported names and the parameter list of exported functions. It is an indication by text: it does not see behaviour, value shapes
// or types, so it is a floor and not a proof of compatibility. That is why a real dependency still requires a re-check before release (compatGate, the closing block).
//
// Pure functions: every input is passed in, nothing reads git or the disk, so the same inputs always give the same answer.

const stripComments = src => String(src).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"`\\])\/\/.*$/gm, "$1");
const sig = p => String(p || "").replace(/\s+/g, " ").trim();
const ID = "[A-Za-z_$][\\w$]*";

// name -> signature ("fn(a, b)", "class", "value", "default", "*:<module>"). Names only for values: a changed value is invisible here (documented floor).
export function exportSurface(src) {
  const m = new Map(), code = stripComments(src ?? "");
  for (const x of code.matchAll(new RegExp(`^\\s*export\\s+(?:async\\s+)?function\\s*\\*?\\s*(${ID})\\s*\\(([^)]*)\\)`, "gm"))) m.set(x[1], `fn(${sig(x[2])})`);
  for (const x of code.matchAll(new RegExp(`^\\s*export\\s+class\\s+(${ID})`, "gm"))) m.set(x[1], "class");
  for (const x of code.matchAll(new RegExp(`^\\s*export\\s+(?:const|let|var)\\s+(${ID})\\s*=\\s*(?:async\\s*)?(?:\\(([^)]*)\\)|(${ID}))\\s*=>`, "gm"))) m.set(x[1], `fn(${sig(x[2] ?? x[3])})`);
  for (const x of code.matchAll(new RegExp(`^\\s*export\\s+(?:const|let|var)\\s+(${ID})`, "gm"))) if (!m.has(x[1])) m.set(x[1], "value");
  for (const x of code.matchAll(/^\s*export\s+default\s+(?:async\s+)?(?:function\s*\*?\s*[\w$]*\s*\(([^)]*)\)|class\b|[\s\S])/gm)) m.set("default", x[1] !== undefined ? `fn(${sig(x[1])})` : "default");
  for (const x of code.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) for (const part of x[1].split(",")) { const p = part.trim(); if (!p) continue; const name = (p.split(/\s+as\s+/)[1] || p).trim(); if (name) m.set(name, m.get(name) || "value"); }
  for (const x of code.matchAll(/^\s*export\s*\*\s*(?:as\s+(\w+)\s*)?from\s*["']([^"']+)["']/gm)) m.set(x[1] || `*:${x[2]}`, `*:${x[2]}`);
  return m;
}

// before/after are export surfaces. removed and changed are what can break a consumer; added cannot.
export function contractDelta(beforeSrc, afterSrc) {
  if (beforeSrc == null || afterSrc == null) return { unknown: true, removed: [], changed: [], added: [] };
  const a = exportSurface(beforeSrc), b = exportSurface(afterSrc), removed = [], changed = [], added = [];
  for (const [k, v] of a) { if (!b.has(k)) removed.push(k); else if (b.get(k) !== v) changed.push(k); }
  for (const k of b.keys()) if (!a.has(k)) added.push(k);
  return { unknown: false, removed, changed, added };
}
export const isBreaking = d => !d.unknown && (d.removed.length > 0 || d.changed.length > 0);

// The names `src` imports from the module that `resolve(spec)` maps to `target`. "*" = every export may matter (namespace, dynamic import, re-export-all, or anything not understood).
export function importedNames(src, target, resolve) {
  const names = new Set(), code = stripComments(src ?? "");
  const mark = s => resolve(s) === target;
  for (const x of code.matchAll(/import\s*(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s*as\s+[\w$]+)?\s*from\s*["']([^"']+)["']/g)) {
    if (!mark(x[3])) continue;
    if (x[1]) names.add("default");
    if (x[2] !== undefined) for (const p of x[2].split(",")) { const n = p.trim().split(/\s+as\s+/)[0].trim(); if (n) names.add(n); }
    if (x[1] === undefined && x[2] === undefined) names.add("*");
  }
  for (const x of code.matchAll(/export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) if (mark(x[2])) for (const p of x[1].split(",")) { const n = p.trim().split(/\s+as\s+/)[0].trim(); if (n) names.add(n); }
  for (const x of code.matchAll(/export\s*\*\s*(?:as\s+\w+\s*)?from\s*["']([^"']+)["']/g)) if (mark(x[1])) names.add("*");
  for (const x of code.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)) if (mark(x[1])) names.add("*");
  return names;
}

// Pre-write proof for ONE rival item whose only link to the scope is an import edge.
//   scope        : my declared paths           files : the rival's changed files (its diff against main)
//   imports      : Map file -> Set(imported files) over scope + rival files           textImports : edges that exist only inside a string or comment
//   readBase/readRival/readMine(path) -> text | null (does not exist there) | undefined (cannot be read)
//   resolve(from, spec) -> normalised file path
// Result state: PROVEN | PROVEN_WITH_OBLIGATIONS | CONTRACT_CHANGED | UNKNOWN. Only PROVEN* may open a stopped overlap.
export function proveImportOnly({ scope, files, imports, textImports = new Map(), overlaps, readBase, readRival, readMine, resolve }) {
  const scopeFiles = [...imports.keys()].filter(f => scope.some(s => overlaps(s, f)));
  const edges = [], reasons = [], obligations = [];
  for (const f of files) for (const s of scopeFiles) {
    if (imports.get(s)?.has(f)) edges.push({ dir: "SCOPE_IMPORTS_RIVAL", from: s, to: f, text: !!textImports.get(s)?.has(f) });
    if (imports.get(f)?.has(s)) edges.push({ dir: "RIVAL_IMPORTS_SCOPE", from: f, to: s, text: !!textImports.get(f)?.has(s) });
  }
  if (!edges.length) return { state: "UNKNOWN", edges, reasons: ["לא נמצאה קשת ייבוא בין התחום לקבצי העבודה האחרת: אי אפשר להוכיח, השער נשאר חוסם"], obligations };
  let state = "PROVEN";
  const RANK = { PROVEN: 0, PROVEN_WITH_OBLIGATIONS: 1, UNKNOWN: 2, CONTRACT_CHANGED: 3 };   // both of the last two block; the worse is reported
  const worse = s => { if (RANK[s] > RANK[state]) state = s; };
  for (const e of edges) {
    if (e.dir === "RIVAL_IMPORTS_SCOPE") {
      // They consume a file that I may change: nothing to prove about their side; the duty is on mine and is checked at closing (compatGate).
      obligations.push(`${e.to}: ${e.from} (בעבודה האחרת) מייבא אותו. אסור לשנות את משטח הייצוא שלו (הסרה או שינוי חתימה) בלי בדיקת תאימות לפני שחרור`);
      worse("PROVEN_WITH_OBLIGATIONS"); continue;
    }
    // I consume a file that they change: prove that their change keeps the names I import.
    const before = readBase(e.to), after = readRival(e.to), mine = readMine(e.from);
    if (before === undefined || after === undefined || mine === undefined) { reasons.push(`${e.to}: לא ניתן לקרוא את הקובץ (בסיס, ראש העבודה האחרת או קובץ שלי): מידע חסר`); worse("UNKNOWN"); continue; }
    if (before === null && after === null) { reasons.push(`${e.to}: אינו קיים לא בבסיס ולא בעבודה האחרת`); worse("UNKNOWN"); continue; }
    if (after === null) { reasons.push(`${e.to}: העבודה האחרת מוחקת קובץ ש־${e.from} מייבא`); worse("CONTRACT_CHANGED"); continue; }
    if (before === null) { obligations.push(`${e.to}: קובץ חדש בעבודה האחרת, ו־${e.from} מייבא אותו`); worse("PROVEN_WITH_OBLIGATIONS"); continue; }
    const used = e.text ? new Set(["*"]) : importedNames(mine, e.to, spec => resolve(e.from, spec));
    if (!used.size) { reasons.push(`${e.from}: לא ניתן לקבוע אילו שמות מיובאים מ־${e.to}`); worse("UNKNOWN"); continue; }
    const d = contractDelta(before, after), hit = [...d.removed, ...d.changed].filter(n => used.has("*") || used.has(n));
    if (hit.length) { reasons.push(`${e.to}: העבודה האחרת משנה את החוזה המשותף (${hit.join(", ")}) ש־${e.from} מייבא`); worse("CONTRACT_CHANGED"); continue; }
    if (d.added.length) { obligations.push(`${e.to}: נוספו ייצואים בעבודה האחרת (${d.added.slice(0, 4).join(", ")}): תוספת אינה שבירה`); worse("PROVEN_WITH_OBLIGATIONS"); }
  }
  return { state, edges, reasons, obligations };
}

// The decision for one stopped overlap. `proof` is what proveImportOnly returned (or undefined when nobody computed it).
export function weakOverlapDecision(proof) {
  if (!proof) return { open: false, why: "לא חושבה הוכחה לחפיפה: מידע חסר, השער נשאר חוסם" };
  if (proof.state === "PROVEN" || proof.state === "PROVEN_WITH_OBLIGATIONS") return { open: true, obligations: proof.obligations };
  if (proof.state === "CONTRACT_CHANGED") return { open: false, why: `שינוי בחוזה משותף: ${proof.reasons.join("; ")}` };
  return { open: false, why: `מידע חסר: ${proof.reasons.join("; ") || "אין"}; השער נשאר חוסם` };
}

// The closing block, for the work that opened beside another writer. Files I changed whose export surface was REMOVED or CHANGED and that still have importers I did not touch
// (code importers; a text-only edge is reported, not required) need a line `תאימות: <file> · RECHECKED(<test path>)`, naming a test that exists.
// Report mode shows it as a note; the caller decides (same switch as the other closing checks).
export function compatGate(text, { touchedFiles = [], readBase, readNow, dependents = () => [], fileExists = () => true }) {
  const problems = [], notes = [], need = [];
  const lines = [...String(text).matchAll(/תאימות:\s*(\S+)\s*·\s*RECHECKED\(([^)]+)\)/g)].map(m => ({ file: m[1], tests: m[2].split(/[;,]/).map(s => s.trim()).filter(Boolean) }));
  for (const f of touchedFiles) {
    if (!/\.(m?jsx?|cjs|tsx?)$/.test(f)) continue;
    const b = readBase(f), n = readNow(f);
    if (b === undefined || n === undefined) { notes.push(`${f}: משטח הייצוא לא נקרא (בסיס או עץ): לא נבדקה תאימות`); continue; }
    if (b === null) continue;                        // a new file has no consumers that rely on it yet
    const d = contractDelta(b, n === null ? "" : n);  // a deleted file removes every export
    if (!isBreaking(d)) { if (d.added.length) notes.push(`${f}: נוספו ייצואים (${d.added.slice(0, 4).join(", ")}), בלי שבירה`); continue; }
    const untouched = dependents(f).filter(x => !touchedFiles.includes(x.file)), real = untouched.filter(x => !x.textOnly), textOnly = untouched.filter(x => x.textOnly);
    for (const x of textOnly) notes.push(`${f}: ${x.file} מזכיר אותו בטקסט בלבד; אם המחרוזת מורצת (esbuild, קובץ שנכתב) זו תלות אמיתית`);
    if (!real.length) continue;
    need.push({ file: f, delta: d, dependents: real.map(x => x.file) });
    const l = lines.find(x => x.file === f);
    if (!l) problems.push(`${f}: חוזה הייצוא שונה (הוסרו: ${d.removed.join(", ") || "-"}; שונו: ${d.changed.join(", ") || "-"}) ויש מייבאים שלא נגעו בהם (${real.slice(0, 3).map(x => x.file).join(", ")}). נדרשת שורה: תאימות: ${f} · RECHECKED(<בדיקה>)`);
    else if (!l.tests.some(t => fileExists(t))) problems.push(`${f}: שורת התאימות נוקבת בבדיקה שאינה במאגר (${l.tests.join(", ")})`);
  }
  return { problems, notes, need };
}
