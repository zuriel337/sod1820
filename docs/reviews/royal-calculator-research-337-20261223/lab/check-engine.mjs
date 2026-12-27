// Value and trace parity of the preview adapter against the canonical snapshot. No network.
import { createServer } from "vite";
const server = await createServer({ configFile: new URL("./vite.config.mjs", import.meta.url).pathname, server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const e = await server.ssrLoadModule("/src/engine.js");
const { METHODS, DEPTH_METHODS } = await server.ssrLoadModule("/@fs" + new URL("../../../../src/lib/gematria.js", import.meta.url).pathname);
let values = 0, valueBad = 0, traces = 0; const noTrace = {}, mirrorBad = {};
for (const expr of e.SNAPSHOT.expressions) {
  const canon = e.SNAPSHOT.profiles[expr];
  for (const m of [...METHODS, ...DEPTH_METHODS]) if (m.fn(expr) !== canon[m.key]) (mirrorBad[m.key] ||= []).push(expr);
  for (const row of e.profileOf(expr)) {
    values++; if (row.value !== canon[row.key]) { valueBad++; console.log("VALUE", expr, row); }
    const t = e.traceOf(expr, row.key); if (t) traces++; else (noTrace[row.key] ||= []).push(expr);
  }
  for (const f of e.foldedProfile(expr)) for (const x of f.also) if (x.value !== f.value) console.log("FOLD", expr, f.key, x.key);
  for (const row of e.profileOf(expr)) { const b = e.equivalentBase(row.key, expr); if (b && canon[b] !== canon[row.key]) console.log("EQUIV", expr, row.key, b, canon[row.key], canon[b]); }
}
console.log({ expressions: e.SNAPSHOT.expressions.length, values, valueBad, traces, noTrace: Object.fromEntries(Object.entries(noTrace).map(([k, v]) => [k, v.length])), mirrorBad: Object.fromEntries(Object.entries(mirrorBad).map(([k, v]) => [k, v.length])) });
for (const [a, b] of [["משיח", "נחש"], ["ביאת המשיח", "צירוף מקרים"], ["אהבה", "אחד"], ["דעת", "חכמה"]]) { const m = e.meetings(a, b); console.log(a, "↔", b, m.list.map((x) => `${x.value}${x.same ? "=" : "~"}${x.a.map((r) => r.label)}|${x.b.map((r) => r.label)}`), e.coincidence(a, m.list.length).atLeast, "/", e.coincidence(a, 1).size, e.coincidence(a, 1).histogram); }
console.log(e.meetingPartners("משיח").map((p) => p.expression + ":" + p.list.length));
await server.close();
