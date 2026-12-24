// Royal Community tour v2 — the connected metrics, drawn once (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
// Every figure here takes the `metrics` view from communityMetricsAdapter2029.js. With null the visitor sees nothing and the manager sees "לא זמין עדיין".
// useMetrics is the ONE seam: today it answers null, or the structure-only sample when the manager asks for it; when package 20A is applied its body becomes
//   const { readFindings, findingsModel } = await import("../../lib/research/researchMetrics2029.js"); metricsView(findingsModel(await readFindings()))
// and nothing else in the community changes.
import React, { useEffect, useState } from "react";
import { metricsView, heldBy, stageRows, isSample } from "../../lib/community/communityMetricsAdapter2029.js";
import { nf } from "./RoyalTourParts2029.jsx";

export function useMetrics({ manager, wantsSample }) {
  const [view, setView] = useState(null);
  useEffect(() => {
    let off = false;
    if (!(manager && wantsSample)) { setView(null); return undefined; }
    import("../../lib/community/communityMetricsSample2029.js").then(m => { if (!off) setView(metricsView(m.SAMPLE_FINDINGS_MODEL, { mode: "sample" })); });
    return () => { off = true; };
  }, [manager, wantsSample]);
  return view;
}

export const SampleNote = ({ view }) => (isSample(view)
  ? <p className="rt-sample" role="note"><b>הדגמת מבנה</b> המספרים כאן הם מספרי הדגמה עגולים, לא נתוני המערכת. הם נועדו לראות איך המדדים ייראו כשחבילה 20א תופעל.</p> : null);

/** The visitor's coins: only when the answer exists. */
export function FindingsCoins({ view }) {
  if (!view) return null;
  return <section className="rt-section" aria-labelledby="rt-fc">
    <h2 id="rt-fc">ממצאי הקהילה</h2>
    <SampleNote view={view} />
    <ul className="rt-coins">
      <li data-hue="gold"><b>{nf(view.findings)}</b><span>ממצאים</span></li>
      <li data-hue="azure"><b>{nf(view.stages.find(s => s.id === "research").count)}</b><span>אושרו מחקרית</span></li>
      <li data-hue="teal"><b>{nf(view.stages.find(s => s.id === "promo").count)}</b><span>פורסמו</span></li>
      <li data-hue="violet"><b>{nf(view.added.month)}</b><span>נוספו החודש</span></li>
    </ul>
    {!isSample(view) && <p className="rt-fine">מתעדכן עד עשר דקות אחרי שהממצא אושר להצגה.</p>}
  </section>;
}

/** The manager's five stages: each counted alone; awaiting and no-decision are named, never subtracted on screen; sources are never summed. */
export function StageList({ view }) {
  const rows = stageRows(view);
  return <>
    <ul className="rt-stagecount">{rows.map(s => <li key={s.id}><b>{s.label}</b><span>{s.count === null ? "לא זמין עדיין" : nf(s.count)}</span></li>)}</ul>
    {view && <ul className="rt-stagecount">
      <li><b>ממתינים להחלטה מחקרית</b><span>{nf(view.awaiting)}</span></li>
      <li><b>בלי החלטה מחקרית רשומה</b><span>{nf(view.noReview)}</span></li>
      {view.sources.map(s => <li key={s.key}><b>{s.label}</b><span>{nf(s.count)}</span></li>)}
    </ul>}
    {view && <p className="rt-fine">אושרו מחקרית, ממתינים ובלי החלטה הם יחד הסך. מקורות אינם נסכמים: ממצא שנשמר בשני מקורות נספר בשניהם.</p>}
  </>;
}

/** One researcher's own counts from the same answer; nothing when the answer does not carry the person. */
export function HeldCounts({ view, slug }) {
  const h = heldBy(view, slug);
  if (!h) return null;
  return <ul className="rt-held" aria-label="ממצאי החוקר">
    <li data-hue="gold"><b>{nf(h.findings)}</b><span>ממצאים</span></li>
    <li data-hue="azure"><b>{nf(h.approved)}</b><span>אושרו מחקרית</span></li>
    <li data-hue="teal"><b>{nf(h.published)}</b><span>פורסמו</span></li>
  </ul>;
}

export const AddedLine = ({ view }) => (view ? <p className="rt-added">נוספו החודש {nf(view.added.month)} ממצאים{isSample(view) ? " (הדגמה)" : ""}</p> : null);
