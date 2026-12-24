import React, { useMemo } from "react";
import { letterSignatures, number } from "./torahRoom2029.js";
import { carriers } from "./museumModel2029.js";

const TAU = Math.PI * 2, reach = z => Math.sign(z) * Math.min(1, Math.sqrt(Math.abs(z)) / 4.7);
const outline = (row, base, span) => row.map((cell, i) => { const a = i / 28 * TAU - TAU / 4, r = base + reach(cell.z) * span; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("") + "Z";

export default function RoyalSeals2029({ room, parasha, subject, go }) {
  const seals = useMemo(() => { const rows = letterSignatures(room); return room.parashot.map((_, p) => rows.slice(p * 28, p * 28 + 28)); }, [room]);
  const row = seals[parasha], ranked = [...row].sort((a, b) => b.z - a.z), best = row.find(cell => cell.form === subject) || ranked[0], words = useMemo(() => carriers(room, parasha, best.form), [room, parasha, best.form]);
  const strong = Math.abs(best.z) > 4.2;
  return <div className="arb29-seals">
    <p className="arb29-lead">לכל פרשה יש טביעת אותיות. הקו העגול הוא הצפוי לפי התורה כולה, וכל בליטה או שקע הם אות שבאה בפרשה יותר או פחות.</p>
    <div className="arb29-seal-now">
      <svg viewBox="-170 -170 340 340" role="img" aria-label={`חותם פרשת ${room.parashot[parasha].name}`}><circle r="82" className="base" /><path d={outline(row, 82, 62)} />{row.map((cell, i) => { const a = i / 28 * TAU - TAU / 4; return <g key={cell.form} className="spoke" data-on={cell.form === best.form || undefined} onClick={() => go({ subject: cell.form })}><circle cx={Math.cos(a) * 156} cy={Math.sin(a) * 156} r="14" /><text x={Math.cos(a) * 156} y={Math.sin(a) * 156}>{cell.form}</text></g>; })}</svg>
      <div aria-live="polite"><h3 className="arb29-display">{room.parashot[parasha].name}</h3>
        <p>{best.form} באה כאן {number(best.count)} פעמים, ולפי התורה כולה היו צפויות {number(Math.round(best.expected))}. {strong ? "הסטייה גדולה בהרבה ממה שמקרה היה נותן." : "ההבדל קטן, ויכול להיות גם מקרי."}</p>
        {best.z > 0 && <p>מה שמרים אותה: {words.map(([word, n]) => `${word} (${n})`).join(", ")}.</p>}
        <p className="arb29-note">זו תכונה של לשון הפרשה ולא רמז: שמות ומילות מפתח שחוזרים מרימים את אותיותיהם. נבדקו {number(1512)} תאים, ולכן רק סטייה מעל 4.2 סטיות תקן נחשבת כאן גדולה.</p>
        <div className="arb29-quick" role="group" aria-label="האותיות הבולטות">{[...ranked.slice(0, 4), ...ranked.slice(-2)].map(cell => <button type="button" className="r29-btn" key={cell.form} aria-pressed={cell.form === best.form} onClick={() => go({ subject: cell.form })}>{cell.form} {cell.z > 0 ? "יותר" : "פחות"}</button>)}</div></div>
    </div>
    <ul className="arb29-seal-wall">{seals.map((cells, p) => <li key={room.parashot[p].name}><button type="button" aria-pressed={p === parasha} data-book={room.parashot[p].book + 1} onClick={() => { const lead = [...cells].sort((a, b) => b.z - a.z)[0].form; go({ at: room.starts[room.parashot[p].from], subject: lead }); }}><svg viewBox="-44 -44 88 88" aria-hidden="true"><path d={outline(cells, 22, 20)} /></svg><span>{room.parashot[p].name}</span></button></li>)}</ul>
  </div>;
}
