// Royal Community tour v2 — the shared pieces (337, 24.12.2026). PREVIEW ONLY: props in, markup out; no fetch, no store, no write.
// ONE anatomy for a finding in every alternative, and it is the visitor's: the numbers (plain links the number window opens), the title, the words,
// the picture if there is one, who said it, where it came from and when. Verification shows as one quiet seal; a place in the tree as one royal mark
// with an exact link. Stages, readers and queues belong to the manager view alone (AdminStrip) and never reach the visitor.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { NumberLink2029 } from "../research/ResearchNumbers2029.jsx";
import { Ago } from "./RoyalT3Ago2029.jsx";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { numberHref, GATEWAY_STAGES } from "../../lib/community/communityGateway2029.js";
import { timeLabel } from "../../lib/community/communityRoyal2029.js";
import { sourceOf, relationsOf, kindOf, KINDS } from "../../lib/community/communityRoyalTour2029.js";

const SHORT = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric" });
export const whenFull = iso => (Number.isFinite(Date.parse(iso)) ? `${SHORT.format(new Date(iso))} · ${timeLabel(iso)}` : "");
export const when = iso => (Number.isFinite(Date.parse(iso)) ? SHORT.format(new Date(iso)) : "");
export const initialOf = name => [...String(name || "").replace(/[^\p{L}]/gu, "")][0] || "·";
export const nf = n => Number(n).toLocaleString("he-IL");
const trimBody = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n) > n * 0.6 ? s.lastIndexOf(" ", n) : n).replace(/[\s,.;:־-]+$/, "") + "…");

// A number is a plain link whose whole text is the number: the site's one number window opens it.
export function Num({ n, size = "m" }) {
  // The canonical number control (337): a real link to the number page; an ordinary click opens the one number window in place.
  return numberHref(n) ? <NumberLink2029 value={n} className="rt-num" data-size={size}><b>{n}</b></NumberLink2029> : <span className="rt-num" data-size={size}><b>{n}</b></span>;
}
export const Voice = ({ id }) => { const s = sourceOf(id), k = kindOf(id); return <span className="rt-voice" data-hue={s.hue} data-kind={k}><i aria-hidden="true" />{s.label}{k === "site" && <small className="rt-kind">{KINDS.site.label}</small>}</span>; };
export function Credit({ entry }) {
  if (!entry.credit) return null;
  const inner = <><span className="rt-initial" aria-hidden="true">{initialOf(entry.credit)}</span><span>{entry.credit}</span></>;
  return entry.slug ? <Link className="rt-credit" to={"/community/researcher/" + entry.slug}>{inner}</Link> : <span className="rt-credit">{inner}</span>;
}
export const Verified = () => <span className="rt-verified"><Icon name="check" size={13} />החישוב אומת</span>;
// The royal mark of a finding that stands in the tree: a small sprig in a gold ring, and the exact place as a link.
export function TreeMark({ tree }) {
  if (!tree) return null;
  const last = tree.place.split(" › ").pop();
  return <a className="rt-tree" href={tree.href} title={tree.place}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" /><path d="M12 19V9M12 13c-3 0-4.5-1.8-4.5-4M12 11c2.6 0 4-1.5 4-3.6M12 16c-2.2 0-3.3-1.2-3.4-2.8" /></svg>
    <span>בעץ · {last}</span>{tree.example && <em>דוגמת עיצוב</em>}
  </a>;
}

// What only the manager sees: the five stages, each lit by its own evidence, and the row's own reference.
export function AdminStrip({ entry }) {
  const g = entry.gate;
  return <aside className="rt-admin" aria-label="תצוגת מנהל">
    <b>מנהל</b>
    <ol>{GATEWAY_STAGES.map(s => <li key={s.id} data-state={g.stages[s.id].state} title={s.asks}><i aria-hidden="true" />{s.label}</li>)}</ol>
    <small>{g.sourceRef}</small>
  </aside>;
}

function Art({ entry }) {
  const play = Boolean(entry.video);
  const img = <img src={entry.image} alt="" loading="lazy" decoding="async" />;
  return <figure className="rt-art" data-play={play || undefined}>{play && entry.link ? <a href={entry.link} aria-label={"לצפייה: " + entry.title}>{img}<span className="rt-play" aria-hidden="true"><Icon name="video" size={26} /></span></a> : img}</figure>;
}

// The finding at the centre. `lead` is the large form; `open` shows the whole text, its neighbours and where to talk about it.
export function Scene({ entry, entries, viewer = {}, lead = false, startOpen = false, as: Tag = "article" }) {
  const [open, setOpen] = useState(startOpen);
  const long = entry.body.length > 280;
  const text = open || !long ? entry.body : trimBody(entry.body, 280);
  const near = open ? relationsOf(entry, entries) : [];
  return <Tag className="rt-scene" data-kind={entry.kind} data-lead={lead || undefined} data-art={entry.image ? "yes" : undefined} data-hue={sourceOf(entry.source).hue}>
    {entry.image && <Art entry={entry} />}
    <div className="rt-scene-main">
      <p className="rt-top"><Voice id={entry.source} /><Ago iso={entry.at} occurred={entry.occurredAt} /></p>
      {entry.numbers.length > 0 && <p className="rt-numbers" aria-label="מספרים בממצא">{entry.numbers.map(n => <Num key={n} n={n} size={lead ? "xl" : "l"} />)}</p>}
      <h3 className="rt-title">{entry.title}</h3>
      {text && <p className="rt-body">{text}</p>}
      <p className="rt-foot">
        <Credit entry={entry} />
        {entry.sealed && <Verified />}
        {entry.replies != null && <span className="rt-replies">{entry.replies} תגובות</span>}
        {entry.link && !entry.video && <a className="rt-go" href={entry.link}>לפתיחה</a>}
        {long && <button type="button" className="rt-more" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? "פחות" : "קראו עוד"}</button>}
      </p>
      {entry.tree && <p className="rt-treeline"><TreeMark tree={entry.tree} /></p>}
      {open && <div className="rt-margin">
        {near.length > 0 && <div><h4>באותו מספר</h4><ul>{near.map(({ entry: e, shared }) => <li key={e.id}><Num n={shared[0]} size="s" /><span>{e.title}</span><Voice id={e.source} /></li>)}</ul></div>}
        {viewer.admin && entry.occurredAt && <p className="rt-fine">תאריך המקור: {when(entry.occurredAt)}</p>}
        {entry.link && entry.link.startsWith("/community/chat") && <p><a className="rt-go" href={entry.link}>לדיון בקהילה</a></p>}
      </div>}
    </div>
    {viewer.admin && <AdminStrip entry={entry} />}
  </Tag>;
}

// A single line: voice, title, time. Used by the Home miniature and the researcher's road.
export function Line({ entry }) {
  return <p className="rt-line" data-hue={sourceOf(entry.source).hue}><i aria-hidden="true" /><span>{entry.title}</span>{entry.kind === "site" && <small className="rt-kind">{KINDS.site.label}</small>}<Ago iso={entry.at} occurred={entry.occurredAt} /></p>;
}
