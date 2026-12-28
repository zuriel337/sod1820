// 337 · כל תיקון מוצע מול המקור, זה לצד זה, לפני החלטה. שום צד אינו נבחר מראש, והמילים שסביב השינוי מובאות מהמקור אות באות.
import React from "react";
import { insightPairs2029 } from "../../lib/research/insight2029.js";

const Side = ({ on, name, pick, pairs, which }) => <button data-action-id="insight.compare" type="button" role="radio" aria-checked={on} onClick={pick}>
  <b><i aria-hidden="true" />{name}</b>{pairs.map((pair, i) => <span key={i}>{pair.before}<mark>{pair[which]}</mark>{pair.after}</span>)}</button>;
export default function InsightCompare2029({ original, edits, draft, keep }) {
  // בחירה מחדש מבטלת אישור קודם: מאשרים רק את הנוסח שרואים
  const choose = (id, take) => { const others = (list) => (list || []).filter((one) => one !== id); keep({ approved: null, publishedAt: null, accepted: take ? [...others(draft.accepted), id] : others(draft.accepted), kept: take ? others(draft.kept) : [...others(draft.kept), id] }); };
  return <section className="in29-part in29-compare" aria-labelledby="in29-edits"><h4 id="in29-edits">{edits.length === 1 ? "תיקון אחד מוצע" : `${edits.length === 3 ? "שלושה" : edits.length} תיקונים מוצעים`}</h4>
    <p className="in29-quiet">בוחרים צד בכל אחד. מה שלא נבחר נשאר כמו במקור.</p>
    {edits.map((edit) => { const pairs = insightPairs2029(original, edit), at = `in29-edit-${edit.id}`; return <div key={edit.id} className="in29-pair" role="radiogroup" aria-labelledby={at}>
      <h5 id={at}>{edit.kind}</h5>
      <div className="in29-sides"><Side name="המקור" which="was" pairs={pairs} on={(draft.kept || []).includes(edit.id)} pick={() => choose(edit.id, false)} /><Side name="המוצע" which="now" pairs={pairs} on={draft.accepted.includes(edit.id)} pick={() => choose(edit.id, true)} /></div>
      <p className="in29-quiet">{edit.why}</p></div>; })}</section>;
}
