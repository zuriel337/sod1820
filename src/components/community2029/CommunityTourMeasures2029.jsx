// Chapter 6 of the acceptance tour — the measures. PREVIEW ONLY.
// Every finding is counted once per stage, by that stage's own evidence: intake, calculation check, research approval, tree integration, promotion.
// The counts on this page are PREVIEW-DERIVED (they count what the page holds); the real counters stay with their owners and are named, not replaced.
// Trends and totals come from the canonical readers (research_pulse_2029, discovery_center_stats_v1), frozen on 24.12.2026.
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ledgerView, statsView } from "../../lib/community/communityTour2029.js";
import CommunityRoyalFigures2029 from "./CommunityRoyalFigures2029.jsx";
import { NumberLink } from "./CommunityFindings2029.jsx";
import { nf } from "./CommunityTourParts2029.jsx";

const OWNER = Object.freeze({
  intake: "הקורא של כל מקור: מיילים, ערוצים, קבוצות, מרכז הגילויים",
  calc: "המנוע הרשום (fn_ragil) · gematria_auto_registry_law v3",
  research: "החלטה רשומה של בעל האתר · word_approval_required_law v1",
  tree: "קישור למיקום מדויק · reality_graph_law v8",
  promo: "אישור נפרד לכל יעד · reality_stream_law v1",
});
const HUE = Object.freeze({ intake: "group", calc: "post", research: "series", tree: "channel", promo: "update" });

// 6A — the scales: five separate measures, none of them a subset of the next.
function ScalesView({ items, viewer }) {
  const led = useMemo(() => ledgerView(items, viewer), [items, viewer]);
  const s = useMemo(() => statsView(), []);
  return <div className="ct-scales">
    <ol className="ct-scale-rows" aria-label="חמשת המדדים">
      {led.rows.map(r => <li key={r.id} data-r29-kind={HUE[r.id]} data-empty={r.done === 0 || undefined}>
        <div className="ct-scale-head"><b>{r.label}</b><span className="ct-scale-n">{nf(r.done)}</span></div>
        <div className="ct-meter" role="img" aria-label={`${r.label}: ${nf(r.done)} מתוך ${nf(led.total)}`}><i style={{ inlineSize: `${led.total ? (r.done / led.total) * 100 : 0}%` }} /></div>
        <p className="ct-scale-asks">{r.asks}{r.pending ? ` · בהמתנה: ${nf(r.pending)}` : ""}{r.done === 0 ? " · אין עדיין רשומה" : ""}</p>
        <p className="ct-scale-owner">המונה האמיתי: {OWNER[r.id]}</p>
      </li>)}
    </ol>
    <p className="ct-rule" role="note">ממצא נספר בכל מדד לפי הראיה של אותו מדד בלבד. אימות חישוב אינו אישור מחקרי, ואישור מחקרי אינו מקום בעץ.
      {led.queueCount > 0 ? ` בתצוגת מנהל נספרים גם ${led.queueCount} פריטי התור המוגן.` : ""}</p>
    <section className="ct-totals" aria-label="סיכומים מהקורא הציבורי">
      <h3>הסיכומים הקנוניים, קפואים ב־24.12.2026</h3>
      <dl>
        <div><dt>גימטריות ציבוריות</dt><dd>{nf(s.discovery.gematriaPublic)}</dd></div>
        <div><dt>צפנים ציבוריים</dt><dd>{nf(s.discovery.ciphersPublic)}</dd></div>
        <div><dt>חוקרים עם חומר ציבורי</dt><dd>{nf(s.discovery.writersWithPublicMaterial)}</dd></div>
        <div><dt>תגובות בקהילה</dt><dd>{nf(s.discovery.replies)}</dd></div>
      </dl>
      <p className="ct-caution"><b>לא מוצג כ״אומת״:</b> {nf(s.discovery.researchPublic)} פריטי מחקר ציבוריים. המספר מערבב ממצאים שאושרו עם ממצאים שממתינים, ולכן מדד ״ממצאים שאומתו״ ממתין לחבילה 20.</p>
    </section>
  </div>;
}

function Delta({ n }) { return <span className="ct-delta" data-dir={n > 0 ? "up" : n < 0 ? "down" : "flat"}>{n > 0 ? "▲" : n < 0 ? "▼" : "•"} {Math.abs(n)}%</span>; }

// 6B — the pulse: what moved in the last thirty days, which numbers people opened, and the three figures of the statistics library.
function PulseView() {
  const s = useMemo(() => statsView(), []);
  const maxN = Math.max(...s.pulse.numbers.map(n => n.events));
  return <div className="ct-pulse">
    <section className="ct-trends" aria-label="מגמות 30 יום">
      <h3>שלושים הימים האחרונים מול שלושים שלפניהם</h3>
      <ul>{s.trends.map(t => { const m = Math.max(t.recent, t.earlier); return <li key={t.name}>
        <div className="ct-trend-head"><b>{t.name}</b><Delta n={t.change} /></div>
        <div className="ct-duo" role="img" aria-label={`${t.name}: ${nf(t.recent)} לעומת ${nf(t.earlier)} קודם`}><i className="is-now" style={{ inlineSize: `${(t.recent / m) * 100}%` }}><span>{nf(t.recent)}</span></i><i className="is-before" style={{ inlineSize: `${(t.earlier / m) * 100}%` }}><span>{nf(t.earlier)}</span></i></div>
      </li>; })}</ul>
      <p className="ct-added"><b>נוסף בחודש:</b> {nf(s.added.communityMessages)} הודעות קהילה · {nf(s.added.posts)} פוסטים · {nf(s.added.codes)} צפנים</p>
    </section>
    <section className="ct-hot" aria-label="המספרים שהקהילה פתחה">
      <h3>המספרים הפעילים ביותר</h3>
      <ol>{s.pulse.numbers.map(n => <li key={n.n}><NumberLink value={n.n} /><div className="ct-meter"><i style={{ inlineSize: `${(n.events / maxN) * 100}%` }} /></div><span>{nf(n.events)}</span></li>)}</ol>
      <ul className="ct-hotposts">{s.pulse.content.map(c => <li key={c.href}><Link to={c.href}>{c.title}</Link><span>{nf(c.events)}</span></li>)}</ul>
    </section>
    <p className="ct-fine">{s.pulse.note}</p>
    <CommunityRoyalFigures2029 />
  </div>;
}

export default function ChapterMeasures({ items, alt, viewer }) {
  return alt === "scales" ? <ScalesView items={items} viewer={viewer} /> : <PulseView />;
}
