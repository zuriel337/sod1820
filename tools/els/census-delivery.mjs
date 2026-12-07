// Export the same administration panel as a portable, local-only review.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { cipherCensusEvidence } from "../../src/lib/elsCensusReview.js";
import { resolve2029Palette } from "../../src/lib/paletteTokens2029.js";
import { RADIUS, TYPEFACE } from "../../src/lib/designTokens.js";

const [, , reportFile, hashesFile, destination] = process.argv;
if (!reportFile || !hashesFile || !destination)
  throw new Error("שימוש: node tools/els/census-delivery.mjs REPORT_JSON LIVE_HASHES_JSON OUTPUT_DIR");
const root = fileURLToPath(new URL("../../", import.meta.url));
const report = JSON.parse(readFileSync(reportFile, "utf8"));
const hashes = new Map(JSON.parse(readFileSync(hashesFile, "utf8")).map(row => [row.id, row.review_hash]));
if (hashes.size !== report.rows.length || report.rows.some(row => !/^[a-f0-9]{32}$/.test(hashes.get(row.id))))
  throw new Error("חתימות המפקד אינן תואמות למזהי הרשומות");

const json = value => JSON.stringify(value).replace(/</g, "\\u003c");
const results = new Map(report.results.map(row => [row.id, row]));
const duplicateIds = new Set(report.exactDuplicates.flat());
const entries = report.rows.map(row => {
  const result = results.get(row.id);
  const hit = result.anchor.hit || result.anchor.replayCandidate;
  const reference = result.sourceReferences?.[0];
  return {
    id: row.id, evidence: cipherCensusEvidence(row),
    audit: {
      anchor: { state: result.anchor.state, selections: result.anchor.selections, start: hit?.start, dir: hit?.dir },
      geometry: result.geometry, duplicate: duplicateIds.has(row.id), missingEngineDetail: result.missingEngineDetail,
      intersections: result.intersections.length,
      findings: result.findings.reduce((counts, finding) => ({ ...counts, [finding.state]: (counts[finding.state] || 0) + 1 }), {}),
      reference: reference ? `${reference.book} ${reference.chapter}:${reference.verse}` : null,
      preview: result.preview, quality: result.quality,
    },
  };
});
const auditById = new Map(entries.map(item => [item.id, item.audit]));
const rows = report.rows.map(row => {
  const { positions, engine_detail, evidence_hash, ...display } = row;
  return { ...display, audit: auditById.get(row.id) };
});

mkdirSync(destination, { recursive: true, mode: 0o700 });
const save = (name, content) => writeFileSync(join(destination, name), content, { mode: 0o600 });
const display = await build({
  stdin: { resolveDir: root, sourcefile: "census-portable.jsx", loader: "jsx", contents: `
    import React from "react";
    import { createRoot } from "react-dom/client";
    import { ElsCensusView } from "./src/components/experience2029/ElsCensusView2029.jsx";
    import "./src/components/experience2029/sod2029.css";
    const data = JSON.parse(document.getElementById("census-data").textContent);
    createRoot(document.getElementById("census")).render(
      <ElsCensusView rows={data.rows} snapshotAt={data.measured_at} matrixOrigin="https://sod1820.co.il" />);
  ` },
  platform: "browser", bundle: true, minify: true, write: false, outdir: "census-preview",
  format: "iife", define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none",
});
const script = display.outputFiles.find(file => file.path.endsWith(".js")).text.replace(/<\/script/gi, "<\\/script");
const css = display.outputFiles.find(file => file.path.endsWith(".css")).text;
const scriptDigest = createHash("sha256").update(script).digest("base64");
const palette = resolve2029Palette("dark");
const paletteKeys = {
  page: "pageBg", panel: "card", "panel-soft": "cardSoft", "panel-grad": "cardGrad",
  line: "border", "line-strong": "borderStrong", ink: "ink", muted: "inkSoft", glow: "glow",
  accent: "accent", "accent-text": "accentText", "accent-btn": "accentBtn", "accent-secondary": "accentSecondary",
  "brand-gold": "brandGold", "brand-sapphire": "brandSapphire", discovery: "accentDiscovery",
  "on-accent": "onAccent", "focus-ring": "focusRing", "warm-accent": "warmAccent",
};
const tokens = Object.entries(paletteKeys).map(([name, role]) => `--s29-${name}:${palette[role]}`).join(";");
const layout = `body{${tokens};--s29-font-ui:${TYPEFACE.ui};--s29-radius:${RADIUS.xl}px;margin:0;background:var(--s29-page);color:var(--s29-ink);font-family:var(--s29-font-ui);color-scheme:dark}
  main{max-inline-size:1120px;margin:auto;padding:12px} summary{cursor:pointer;min-block-size:44px;padding-block:10px} a{color:var(--s29-accent-text)}`;
save("els-337.html", `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${scriptDigest}'; style-src 'unsafe-inline';">
  <title>מפקד הצפנים · 337</title><style>${layout}\n${css}</style></head>
  <body><main id="census"><p>פותח את מפקד הצפנים…</p></main>
  <noscript>כדי לסנן ולסווג צפנים, פתחו את הקובץ בדפדפן שמריץ קוד מקומי.</noscript>
  <script type="application/json" id="census-data">${json({ measured_at: report.measured_at, rows })}</script><script>${script}</script>
  </body></html>`);
save("els-337-audit.json", JSON.stringify({ version: 1, measured_at: report.measured_at, entries }, null, 2));
save("els-337-full-verification.json", JSON.stringify(report, null, 2));

const patches = report.results.filter(item => item.patch).map(({ patch }) => {
  const { evidence_hash, ...fields } = patch;
  return { ...fields, expected_hash: hashes.get(patch.id) };
});
const stagingJson = Buffer.from(JSON.stringify(patches)).toString("hex");
save("els-337-repairs-dry-run.sql", `-- 337 · הצעת שחזור זהות בלבד, לעיון ולהרצה מבודדת.
-- שחזור ממצא ישן דורש אישור פרטני. בייצור דרוש אישור מפורש לפעולה.
begin;
create temporary table els337_patch on commit drop as
select * from jsonb_to_recordset(convert_from(decode('${stagingJson}', 'hex'), 'UTF8')::jsonb)
  as p(id uuid, expected_hash text, corpus_id text, term_norm text, start_index int, direction text);
alter table els337_patch add primary key (id);

do $check$
begin
  if (select md5(string_agg(ch,'' order by idx)) from public.torah_stream) is distinct from '${report.corpus.torah}'
    or (select md5(string_agg(ch,'' order by idx)) from public.tanakh_stream) is distinct from '${report.corpus.tanakh}' then
    raise exception 'גרסת הקורפוס השתנתה';
  end if;
  perform r.id from public.els_records r join els337_patch p using(id) order by r.id for update of r;
  if exists (
    select 1 from els337_patch p left join public.els_records r using(id)
    where r.id is null
       or p.expected_hash is distinct from md5(jsonb_build_array(r.search_term,r.scope,r.direction,r.skip_distance,
          r.start_index,r.term_norm,r.corpus_id,(r.positions-array['postUrl','postTitle','shapeUrl']),r.engine_detail)::text)
       or (p.corpus_id is not null and r.corpus_id is not null)
       or (p.term_norm is not null and r.term_norm is not null)
       or (p.start_index is not null and r.start_index is not null)
       or (p.direction is not null and (p.direction not in ('fwd','back') or coalesce(r.direction,'down') <> 'down'))
       or coalesce(p.term_norm,r.term_norm) is distinct from public.fn_els_term_norm(r.search_term)
       or public.els_publish_truth_gate_v1(r.search_term,r.scope,r.skip_distance,coalesce(p.direction,r.direction),
           coalesce(p.start_index,r.start_index),coalesce(p.corpus_id,r.corpus_id),true) is distinct from 'MATCH'
  ) then
    raise exception 'אחת הרשומות השתנתה או אינה עוברת את אימות הזהות';
  end if;
end
$check$;

create temporary table els337_before on commit drop as
select r.id, to_jsonb(r) - array['corpus_id','term_norm','start_index','direction'] as unchanged
from public.els_records r join els337_patch p using(id);

with repaired as (
  update public.els_records r set corpus_id=coalesce(p.corpus_id,r.corpus_id), term_norm=coalesce(p.term_norm,r.term_norm),
    start_index=coalesce(p.start_index,r.start_index), direction=coalesce(p.direction,r.direction)
  from els337_patch p where r.id=p.id returning r.id,r.visibility
)
select visibility,count(*) as proposed_repairs from repaired group by visibility order by visibility;

do $unchanged$
begin
  if exists (
    select 1 from els337_before original join public.els_records r using(id)
    where original.unchanged is distinct from (to_jsonb(r) - array['corpus_id','term_norm','start_index','direction'])
  ) then
    raise exception 'הופעל שינוי בשדות שאינם שייכים לתיקון הזהות';
  end if;
end
$unchanged$;
rollback;
`);
