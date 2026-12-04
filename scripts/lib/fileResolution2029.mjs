// WHICH FILES DOES AN OPEN ITEM TOUCH — when git cannot say (ZURIEL 4.12.2026, the 101 items "history unavailable").
// Cause found on a shallow clone: `git merge-base main <head>` has no common ancestor in the fetched window, so gitFacts throws, the item gets no file list, and the overlap check
// read "no files" as "no overlap" (a silent pass). That is wrong in both directions, and the answer is neither "block everything" nor "approve what is unknown":
//   1. GIT        gitFacts answered: files are known (basis "git").
//   2. GITHUB     a read-only GET: PR files (`pulls/N/files`), or `compare/main...<head>` for a branch. The same files GitHub shows for the PR. Basis "pr-api" / "compare-api".
//                 `compare` also proves the two cases that need no file list: status identical|behind = nothing of the item is outside main (basis "in-main-api", files []).
//   3. UNRESOLVED nothing answered, or GitHub capped the list (PR files stop at 3000, compare at 300). The item is then judged PER ITEM, never for the whole scope:
//                 an item whose title, branch or body names a path inside my scope is an overlap I cannot rule out (it blocks only if its class blocks), every other item is listed
//                 as "not verified" and neither blocks nor counts as clear. Nothing is approved on missing information: an item with no files is never READY (its class stays AWAITING_DECISION).
// Read only: `gh` GET and `git cat-file`; no fetch beyond what readLiveState already did, no write anywhere.
export const BASES = Object.freeze(["git", "pr-api", "compare-api", "in-main-api", "unresolved"]);
const PR_FILES_CAP = 3000, COMPARE_CAP = 300;

// `api(path)` -> parsed JSON or throws. Returns { files, basis, partial, why }.
export function resolveItemFiles(item, { api, repo, main = "main", maxPages = 30 }) {
  const fail = why => ({ files: [], basis: "unresolved", partial: false, why });
  if (item.kind === "pr" && item.number) {
    const files = [];
    try {
      for (let page = 1; page <= maxPages; page++) {
        const list = api(`repos/${repo}/pulls/${item.number}/files?per_page=100&page=${page}`);
        if (!Array.isArray(list)) return fail("תשובת GitHub לרשימת הקבצים אינה רשימה");
        for (const f of list) { if (f.filename) files.push(f.filename); if (f.previous_filename) files.push(f.previous_filename); }
        if (list.length < 100) return finish(files, "pr-api", files.length >= PR_FILES_CAP);
      }
      return finish(files, "pr-api", true);
    } catch (err) { return fail(`קריאת קבצי ה־PR נכשלה: ${String(err?.message || err).slice(0, 80)}`); }
  }
  const ref = item.headFull || item.branch;
  if (!ref) return fail("אין ענף או SHA לשאול עליו");
  try {
    const c = api(`repos/${repo}/compare/${main}...${encodeURIComponent(ref)}`);
    if (c?.status === "identical" || c?.status === "behind") return { files: [], basis: "in-main-api", partial: false, why: `GitHub: ${c.status} מול ${main} (אין בו דבר שאינו ב־${main})` };
    if (!Array.isArray(c?.files)) return fail("תשובת compare ללא רשימת קבצים");
    return finish(c.files.flatMap(f => [f.filename, f.previous_filename].filter(Boolean)), "compare-api", c.files.length >= COMPARE_CAP || (c.ahead_by ?? 0) > 250);
  } catch (err) { return fail(`compare נכשל: ${String(err?.message || err).slice(0, 80)}`); }
}
function finish(files, basis, capped) {
  const uniq = [...new Set(files)];
  return capped ? { files: uniq, basis: "unresolved", partial: true, why: "GitHub חתך את הרשימה: הקבצים שנקראו חלקיים ואינם הוכחה לשלמות" } : { files: uniq, basis, partial: false, why: null };
}

// Applies the resolver to the items git could not read and says how many of each basis there are. `items` are mutated copies' source: returned new objects.
// `cache` ({get(key), set(key, value)}) is keyed by the exact head sha: a sha never changes, so a resolved answer is final and the session start does not repeat ~50 GET calls. Unresolved answers are never cached.
// `maxCalls` bounds the cost of one start (report mode must stay cheap): items beyond it are UNRESOLVED ("not verified"), not silently clear.
export function resolveUnknownFiles(items, ctx) {
  const { cache = null, maxCalls = 120 } = ctx; let calls = 0;
  const out = items.map(it => {
    if (!it.historyUnavailable && Array.isArray(it.files)) return { ...it, filesBasis: it.filesBasis || "git" };
    const key = it.headFull ? `${it.kind}:${it.headFull}` : null, hit = key && cache?.get?.(key);
    if (hit) return { ...it, files: hit.files, filesBasis: hit.basis, filesWhy: hit.why || null, filesPartial: false, ...(hit.basis === "in-main-api" ? { inMain: true } : {}), filesCached: true };
    if (calls >= maxCalls) return { ...it, files: [], filesBasis: "unresolved", filesWhy: `חרגנו ממגבלת הקריאות של הפתיחה (${maxCalls}): הפריט לא נבדק`, filesPartial: false };
    calls++;
    const r = resolveItemFiles(it, ctx);
    if (key && r.basis !== "unresolved") cache?.set?.(key, { files: r.files, basis: r.basis, why: r.why });
    return { ...it, files: r.files, filesBasis: r.basis, filesWhy: r.why, filesPartial: r.partial, ...(r.basis === "in-main-api" ? { inMain: true } : {}) };
  });
  const count = Object.fromEntries(BASES.map(b => [b, out.filter(i => i.filesBasis === b).length]));
  return { items: out, count, unresolved: out.filter(i => i.filesBasis === "unresolved").map(i => i.label), calls };
}

// A per-item overlap hint for an item whose file list is not known: does its own text name a path inside my scope? Only text the author wrote (title, branch, body); never a guess.
export function textNamesScope(item, scope, overlaps) {
  const text = `${item.title || ""}\n${item.branch || ""}\n${item.body || ""}`;
  const paths = [...new Set(text.match(/(?:[\w.@-]+\/)+[\w.@-]+/g) || [])].filter(p => /\.[a-z0-9]{1,6}$|\/$/i.test(p) || p.includes("/"));
  return paths.filter(p => scope.some(s => overlaps(s, p))).slice(0, 3);
}
