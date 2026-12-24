// Royal Community — the acceptance tour (ZURIEL 24.12.2026): ONE link, six chapters, every alternative, real public findings. PREVIEW ONLY (owner-review build).
// View only: no write, no send, no live connection. Every finding is a real public row frozen on 24.12.2026; the one design example is labelled; the
// protected intake queue shows only to the "manager" view and only as counts. The choice (a star per chapter) lives in the address, so it can be shared.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { applySeo } from "../../lib/seo.js";
import { ROYAL_ALTERNATIVES, PRESERVED_CAPABILITIES } from "../../lib/community/communityRoyal2029.js";
import { TOUR_CHAPTERS, TOUR_DEFAULT_ALTS, isTourAlt, tourItems, tourProvenance } from "../../lib/community/communityTour2029.js";
import { GatewayViewer } from "./CommunityGatewayLayer2029.jsx";
import ChapterRiver from "./CommunityTourRiver2029.jsx";
import { ChapterSquare, ChapterResearcher } from "./CommunityTourPeople2029.jsx";
import { ChapterTree, ChapterHome } from "./CommunityTourTree2029.jsx";
import ChapterMeasures from "./CommunityTourMeasures2029.jsx";
import "../experience2029/royal2029.css";
import "./communityGateway2029.css";
import "./communityTour2029.css";

const VIEWERS = Object.freeze([["guest", "אורח", {}], ["member", "חבר", { member: true }], ["admin", "מנהל", { admin: true, member: true }]]);
const CAPABILITY = Object.freeze({ chat: "צ׳אט", sources: "מקורות", mail: "מיילים", groups: "קבוצות", media: "מדיה", threads: "שרשורים", likes: "לייקים", replies: "תגובות", credit: "קרדיט", permissions: "הרשאות", "exact-return": "חזרה מדויקת" });
const KEPT_ICON = Object.freeze({ river: "discovery", square: "community", network: "graph" });
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function parsePicks(raw) {
  const out = {};
  for (const part of String(raw || "").split(",")) { const [c, a] = part.split(":"); if (isTourAlt(c, a)) out[c] = a; }
  return out;
}
const packPicks = picks => Object.entries(picks).map(([c, a]) => `${c}:${a}`).join(",");

function Chapter({ chapter, alt, onAlt, picked, onPick, items, viewer }) {
  const body = {
    river: <ChapterRiver items={items} alt={alt} />,
    square: <ChapterSquare items={items} alt={alt} viewer={viewer} />,
    tree: <ChapterTree items={items} alt={alt} viewer={viewer} />,
    home: <ChapterHome items={items} alt={alt} />,
    researcher: <ChapterResearcher items={items} alt={alt} viewer={viewer} />,
    measures: <ChapterMeasures items={items} alt={alt} viewer={viewer} />,
  }[chapter.id];
  const current = chapter.alts.find(a => a.id === alt) || chapter.alts[0];
  return <section id={"ct-" + chapter.id} className="ct-chapter" data-chapter={chapter.id} aria-labelledby={"ct-h-" + chapter.id}>
    <header className="ct-chapter-head">
      <span className="r29-medal ct-chapter-icon" aria-hidden="true"><Icon name={chapter.icon} size={22} /></span>
      <h2 id={"ct-h-" + chapter.id}>{chapter.label}</h2>
      <p className="ct-lead">{chapter.lead}</p>
    </header>
    <div className="ct-alts" role="group" aria-label={`חלופות: ${chapter.label}`}>
      {chapter.alts.map(a => <button key={a.id} type="button" className="ct-alt" aria-pressed={a.id === current.id} onClick={() => onAlt(chapter.id, a.id)}>
        <b>{a.label}</b><small>{a.ask}</small>{picked === a.id && <span className="ct-alt-star" aria-label="נבחרה">★</span>}
      </button>)}
    </div>
    <div className="ct-body" key={current.id}>{body}</div>
    <p className="ct-pick-row"><button type="button" className="ct-pick" aria-pressed={picked === current.id} onClick={() => onPick(chapter.id, current.id)}>
      <span aria-hidden="true">★</span> {picked === current.id ? `בחרתי ב״${current.label}״` : `אני בוחר ב״${current.label}״`}</button></p>
  </section>;
}

function Kept() {
  return <section id="ct-kept" className="ct-chapter ct-kept" data-chapter="kept" aria-labelledby="ct-h-kept">
    <header className="ct-chapter-head">
      <span className="r29-medal ct-chapter-icon" aria-hidden="true"><Icon name="layers" size={22} /></span>
      <h2 id="ct-h-kept">החלופות שנשמרו</h2>
      <p className="ct-lead">שלוש החלופות מהסבב הקודם נשארות בדיוק כפי שהיו, עם כל הרשאות התצוגה והחיפוש. הן נפתחות בעמוד נפרד.</p>
    </header>
    <ul className="ct-keep-list">{ROYAL_ALTERNATIVES.map(a => <li key={a.id}>
      <Link to={`/community?view=royal&alt=${a.id}`}><span className="r29-medal" aria-hidden="true"><Icon name={KEPT_ICON[a.id]} size={20} /></span><b>{a.label}</b><small>{a.lead}</small></Link>
    </li>)}</ul>
    <p className="ct-fine"><b>נשמר בכל חלופה:</b> {PRESERVED_CAPABILITIES.map(c => CAPABILITY[c]).join(" · ")}. ארבע הכניסות לקהילה נשארות כפי שהן.</p>
  </section>;
}

export default function CommunityTour2029() {
  const [params, setParams] = useSearchParams();
  const items = useMemo(() => tourItems(), []);
  const viewerId = VIEWERS.some(v => v[0] === params.get("v")) ? params.get("v") : "member";
  const viewer = VIEWERS.find(v => v[0] === viewerId)[2];
  const picks = useMemo(() => parsePicks(params.get("pick")), [params]);
  const altOf = id => (isTourAlt(id, params.get(id)) ? params.get(id) : TOUR_DEFAULT_ALTS[id]);
  const [here, setHere] = useState(TOUR_CHAPTERS[0].id);
  const [copied, setCopied] = useState(false);
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז המלכותית", description: "סיור קבלה פרטי: חלופות עיצוב לקהילה.", path: "/community?view=tour", noindex: true }); }, []);

  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const onAlt = (chapter, alt) => patch(n => n.set(chapter, alt));
  const onPick = (chapter, alt) => patch(n => { const p = { ...picks }; if (p[chapter] === alt) delete p[chapter]; else p[chapter] = alt; const s = packPicks(p); if (s) n.set("pick", s); else n.delete("pick"); });
  const onViewer = id => patch(n => n.set("v", id));

  // The rail follows the chapter in view.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(es => { const hit = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (hit) setHere(hit.target.dataset.chapter); }, { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.2, 0.6] });
    document.querySelectorAll(".ct-chapter").forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  const go = id => { const el = document.getElementById("ct-" + id); if (el) el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); };

  const chosen = TOUR_CHAPTERS.filter(c => picks[c.id]).map(c => ({ chapter: c, alt: c.alts.find(a => a.id === picks[c.id]) }));
  const summary = () => `בחירות סיור הקבלה של קהילת הרמז:\n${chosen.map(x => `${x.chapter.label}: ${x.alt.label}`).join("\n")}${typeof window !== "undefined" ? "\n" + window.location.href : ""}`;
  const copy = async () => { try { await navigator.clipboard.writeText(summary()); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { setCopied(false); } };

  return <GatewayViewer.Provider value={viewer}>
    <section className="r29 ct" dir="rtl" lang="he" data-community-mode="tour-preview">
      <header className="ct-crown">
        <span className="ct-gleam" aria-hidden="true" />
        <p className="ct-seal"><span aria-hidden="true">◆</span> סיור קבלה · תצוגה פרטית <span aria-hidden="true">◆</span></p>
        <h1>קהילת הרמז המלכותית</h1>
        <p className="ct-crown-lead">שש חוויות, ולכל אחת כמה חלופות. כל הממצאים אמיתיים וציבוריים, כפי שנקראו ב־24.12.2026. בוחרים חלופה, ומסמנים ★ על מה שאוהבים.</p>
        <div className="ct-crown-tools">
          <label className="ct-viewer">הרשאת תצוגה
            <select className="r29-input" value={viewerId} onChange={e => onViewer(e.target.value)}>{VIEWERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </label>
          <span className="ct-count"><b>{items.length}</b> ממצאים ציבוריים · 6 מקורות</span>
        </div>
      </header>

      <nav className="ct-rail" aria-label="פרקי הסיור">
        {TOUR_CHAPTERS.map(c => <button key={c.id} type="button" className="r29-chip" aria-current={here === c.id ? "true" : undefined} onClick={() => go(c.id)}>
          <Icon name={c.icon} size={16} /><span>{c.short}</span>{picks[c.id] && <i className="ct-dot" aria-label="נבחר" />}</button>)}
        <button type="button" className="r29-chip" aria-current={here === "kept" ? "true" : undefined} onClick={() => go("kept")}><Icon name="layers" size={16} /><span>שמורות</span></button>
      </nav>

      <main className="ct-main">
        {TOUR_CHAPTERS.map(c => <Chapter key={c.id} chapter={c} alt={altOf(c.id)} onAlt={onAlt} picked={picks[c.id]} onPick={onPick} items={items} viewer={viewer} />)}
        <Kept />
        <section id="ct-picks" className="ct-chapter ct-picks" data-chapter="picks" aria-labelledby="ct-h-picks">
          <header className="ct-chapter-head">
            <span className="r29-medal ct-chapter-icon" aria-hidden="true"><span>★</span></span>
            <h2 id="ct-h-picks">הבחירות שלי</h2>
            <p className="ct-lead">{chosen.length ? "הבחירות נשמרות בכתובת הדף, ואפשר לשלוח אותה כמו שהיא." : "עדיין לא סומנה חלופה. לכל פרק יש כפתור ★ מתחת לתצוגה."}</p>
          </header>
          {chosen.length > 0 && <ol className="ct-picklist">{chosen.map(x => <li key={x.chapter.id}><b>{x.chapter.label}</b><span>{x.alt.label}</span><button type="button" onClick={() => go(x.chapter.id)}>פתיחה</button></li>)}</ol>}
          {chosen.length > 0 && <p><button type="button" className="ct-copy" onClick={copy}>{copied ? "הועתק" : "העתקת הבחירות"}</button></p>}
        </section>
      </main>

      <footer className="ct-foot">
        <p className="r29-rule" aria-hidden="true"><span>◆</span></p>
        <p>{tourProvenance.mode}</p>
        <p>{tourProvenance.shortened}</p>
        <p>{tourProvenance.dates}</p>
      </footer>

      {chosen.length > 0 && <button type="button" className="ct-pill" onClick={() => go("picks")}><span aria-hidden="true">★</span> {chosen.length} נבחרו</button>}
    </section>
  </GatewayViewer.Provider>;
}
