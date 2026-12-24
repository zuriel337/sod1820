// 337 · ניהול טופיק, הדגמה לקבלה. כל שינוי נראה מיד בדף ונשמר בלשונית הזאת בלבד: אין כאן כתיבה למסד ואין פרסום.
import React, { useState } from "react";
import { parseCombination2029 } from "../../lib/research/realityTreasury2029.js";
import { applyTopicDraft2029, moveTopicItem2029, topicDraftChanges2029 } from "../../lib/research/topicDraft2029.js";
import { DOCUMENTED_YEARS_2029, gematriaTime2029, phraseKey2029, yearLabel2029 } from "../../lib/research/gematriaTime2029.js";
import { topicRecordTitle2029 } from "../../lib/research/topicLive2029.js";
import { picture } from "../research/RealityHallParts2029.jsx";
import { topicLinks2029 } from "./TopicLiveParts2029.jsx";

const MORE = 12;
const MODES = [["apart", "בנפרד, לפי שנים"], ["together", "יחד עם כל הגימטריות"], ["hidden", "לא מוצגות בדף"]];

/** שנים: איך מוצגות גימטריות של שנים אחרות, ושיוך של ביטוי שלא כתובה בו שנה. שום ביטוי אינו נמחק, ומי שהוסתר נשאר בחלונית המספר ובמאגר. */
function Years({ view, choices, findings }) {
  const years = view.card.findings.years || {}, assigned = years.assigned || {}, [phrase, setPhrase] = useState(""), [year, setYear] = useState("");
  const names = [...new Set(choices.map((one) => one.phrase))], time = (one) => gematriaTime2029(one, { now: view.now, assigned });
  const set = (patch) => findings({ years: { ...years, ...patch } }), other = names.filter((one) => time(one).kind === "other").length;
  const told = [...names.filter((one) => assigned[phraseKey2029(one)] || DOCUMENTED_YEARS_2029[phraseKey2029(one)])], n = Number(year);
  const calendar = n >= 1900 && n < 2100 ? "gregorian" : n >= 5700 && n < 5900 ? "hebrew" : null;
  const add = (event) => { event.preventDefault(); if (!phrase || (year && !calendar)) return; set({ assigned: { ...assigned, [phraseKey2029(phrase)]: year ? { phrase, calendar, year: n, source: "שיוך של מנהל" } : "timeless" } }); setPhrase(""); setYear(""); };
  const drop = (one) => { const next = { ...assigned }; delete next[phraseKey2029(one)]; set({ assigned: next }); };
  return (
    <fieldset><legend>שנים</legend>
      <p className="tl29-note">השנה נקראת מהביטוי עצמו, והמעבר משנה לשנה קורה לבד. כרגע {other === 1 ? "ביטוי אחד שייך" : `${other} ביטויים שייכים`} לשנים אחרות.</p>
      <div className="tl29-chips" role="radiogroup" aria-label="גימטריות משנים אחרות">{MODES.map(([key, name]) => <label key={key}><input type="radio" name="topic-years" checked={(years.mode || "apart") === key} onChange={() => set({ mode: key })} />{name}</label>)}</div>
      {told.length > 0 && <ul className="tl29-dated">{told.map((one) => { const own = assigned[phraseKey2029(one)], at = time(one); return <li key={one}><b>{one}</b><span>{at.year ? yearLabel2029(at.year) : "בלי שנה"}, {own ? "שיוך שלך בטיוטה" : at.source}</span>{own && <button type="button" className="r29-btn is-quiet" onClick={() => drop(one)}>ביטול</button>}</li>; })}</ul>}
      <form className="tl29-link is-year" onSubmit={add}>
        <select className="r29-input" aria-label="ביטוי לשיוך" value={phrase} onChange={(event) => setPhrase(event.target.value)}><option value="">ביטוי שלא כתובה בו שנה</option>{names.map((one) => <option key={one} value={one}>{one}</option>)}</select>
        <input className="r29-input" inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value.trim())} placeholder="2025 או 5785" aria-label="שנה. שדה ריק פירושו בלי שנה" />
        <button type="submit" className="r29-btn">שיוך</button>
      </form>
    </fieldset>
  );
}
export default function TopicManage2029({ live, view, draft, proposal, save, close }) {
  const card = view.card, base = draft || proposal || {}, [adding, setAdding] = useState(false), [number, setNumber] = useState("");
  const set = (patch) => save({ ...base, ...patch });
  const findings = (patch) => set({ findings: { ...(base.findings || {}), ...patch } });
  const ids = view.chosen.map((doc) => card.image_ids.find((id) => doc.ids.includes(id))), move = (from, to) => set({ image_ids: moveTopicItem2029(ids, from, to) });
  const others = live.records.filter((doc) => !view.chosen.includes(doc)), changes = topicDraftChanges2029(applyTopicDraft2029(live.card, null), card);
  const opening = card.findings.opening, choices = live.phrases.filter((one, i, list) => list.findIndex((other) => other.phrase === one.phrase && other.method === one.method) === i);
  const addNumber = (event) => { event.preventDefault(); const { nums } = parseCombination2029(number); if (nums.length) set({ added: [...new Set([...card.added, ...nums])].slice(0, 12) }); setNumber(""); };
  return (
    <section className="tl29-manage" aria-label="ניהול הטופיק">
      <header><h3>ניהול הטופיק</h3><p>הדגמה. השינויים נשמרים רק בלשונית הזאת, ושום דבר לא מתפרסם.</p></header>

      <fieldset><legend>מהות</legend>
        <label className="r29-field"><span className="r29-field-label">כותרת</span><input className="r29-input" value={card.title} onChange={(event) => set({ title: event.target.value })} /></label>
        <label className="r29-field"><span className="r29-field-label">משפט הפתיחה</span><textarea className="r29-input" rows="2" value={card.subtitle || ""} onChange={(event) => set({ subtitle: event.target.value })} /></label>
        <label className="r29-field"><span className="r29-field-label">הביטוי הפותח</span>
          <select className="r29-input" value={opening ? `${opening.phrase}|${opening.method}` : ""} onChange={(event) => { const [phrase, method] = event.target.value.split("|"); findings({ opening: phrase ? { phrase, method, value: live.root } : null }); }}>
            <option value="">בלי ביטוי פותח</option>{choices.map((one) => <option key={`${one.phrase}|${one.method}`} value={`${one.phrase}|${one.method}`}>{one.phrase} ({one.method})</option>)}
          </select></label>
        <label className="r29-field"><span className="r29-field-label">ממצאים כתובים, שורה לכל ממצא</span><textarea className="r29-input" rows="7" value={(card.findings.bullets || []).join("\n")} onChange={(event) => findings({ bullets: event.target.value.split("\n") })} onBlur={(event) => findings({ bullets: event.target.value.split("\n").map((one) => one.trim()).filter(Boolean) })} /></label>
      </fieldset>

      <fieldset><legend>נבחרים, סדר ותמונת שער</legend>
        <p className="tl29-note">הראשון ברשימה הוא תמונת השער. הסרה מוציאה את התמונה מהנבחרים בלבד, והיא נשארת בגלריה ובתיעודים.</p>
        <ol className="tl29-order">{view.chosen.map((doc, i) => (
          <li key={doc.id}><img src={picture(doc, 160)} alt="" loading="lazy" decoding="async" /><span>{topicRecordTitle2029(doc)}</span>
            <div>{i === 0 ? <b>תמונת השער</b> : <button type="button" className="r29-btn is-quiet" onClick={() => move(i, 0)}>לשער</button>}
              <button type="button" className="r29-btn is-quiet" disabled={i === 0} aria-label={`להעלות את נבחר ${i + 1}`} onClick={() => move(i, i - 1)}>↑</button>
              <button type="button" className="r29-btn is-quiet" disabled={i === view.chosen.length - 1} aria-label={`להוריד את נבחר ${i + 1}`} onClick={() => move(i, i + 1)}>↓</button>
              <button type="button" className="r29-btn is-quiet" onClick={() => set({ image_ids: ids.filter((_, n) => n !== i) })}>הסרה</button></div></li>
        ))}</ol>
        <button type="button" className="r29-btn" aria-expanded={adding} onClick={() => setAdding(!adding)}>הוספת נבחר</button>
        {adding && <div className="tl29-add">{others.slice(0, MORE * 3).map((doc) => <button key={doc.id} type="button" className="r29-btn is-quiet" aria-label={`הוספה לנבחרים: ${topicRecordTitle2029(doc)}`} onClick={() => set({ image_ids: [...ids, doc.id] })}><img src={picture(doc, 200)} alt="" loading="lazy" decoding="async" /></button>)}</div>}
      </fieldset>

      <Years view={view} choices={choices} findings={findings} />

      <fieldset><legend>מספרים וקשרים</legend>
        <div className="tl29-chips" role="group" aria-label="מספרי הטופיק">{(live.card.numbers || []).map((n) => <label key={n}><input type="checkbox" checked={card.numbers.includes(n)} disabled={n === live.root} onChange={(event) => set({ numbers: event.target.checked ? [...card.numbers, n] : card.numbers.filter((one) => one !== n) })} /><bdi>{n}</bdi></label>)}</div>
        <p className="tl29-note">הקשרים מגיעים מעץ האחד. כאן בוחרים מה יוצג.</p>
        <div className="tl29-chips" role="group" aria-label="קשרים שמוצגים">{topicLinks2029(live).map((one) => <label key={one.key}><input type="checkbox" checked={!card.hidden.includes(one.key)} onChange={(event) => set({ hidden: event.target.checked ? card.hidden.filter((key) => key !== one.key) : [...card.hidden, one.key] })} />{one.slug ? one.name : <bdi>{one.value}</bdi>}</label>)}
          {card.added.map((n) => <label key={`a${n}`}><input type="checkbox" checked onChange={() => set({ added: card.added.filter((one) => one !== n) })} /><bdi>{n}</bdi></label>)}</div>
        <form className="tl29-link" onSubmit={addNumber}><input className="r29-input" inputMode="numeric" value={number} onChange={(event) => setNumber(event.target.value)} placeholder="מספר לקישור" aria-label="מספר לקישור" /><button type="submit" className="r29-btn">קישור</button></form>
      </fieldset>

      <div className="tl29-changes">
        <h4>מה ישתנה בכרטיס</h4>
        {changes.length ? <ul>{changes.map((one) => <li key={one}>{one}</li>)}</ul> : <p className="tl29-note">אין שינוי מול הכרטיס של היום.</p>}
        <h4>נכנס לבד, בלי עריכה</h4>
        <p className="tl29-note">תיעודים, גימטריות, ממצאי מחקר, פוסטים, צפנים ורמזי קהילה שאושרו לפרסום ונושאים את <bdi>{live.root}</bdi>, וגם השמות של החוקרים וקשרי העץ.</p>
        <p className="tl29-more">
          {draft && <button type="button" className="r29-btn" onClick={() => save(null)}>{proposal ? "חזרה להצעה" : "ביטול הטיוטה"}</button>}
          <button type="button" className="r29-btn is-gold" onClick={close}>סגירה וצפייה בדף</button>
        </p>
      </div>
    </section>
  );
}
