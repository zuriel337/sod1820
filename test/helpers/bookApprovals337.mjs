// A simulated owner's approval, for a test only. The real records are src/data/bookAcceptance2029.js, and no test writes there.
// `recordApprovals({ slug: true | false })` before the first dynamic import of the product: `true` = the book has an approval, `false` = it has none.
import { registerHooks } from "node:module";

export const SIMULATED = Object.freeze({ on: "2026-12-30", decision: "00000000-0000-4000-8000-000000000337", evidence: "test/helpers/bookApprovals337.mjs" });
const HEAD = "export const BOOK_ACCEPTANCE = Object.freeze({";
export function recordApprovals(books) {
  registerHooks({ load(url, context, next) {
    const loaded = next(url, context); if (!url.endsWith("/src/data/bookAcceptance2029.js")) return loaded;
    const source = String(loaded.source); if (source.split(HEAD).length !== 2) throw new Error("the acceptance record has another form: this simulation proves nothing");
    return { ...loaded, source: `const simulated = rows => Object.freeze({ ...rows, ...Object.fromEntries(Object.entries(${JSON.stringify(books)}).map(([slug, given]) => [slug, { ...rows[slug], approval: given ? ${JSON.stringify(SIMULATED)} : undefined }])) });\n${source.replace(HEAD, "export const BOOK_ACCEPTANCE = simulated({")}` };
  } });
}
/** The same for the BUILT product: the file that holds the acceptance record, with the approval of one book given or taken away. `null` = not that file. */
export function approvedInBuild(code, slug, given = true) {
  const parts = code.split(/Object\.freeze\(\{(?="ahavat-torah":Object\.freeze\(\{open:)/); if (parts.length !== 2) return null;
  // The end of the record: the brackets are counted, and what stands in quotes is passed over. The build may write a record of checks in any form.
  const rest = parts[1]; let depth = 1, end = 0, quote = "";
  for (; depth && end < rest.length; end += 1) { const c = rest[end]; if (quote) { if (c === "\\") end += 1; else if (c === quote) quote = ""; } else if ("\"'`".includes(c)) quote = c; else if ("({[".includes(c)) depth += 1; else if (")}]".includes(c)) depth -= 1; }
  if (depth || rest[end] !== ")") throw new Error("the acceptance record has another form in the build: this simulation proves nothing");
  const name = JSON.stringify(slug);
  return `${parts[0]}(rows=>Object.freeze({...rows,${name}:{...rows[${name}],approval:${given ? JSON.stringify(SIMULATED) : "undefined"}}}))({${rest.slice(0, end)})${rest.slice(end + 1)}`;
}
