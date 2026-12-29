// The first thing on /stats (ZURIEL 337, 29.12.2026): what changes in the palace, and a press opens what people look for there. The facts are of the one hook, behind the one seat;
// the list of a room is read only when that room is opened, and is shared with the list at the end of the page.
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { pulseLevels2029 } from "../../lib/researchPulse2029.js";
import { openActivityModel, readOpenActivity } from "../../lib/researchOpenActivity2029.js";
import { TREND_ROOMS, explainTrend, roomWords, threadPlace, trendLanes } from "../../lib/trendBoard337.js";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import "./trendBoard337.css";

const SHOWN = 12, TITLES = 6, WIDE = "(min-width:900px)";
const wide = () => window.matchMedia(WIDE).matches, watchWide = f => { const m = window.matchMedia(WIDE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
const DIR = Object.freeze({ up: ["▲", "עולה"], down: ["▼", "יורד"], flat: ["", "יציב"] });
const he = n => Number(n).toLocaleString("he-IL");

function Say({ board, room, admin }) {
  const x = explainTrend(board, room, admin);
  return <section className="tb-say" aria-label="ההסבר של רזיאל"><h4>רזיאל מסביר</h4><p>{x.say}</p><small>{x.note}</small></section>;
}

function Items({ title, list, titles = false, children }) {
  const most = titles ? TITLES : SHOWN;
  const [all, setAll] = useState(false);
  if (!list?.length) return null;
  return <><h4>{title}</h4><ul className={`tb-items${titles ? " is-titles" : ""}`}>{(all ? list : list.slice(0, most)).map(children)}</ul>
    {list.length > most ? <button type="button" className="tb-more" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "להציג פחות" : `עוד ${he(list.length - most)}`}</button> : null}</>;
}
const Turn = ({ turn }) => (turn ? <small>{turn > 0 ? "▲ מתחזק" : "▼ נחלש"}</small> : null);

/** What people opened in a room, from the settled days of the last week. A room that is not measured by item says so. */
function Opened({ room, opened, onRetry, admin, Meter }) {
  if (!room.family) return room.searched ? null : <p className="tb-quiet">{room.id === "els" ? "המילים שחיפשו בצופן אינן מוצגות." : room.id === "community" ? "נמדדת הכניסה לקהילה. מה שנכתב בה מופיע בקהילה עצמה." : "נמדדת הכניסה לחדר. עוד לא נמדד מה נפתח בתוכו."}</p>;
  if (opened.loading) return <CanonicalProgress compact title="טוען את מה שנפתח" phase="קורא את הימים שהושלמו" />;
  if (opened.failed) return <p className="tb-quiet" role="status">הרשימה לא נקראה הפעם. <button type="button" className="tb-more" onClick={onRetry}>לנסות שוב</button></p>;
  const lists = [room.family, room.second].map(key => opened.model?.families.find(f => f.key === key)).filter(Boolean);
  if (!lists.length) return <p className="tb-quiet">{opened.model ? "השבוע לא נפתח כאן פריט שנמדד לבדו." : "עוד אין די פעילות בשביל רשימה בלי לחשוף יחידים."}</p>;
  return lists.map(f => { const levels = pulseLevels2029(f.popular, x => x.opens), seen = f.key === "number" ? [...f.seen].sort((a, b) => a.text - b.text) : f.seen;
    return <Items key={f.key} title={f.key === "topic" ? "נושאים שנפתחו השבוע" : "נפתחו השבוע"} titles={f.key === "post"} list={[...f.popular, ...seen]}>{x => <li key={x.href}><Link to={x.href}>{x.text}</Link>{x.tier === "popular" || admin ? <Meter level={levels.get(x)} count={x.opens} unit="פתיחות" admin={admin} /> : null}</li>}</Items>; });
}

function Depth({ board, room, trends, opened, onRetry, admin, Meter }) {
  const href = room.gated && !admin ? null : room.href;
  return <div className="tb-depth" id="tb-depth" data-room={room.id}>
    <h3>{room.name}</h3>
    {room.searched ? <Items title="מה מחפשים בשבועיים האחרונים" list={trends?.numbers}>{x => <li key={x.n}><Link to={"/number/" + x.n}>{he(x.n)}</Link><Turn turn={x.turn} /></li>}</Items> : null}
    {room.searched ? <Items title="ביטויים שכבר פורסמו באתר" list={trends?.phrases}>{x => <li key={x.phrase}><Link to={numberExpressionFocusHref(x.value, { expression: x.phrase })}>{x.phrase}</Link><Turn turn={x.turn} /></li>}</Items> : null}
    {room.searched && !trends ? <p className="tb-quiet">רשימת החיפושים לא נקראה הפעם.</p> : null}
    <Opened room={room} opened={opened} onRetry={onRetry} admin={admin} Meter={Meter} />
    <Say board={board} room={room} admin={admin} />
    {href ? <Link className="tb-go" to={href}>{`למעבר אל ${room.name}`}</Link> : null}
  </div>;
}

export default function TrendBoard337({ readers, admin = false, Meter, onState = null }) {
  const { facts } = useGaugeFacts("movement", { readers }), { board, week } = facts?.board || {}, trends = facts?.trends;
  const [open, setOpen] = useState(null), [opened, setOpened] = useState({ loading: true }), isWide = useSyncExternalStore(watchWide, wide);
  useEffect(() => { if (facts) onState?.(board ? "ready" : "none"); }, [facts, board, onState]);
  if (!board) return null;
  const load = () => { setOpened({ loading: true }); readOpenActivity("week").then(a => setOpened(a ? { model: openActivityModel(a) } : { failed: true }), () => setOpened({ failed: true })); };
  const pick = id => { setOpen(now => (now === id ? null : id)); if (open !== id && TREND_ROOMS.find(r => r.id === id).family && !opened.model) load(); };
  const fromLane = id => { if (open !== id) pick(id); requestAnimationFrame(() => document.getElementById("tb-" + id)?.focus()); };
  const room = board.rooms.find(r => r.id === open), depth = room ? <Depth key={room.id} board={board} room={room} trends={trends} opened={opened} onRetry={load} admin={admin} Meter={Meter} /> : null;
  return <section className="tb" aria-labelledby="tb-title" data-checked={String(board.checked)}>
    <h2 id="tb-title">מה משתנה בארמון</h2>
    <div className="tb-lanes">{trendLanes(board, trends, week).map(l => <section key={l.id} className={`tb-lane is-${l.id}`} aria-labelledby={"tb-l-" + l.id}><h3 id={"tb-l-" + l.id}>{l.title}</h3>
      {l.items.length ? <ul>{l.items.slice(0, 3).map(x => <li key={x.key}>{x.room ? <button type="button" onClick={() => fromLane(x.room)}>{x.text}</button> : x.href ? <Link to={x.href}>{x.text}</Link> : <span>{x.text}</span>}</li>)}</ul> : <p>{l.none}</p>}</section>)}</div>
    <p className="tb-how">לחיצה על חדר פותחת את מה שמחפשים בו. הקו באמצע הוא השבוע הממוצע.{board.checked ? "" : " כיווני החדרים יוצגו אחרי בדיקה שהם אינם תלויים במבקר אחד."}</p>
    <div className="tb-body">
      <ul className="tb-rooms">{board.rooms.map(r => { const t = r.trend, at = threadPlace(t), on = open === r.id;
        return <li key={r.id}>
          <button type="button" id={"tb-" + r.id} className={`tb-room${t ? ` is-${t.dir}` : ""}`} aria-expanded={on} aria-controls={on ? "tb-depth" : undefined} onClick={() => pick(r.id)}>
            <b>{r.name}</b><i className="tb-thread" aria-hidden="true" style={at === null ? undefined : { "--at": at, "--from": Math.min(at, .5), "--len": Math.abs(at - .5) }}>{at === null ? null : <><s /><u /></>}</i>
            <span className="tb-dir">{t ? <><em aria-hidden="true">{DIR[t.dir][0]}</em> {DIR[t.dir][1]}</> : board.checked ? "אין כיוון" : ""}</span>
            <small>{roomWords(r, admin)}{r.odd ? <strong> חריג</strong> : null}</small>
          </button>
          {on && !isWide ? depth : null}
        </li>; })}</ul>
      {isWide ? <div className="tb-side" aria-live="polite">{depth || <Say board={board} admin={admin} />}</div> : null}
    </div>
  </section>;
}
