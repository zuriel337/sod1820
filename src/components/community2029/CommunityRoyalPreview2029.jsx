// Royal Community — three design alternatives (river · square · network), PREVIEW ONLY (337, design period, ZURIEL 21.12.2026).
// View only: every item, credit, permission and thread comes from the hub model (communityHub2029.js) through communityRoyal2029.js. This file defines no
// data rule, no store, no like/reply mechanism and no colour: it composes the existing royal roles (royal2029.css) with open space, type, light and motion.
// Nothing is sent or written. The like / reply / source controls are inert markers of what the real surface keeps; the real owners stay unchanged.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { applySeo } from "../../lib/seo.js";
import { HUB_FILTERS, HUB_KINDS, MAIL_BASIS_LABELS } from "../../lib/community/communityHub2029.js";
import {
  ROYAL_ALTERNATIVES, ROYAL_DEFAULT_ALTERNATIVE, isRoyalAlternative, COMMUNITY_ENTRIES, PRESERVED_CAPABILITIES, KIND_HUE,
  itemsFromSnapshot, riverView, squareView, networkView, royalSelect, mentionedValues, timeLabel, dayLabel, dayKey,
} from "../../lib/community/communityRoyal2029.js";
import { COMMUNITY_CONNECTION_SLOTS } from "../../lib/community/communityConnections2029.js";
import { gatewayItems, gatewayFilter } from "../../lib/community/communityGateway2029.js";
import snapshot from "../../lib/community/communityRoyalSnapshot2029.json";
import gatewaySnapshot from "../../lib/community/communityGatewaySnapshot2029.json";
import { GatewayHeader, GatewayStrip, GatewayViewer, NO_FILTERS } from "./CommunityGatewayLayer2029.jsx";
import CommunityFindings2029, { NumberLink } from "./CommunityFindings2029.jsx";
import CommunityRoyalFigures2029 from "./CommunityRoyalFigures2029.jsx";
import "../experience2029/royal2029.css";
import "./communityRoyal2029.css";

const CAPABILITY_LABEL = Object.freeze({
  chat: "צ׳אט", sources: "מקורות", mail: "מיילים", groups: "קבוצות", media: "מדיה", threads: "שרשורים", likes: "לייקים",
  replies: "תגובות", credit: "קרדיט", permissions: "הרשאות", "exact-return": "חזרה מדויקת",
});
const ALT_ICON = Object.freeze({ river: "discovery", square: "community", network: "graph" });
const VIEWERS = Object.freeze([["guest", "אורח", {}], ["member", "חבר", { member: true }], ["admin", "מנהל", { admin: true, member: true }]]);
const initialOf = name => [...String(name || "").replace(/[^\p{L}]/gu, "")][0] || "·";
const plainTitle = item => (/^\s*(re|fw|fwd)\s*:/i.test(item.title) ? "" : item.title);

// One voice. The same anatomy in every alternative: who (credit + medallion), from where (source, basis), when, what, what it mentions, what it keeps.
function Voice({ item, lead = false, reply = false, pearl = false }) {
  const numbers = item.numbers ?? mentionedValues(item.text).map(Number);
  const title = plainTitle(item);
  return <article className={"cr-voice" + (lead ? " is-lead" : "") + (reply ? " is-reply" : "")} data-r29-kind={KIND_HUE[item.kind]} data-kind={item.kind} data-visibility={item.visibility} data-example={item.example || undefined}>
    <span className={"r29-medal cr-medal" + (pearl ? " is-pearl" : "")} aria-hidden="true">{initialOf(item.credit)}</span>
    <div className="cr-voice-body">
      <header className="cr-voice-head">
        <b className="cr-credit">{item.credit}</b>
        <span className="r29-badge cr-kind">{HUB_KINDS[item.kind]}</span>
        {item.visibility !== "public" && <span className="r29-badge is-pinned">{item.visibility === "admin" ? "מנהל בלבד" : "חברים"}</span>}
        {item.example && <span className="r29-badge">דוגמה</span>}
        <time dateTime={item.arrivalAt || undefined}>{timeLabel(item.arrivalAt)}</time>
      </header>
      {title && <h3 className="cr-title">{title}</h3>}
      <p className="cr-text">{item.text}</p>
      {numbers.length > 0 && <p className="cr-values" aria-label="מספרים שהכותב ציין (לא חושבו כאן) · לחיצה פותחת את חלונית המספר">{numbers.map(v => <NumberLink key={v} value={v} />)}</p>}
      {item.proofBasis && <p className="cr-basis" data-mail-basis>{MAIL_BASIS_LABELS[item.proofBasis]}{item.forwardedBy ? " · הועבר על ידי " + item.forwardedBy : ""}</p>}
      <GatewayStrip item={item} />
      <p className="cr-acts" data-capabilities={PRESERVED_CAPABILITIES.join(" ")}>
        <span aria-disabled="true">אהבתי</span><span aria-disabled="true">תגובה</span><span aria-disabled="true">שמירה</span><span aria-disabled="true">שיתוף</span><span aria-disabled="true">לשרשור</span><span aria-disabled="true">למקור: {item.source}</span>
      </p>
    </div>
  </article>;
}

function RiverView({ items }) {
  const days = useMemo(() => riverView(items), [items]);
  if (!days.length) return <p className="cr-empty">אין חומר בסינון הזה.</p>;
  let n = 0;
  return <ol className="cr-river" aria-label="נהר הגילויים">
    {days.map(day => <li key={day.key} className="cr-day">
      <h2 className="cr-day-name"><span>{day.label}</span><small>{day.key.split("-").reverse().join(".")}</small></h2>
      <ol className="cr-day-flow">
        {day.entries.map(entry => <li key={entry.items[0].id} className="cr-current" data-kind={entry.kind} data-r29-kind={entry.hue} style={{ "--i": Math.min(n++, 14) }}>
          {entry.items.slice().sort((a, b) => (Date.parse(a.arrivalAt) || 0) - (Date.parse(b.arrivalAt) || 0)).map((it, idx) => <Voice key={it.id} item={it} pearl={idx === 0} reply={idx > 0} lead={entry.kind === "item"} />)}
        </li>)}
      </ol>
    </li>)}
  </ol>;
}

function SquareView({ items }) {
  const seats = useMemo(() => squareView(items), [items]);
  const [speaker, setSpeaker] = useState(null);
  const chosen = seats.find(s => s.name === speaker) || null;
  const voices = chosen ? chosen.items : items.slice().sort((a, b) => (Date.parse(b.arrivalAt) || 0) - (Date.parse(a.arrivalAt) || 0));
  const mid = (seats.length - 1) / 2;
  return <div className="cr-square">
    <ul className="cr-plaza" aria-label="החוקרים בכיכר">
      <li><button type="button" className="cr-seat cr-seat-all" aria-pressed={!chosen} onClick={() => setSpeaker(null)}>
        <span className="r29-medal cr-seat-medal" aria-hidden="true"><Icon name="community" size={26} /></span><span className="cr-seat-name">כולם</span><span className="cr-seat-count">{items.length}</span>
      </button></li>
      {seats.map((s, i) => <li key={s.name} style={{ "--arc": `${((i - mid) ** 2 * 3.2).toFixed(1)}px` }}>
        <button type="button" className="cr-seat" aria-pressed={chosen?.name === s.name} onClick={() => setSpeaker(s.name)} data-example={s.example || undefined}>
          <span className="r29-medal cr-seat-medal" aria-hidden="true">{s.initial}</span><span className="cr-seat-name">{s.name}</span><span className="cr-seat-count">{s.count}</span>
        </button>
      </li>)}
    </ul>
    <section className="cr-stage" aria-live="polite" aria-label={chosen ? "דברי " + chosen.name : "הקולות האחרונים בכיכר"}>
      {chosen ? <h2 className="cr-stage-title">{chosen.name}<small>{chosen.count} פריטים</small></h2> : <h2 className="cr-stage-title">הקולות האחרונים<small>{items.length} פריטים</small></h2>}
      {voices.length ? voices.map((it, i) => <Voice key={it.id} item={it} lead={i === 0} />) : <p className="cr-empty">אין חומר בסינון הזה.</p>}
    </section>
  </div>;
}

function NetworkView({ items }) {
  const graph = useMemo(() => networkView(items), [items]);
  const [picked, setPicked] = useState(null);
  const live = picked && graph.nodes.some(n => n.id === picked) ? picked : null;
  const near = live ? graph.connected(live) : null;
  const shown = live ? graph.itemsFor(live) : items;
  const byId = useMemo(() => new Map(graph.nodes.map(n => [n.id, n])), [graph]);
  return <div className="cr-network">
    <div className="cr-mapwrap">
      <ul className="cr-nodelist" aria-label="חוקרים וערכים">
        {graph.nodes.map(n => <li key={n.id}><button type="button" className={"r29-chip cr-nodechip"} data-r29-kind={n.type === "writer" ? "channel" : "post"} aria-pressed={live === n.id} onClick={() => setPicked(live === n.id ? null : n.id)}>
          {n.type === "value" ? <b>{n.label}</b> : n.label}<small>{n.weight}</small>
        </button></li>)}
      </ul>
      <svg className="cr-map" viewBox={`0 0 ${graph.size} ${graph.size}`} role="img" aria-label="מפת הקשרים בין חוקרים לערכים שנזכרו">
        <circle className="cr-orbit" cx="50" cy="50" r="41" /><circle className="cr-orbit is-inner" cx="50" cy="50" r="20" />
        {graph.edges.map((e, i) => { const a = byId.get(e.from), b = byId.get(e.to); if (!a || !b) return null;
          return <line key={i} className={"cr-edge" + (near && !(near.has(e.from) && near.has(e.to)) ? " is-dim" : "") + (near && near.has(e.from) && near.has(e.to) ? " is-lit" : "")} data-type={e.type} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />; })}
        {graph.nodes.map(n => <g key={n.id} className={"cr-node" + (live === n.id ? " is-picked" : "") + (near && !near.has(n.id) ? " is-dim" : "")} data-type={n.type} data-example={n.example || undefined} transform={`translate(${n.x} ${n.y})`} onClick={() => setPicked(live === n.id ? null : n.id)}>
          <circle r={n.type === "value" ? 3.6 + Math.min(n.weight, 4) * .5 : 3 + Math.min(n.weight, 5) * .45} />
          <text y={n.type === "value" ? 1.2 : 7.4} textAnchor="middle">{n.label}</text>
        </g>)}
      </svg>
    </div>
    <section className="cr-detail" aria-live="polite">
      <h2 className="cr-stage-title">{live ? byId.get(live).label : "כל הקשרים"}<small>{shown.length} פריטים · הערכים הם טקסט של הכותבים, לא חושבו כאן</small></h2>
      {shown.map((it, i) => <Voice key={it.id} item={it} lead={i === 0} />)}
    </section>
  </div>;
}

export default function CommunityRoyalPreview2029() {
  const [params, setParams] = useSearchParams();
  const alt = isRoyalAlternative(params.get("alt")) ? params.get("alt") : ROYAL_DEFAULT_ALTERNATIVE;
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [viewerId, setViewerId] = useState("member");
  useEffect(() => { applySeo({ title: "קהילת הרמז המלכותית — תצוגת עיצוב", description: "שלוש חלופות עיצוב, תצוגה פרטית בלבד.", path: "/community?view=royal", noindex: true }); }, []);
  const [filters, setFilters] = useState(NO_FILTERS);
  // Every item with its five stage records; what the chosen viewer may see is decided afterwards by the hub rule (royalSelect), never here.
  const all = useMemo(() => gatewayItems(snapshot, gatewaySnapshot, { viewer: { admin: true, member: true } }), []);
  const viewer = VIEWERS.find(v => v[0] === viewerId)[2];
  const visible = useMemo(() => royalSelect(all, { filter, query, viewer }), [all, filter, query, viewerId]);
  const items = useMemo(() => gatewayFilter(visible, filters), [visible, filters]);
  const seen = useMemo(() => royalSelect(all, { viewer }), [all, viewerId]);
  const current = ROYAL_ALTERNATIVES.find(a => a.id === alt);
  const choose = id => { const next = new URLSearchParams(params); next.set("alt", id); setParams(next, { replace: true, preventScrollReset: true }); };
  return <GatewayViewer.Provider value={viewer}><section className={"r29 cr"} dir="rtl" data-community-mode="royal-preview" data-alt={alt}>
    <header className="cr-crown">
      <p className="r29-rule cr-eyebrow"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1 className="cr-name">{current.label}</h1>
      <p className="cr-lead">{current.lead}</p>
      <p className="cr-note" role="note">תצוגת עיצוב פרטית · קטעים אמיתיים מהמיילים הציבוריים (קריאה בלבד, מקוצרים) לצד פריטי דוגמה מסומנים · אין כתיבה, שליחה או חיבור חי</p>
    </header>
    <div className="cr-tabs" role="group" aria-label="חלופות העיצוב">
      {ROYAL_ALTERNATIVES.map(a => <button key={a.id} type="button" className="r29-chip cr-tab" data-r29-kind={a.id === "river" ? "channel" : a.id === "square" ? "group" : "post"} aria-pressed={a.id === alt} onClick={() => choose(a.id)}>
        <span className="r29-medal" aria-hidden="true"><Icon name={ALT_ICON[a.id]} size={18} /></span>{a.label}
      </button>)}
    </div>
    <nav className="cr-entries" aria-label="אזורי הקהילה">
      {COMMUNITY_ENTRIES.map(e => <Link key={e.id} to={e.href} data-entry={e.id}><Icon name={e.icon} size={18} />{e.label}</Link>)}
    </nav>
    <div className="cr-tools">
      <div className="cr-filters" role="group" aria-label="סינון">
        {HUB_FILTERS.map(([k, label]) => <button key={k} type="button" className="r29-btn is-quiet" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}
      </div>
      <input className="r29-input cr-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="חיפוש בחומר" aria-label="חיפוש בחומר" />
      <label className="cr-viewer">הרשאת תצוגה
        <select className="r29-input" value={viewerId} onChange={e => setViewerId(e.target.value)}>{VIEWERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
      </label>
    </div>
    <GatewayHeader all={seen} filters={filters} onFilters={setFilters} />
    <CommunityFindings2029 items={seen} variant="full" limit={3} />
    <main className="cr-main" key={alt + filter + viewerId}>
      {alt === "river" && <RiverView items={items} />}
      {alt === "square" && <SquareView items={items} />}
      {alt === "network" && <NetworkView items={items} />}
    </main>
    <CommunityRoyalFigures2029 />
    <aside className="cr-compact-demo" aria-label="כך זה נראה בבית ובחלונית עכשיו (תצוגה מקדימה)">
      <p className="cr-compact-note">הגרסה הקומפקטית לבית ולחלונית עכשיו — אותו רכיב, אותם נתונים, בלי תור קליטה ובלי נתוני מנהל. החיבור לבית הוא של המנהל הראשי בתיאום עם סשן העולם.</p>
      <CommunityFindings2029 items={seen} variant="compact" limit={3} heading={false} />
    </aside>
    <footer className="cr-foot">
      <p className="r29-rule" aria-hidden="true"><span>◆</span></p>
      <p className="cr-keeps"><b>נשמר בכל חלופה:</b> {PRESERVED_CAPABILITIES.map(c => CAPABILITY_LABEL[c]).join(" · ")}. ארבע הכניסות נשארות כפי שהן.</p>
      <ul className="cr-ports" aria-label="חיבורים עתידיים (שמורים, לא מחוברים)">
        {Object.entries(COMMUNITY_CONNECTION_SLOTS).map(([id, s]) => <li key={id} data-slot={id}><b>{s.label}</b><span className="r29-badge">שמור לחיבור</span></li>)}
      </ul>
    </footer>
  </section></GatewayViewer.Provider>;
}
