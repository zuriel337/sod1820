// OWNER PREVIEW ONLY · what is left of the older design, one by one, before and after (ZURIEL 337, 23.12.2026). The words are remnants.json, the audit of 23.12.
// "After" is a demonstration painted over the real page. Nothing was changed in the product, and a design that was approved differently is not on the list.
import React, { useState } from "react";
import FINDINGS from "../../../docs/reviews/royal-foundation-library-337-20261223/remnants.json";
import { REMNANT_MEDIA } from "virtual:library-private";
import Picture from "./LibraryPicture.jsx";

const KIND = { DIRECTION_BUG: "כיוון הפוך", REPLACE_DESIGN: "עיצוב ישן", DEFAULT_STYLE: "מראה של הדפדפן", FOCUS_OR_PRESS_STATE: "לחיצה ומיקוד", FONT: "גופן", CAPABILITY_ONLY_NO_SCREEN: "יכולת בלי מסך" };
const RANK = { high: 0, medium: 1, low: 2 }, WEIGHT = { high: "בולט", medium: "בינוני", low: "קטן" };
const THEME = { dark: "לילה", light: "יום", parchment: "קלף" };
const LIST = [...FINDINGS].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
const KEY = "sod2029:remnant-choice", PICKS = ["לתקן כך", "להשאיר כמו שהוא", "לדבר על זה"];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export default function RoyalRemnants2029({ onStory }) {
  const [kind, setKind] = useState(null), [id, setId] = useState(null), [at, setAt] = useState(null), [mine, setMine] = useState(load), [said, setSaid] = useState("");
  const list = kind ? LIST.filter(item => item.verdict === kind) : LIST, item = list.find(entry => entry.id === id) || list[0];
  const views = REMNANT_MEDIA[item.id] || [], small = window.innerWidth < 700, view = views[at] || views.find(entry => (entry.w < 600) === small) || views[0], total = Object.keys(mine).length;
  const show = entry => { setId(entry.id); setAt(null); };
  const choose = value => setMine(old => { const next = { ...old }; if (next[item.id] === value) delete next[item.id]; else next[item.id] = value; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is optional */ } return next; });
  const copy = async () => { try { await navigator.clipboard.writeText(LIST.filter(entry => mine[entry.id]).map(entry => `${entry.title}: ${mine[entry.id]}`).join("\n")); setSaid("הועתק. אפשר להדביק לי בשיחה."); } catch { setSaid("ההעתקה לא הצליחה בדפדפן הזה."); } };
  const step = list.indexOf(item);
  return <div className="rfl-census rfl-remnants">
    <div className="rfl-tabs" role="group" aria-label="סוג"><button type="button" aria-pressed={!kind} onClick={() => setKind(null)}>הכול <bdi>{LIST.length}</bdi></button>{Object.entries(KIND).map(([key, label]) =>
      <button key={key} type="button" aria-pressed={kind === key} onClick={() => { setKind(kind === key ? null : key); setId(null); setAt(null); }}>{label} <bdi>{LIST.filter(entry => entry.verdict === key).length}</bdi></button>)}</div>
    <ul className="rfl-names">{list.map(entry => <li key={entry.id}><button type="button" data-weight={entry.severity} data-picked={Boolean(mine[entry.id])} aria-pressed={item.id === entry.id} onClick={() => show(entry)}>{entry.title}</button></li>)}</ul>
    <article className="rfl-item" key={item.id} data-remnant={item.id}>
      <header><h3>{item.title}</h3><p className="rfl-measure">{[KIND[item.verdict], WEIGHT[item.severity]].join(" · ")}</p></header>
      <p className="rfl-advice"><b>ההמלצה:</b> {item.action}.{item.story ? <> <button type="button" className="r29-btn is-quiet" onClick={onStory}>לחלון הסטורי</button></> : null}</p>
      {item.owner ? <p className="rfl-aside"><b>להחלטתך.</b> {item.note}</p> : null}
      {views.length > 1 ? <div className="rfl-tabs" role="group" aria-label="תצוגה">{views.map((entry, i) => <button key={i} type="button" aria-pressed={entry === view} onClick={() => setAt(i)}>{entry.w > 600 ? "מחשב" : "טלפון"}, {THEME[entry.t]}{views.filter(other => other.w === entry.w && other.t === entry.t).length > 1 ? ` ${i + 1}` : ""}</button>)}</div> : null}
      {view ? <div className="rfl-versus">{[["before", "היום"], ["after", "אחרי"]].map(([side, label]) => <figure key={side} className={`rfl-side${side === "after" ? " is-new" : ""}`}><figcaption><b>{label}</b></figcaption>
        {view[side] ? <Picture key={view[side]} name={view[side]} alt={`${item.title}, ${label}`} /> : <p className="rfl-empty">אין הדגמה. ההמלצה היא לא לטפל כרגע.</p>}</figure>)}</div> : <p className="rfl-empty">אין צילום. הממצא נקרא בקוד ואינו נראה למבקר.</p>}
      <div className="rfl-kept"><div><h4>מה נשמר</h4><p>{item.does}</p></div><div><h4>איפה</h4><p>{item.where.map((place, i) => <React.Fragment key={place}>{i ? " · " : ""}<bdi>{place}</bdi></React.Fragment>)}</p></div>
        {item.note && !item.owner ? <div><h4>הערה</h4><p>{item.note}</p></div> : null}</div>
      <div className="rfl-pick" role="group" aria-label={`הבחירה שלך: ${item.title}`}><span>הבחירה שלך:</span>{PICKS.map(value => <button key={value} type="button" className="r29-btn is-quiet" aria-pressed={mine[item.id] === value} onClick={() => choose(value)}>{value}</button>)}
        {list[step + 1] ? <button type="button" className="r29-btn" onClick={() => show(list[step + 1])}>לממצא הבא</button> : null}</div>
    </article>
    {total ? <p className="rfl-line is-start" role="status"><span>{total === 1 ? "בחרת ממצא אחד" : `בחרת ${total} ממצאים`}</span><button type="button" className="r29-btn is-gold" onClick={copy}>להעתיק את הבחירות</button><span>{said}</span></p> : null}
  </div>;
}
