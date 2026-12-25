// Chapter 3 (from the community to the tree) and chapter 4 (the Home front) of the acceptance tour. PREVIEW ONLY.
// The four states never merge: each has its own evidence, and only the lit stages are lit. The one state with no real instance today (a new finding that
// already sits in the tree) is a labelled design example whose link points at a real page. Home and "now" read the SAME projection (latestFindings).
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { journeyStates, HOME_PROJECTION, familyOf } from "../../lib/community/communityTour2029.js";
import { latestFindings } from "../../lib/community/communityGateway2029.js";
import CommunityFindings2029 from "./CommunityFindings2029.jsx";
import { Coins, ExactLink, FamilyMark, Ladder, Medal, dateText } from "./CommunityTourParts2029.jsx";

const GLYPH = Object.freeze({ new: "spark", verified: "check", tree: "layers", promoted: "kingdom" });

function StateCard({ s }) {
  const it = s.item;
  return <article className="ct-state" data-state={s.id} data-real={s.real || undefined} data-example={s.example || undefined}>
    <header>
      <span className="ct-glyph" aria-hidden="true"><Icon name={GLYPH[s.id]} size={22} /></span>
      <h3>{s.label}</h3>
      <span className={"r29-badge" + (s.real ? " is-pinned" : "")}>{s.real ? "ראיה אמיתית" : "דוגמה לעיצוב"}</span>
    </header>
    <p className="ct-says">{s.says}</p>
    {it && <div className="ct-state-item" data-r29-kind={familyOf(it.family).hue}>
      <p className="ct-state-by"><Medal name={it.credit} hue={familyOf(it.family).hue} size={30} /> <b>{it.credit}</b> <FamilyMark family={it.family} short /></p>
      <p className="ct-state-title">{it.title}</p>
      <Coins numbers={it.numbers} />
    </div>}
    <Ladder lit={s.lit} />
    <p className="ct-evidence"><b>הראיה:</b> {s.evidence}</p>
    {s.path && <nav className="ct-path" aria-label="המיקום המדויק בעץ"><ol>{s.path.map((p, i) => <li key={p} aria-current={i === s.path.length - 1 ? "location" : undefined}>{p}</li>)}</ol></nav>}
    {s.href && <ExactLink href={s.href}>למיקום המדויק בעץ</ExactLink>}
    {s.queue?.note && <p className="ct-queue" role="note">{s.queue.note}</p>}
  </article>;
}

// 3A — the ladder of light: four cards, five rungs each, lit only where the evidence is.
function LadderView({ states }) {
  return <div className="ct-states">{states.map(s => <StateCard key={s.id} s={s} />)}</div>;
}

// 3B — the tree itself: a seed at the roots, a verified one on the trunk, the integrated one on a branch (with its pin), the highlighted one in the crown.
const SPOTS = Object.freeze({ new: [50, 88], verified: [50, 64], tree: [79, 38], promoted: [50, 12] });
function GroveView({ states }) {
  const [id, setId] = useState("tree");
  const s = states.find(x => x.id === id) || states[0];
  return <div className="ct-grove">
    <div className="ct-tree" role="group" aria-label="העץ וארבעת המצבים עליו">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
        <defs><linearGradient id="ct-bark" x1="0" y1="1" x2="0" y2="0"><stop offset="0" className="ct-s0" /><stop offset="1" className="ct-s1" /></linearGradient></defs>
        <circle className="ct-aura" cx="50" cy="40" r="46" />
        <path className="ct-limb" d="M50 98 C50 84 49 74 50 62 C51 50 50 36 50 20" />
        <path className="ct-limb" d="M50 62 C60 56 70 50 79 38" />
        <path className="ct-limb" d="M50 74 C42 68 33 62 25 52" />
        <path className="ct-limb is-fine" d="M79 38 C84 34 87 30 90 24 M79 38 C74 32 70 29 66 25 M25 52 C20 48 16 44 14 38 M50 20 C44 15 40 12 36 8 M50 20 C57 15 61 12 65 8" />
        <path className="ct-root" d="M50 98 C44 99 38 99 32 97 M50 98 C56 99 62 99 68 97" />
      </svg>
      {states.map(x => <button key={x.id} type="button" className="ct-knot" data-state={x.id} aria-pressed={x.id === id} style={{ insetInlineStart: `${100 - SPOTS[x.id][0]}%`, insetBlockStart: `${SPOTS[x.id][1]}%` }} onClick={() => setId(x.id)}>
        <span className="ct-glyph" aria-hidden="true"><Icon name={GLYPH[x.id]} size={20} /></span><span>{x.label}</span>
      </button>)}
    </div>
    <StateCard s={s} key={s.id} />
  </div>;
}

export function ChapterTree({ items, alt, viewer }) {
  const states = useMemo(() => journeyStates(items, viewer), [items, viewer]);
  return <>
    {alt === "ladder" && <LadderView states={states} />}
    {alt === "grove" && <GroveView states={states} />}
    <p className="ct-fine">חמשת השלבים: קליטה · אימות חישוב · אישור מחקרי · שילוב בעץ · פרסום או הבלטה. אימות חישוב אינו אישור מחקרי, ואישור אינו מקום בעץ. מצב אינו נקבע אלא מראיה, והקישור למיקום קיים רק לממצא ששולב.</p>
  </>;
}

// ── Chapter 4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function NowCard({ rows, items }) {
  const [lead, ...rest] = rows;
  if (!lead) return null;
  const f = familyOf(items.find(i => i.id === lead.id)?.family);
  return <section className="ct-now" aria-label="עכשיו · ממצאי הקהילה">
    <p className="ct-now-kicker">עכשיו בקהילה</p>
    <div className="ct-now-lead" data-r29-kind={f.hue}>
      <Medal name={lead.researcher} hue={f.hue} size={44} glow />
      <div><b>{lead.title}</b><small>{lead.researcher} · נקלט {dateText(lead.intakeAt)}</small></div>
    </div>
    <Coins numbers={lead.numbers} />
    {rest.length > 0 && <ul className="ct-now-more">{rest.map(r => <li key={r.id}><b>{r.title}</b><small>{r.researcher}</small></li>)}</ul>}
    <Link className="ct-exact" to="/community/chat?group=stream">לכל ממצאי הקהילה</Link>
  </section>;
}

export function ChapterHome({ items, alt }) {
  const rows = useMemo(() => latestFindings(items, { limit: 3 }), [items]);
  return <>
    <div className="ct-phone" role="group" aria-label="דוגמה למסך: כך זה נראה בבית">
      <div className="ct-phone-bar" aria-hidden="true"><span /><b>סוד 1820</b><span /></div>
      <div className="ct-phone-gate" aria-hidden="true"><i /><i /><i /></div>
      {alt === "strip" && <CommunityFindings2029 items={items} variant="compact" limit={3} />}
      {alt === "now" && <NowCard rows={rows} items={items} />}
      <div className="ct-phone-rest" aria-hidden="true"><i /><i /></div>
    </div>
    <dl className="ct-proj"><div><dt>הקרנה אחת</dt><dd><code>{HOME_PROJECTION.owner}</code></dd></div><div><dt>מה נשלח</dt><dd>{HOME_PROJECTION.sends}</dd></div><div><dt>עותקי תוכן</dt><dd>{HOME_PROJECTION.copies}</dd></div></dl>
    <p className="ct-fine">החיבור לבית ולחלונית עכשיו הוא של מנהל השחרורים בתיאום עם סשן העולם. כאן רק מודגם הרכיב: אותם נתונים, בלי תור קליטה ובלי נתוני מנהל.</p>
  </>;
}
