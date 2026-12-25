// A result does not end on its card: it opens in its method, joins a journey, or goes toward the world. The three ways are the same for every result.
// The journey lives in this page only. A method is a station like a verse or a number, and it is run again before it is trusted.
import { CANONICAL_SAYS } from "../../../lib/research/textMethods2029/canonical.js";
import React, { createContext, useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PersonalSaveButton2029 from "../../userCenter/PersonalSaveButton2029.jsx";
import { to } from "./address.js";
import { hallLink, resultThing } from "./kept.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { METHODS } from "../../../lib/research/textMethods2029/study.js";
import { candidateFinding } from "../../../lib/research/textMethods2029/handoff.js";
import { methodStation, stationMethod } from "../../../lib/research/textMethods2029/station.js";
import { FINDINGS, LEVELS } from "../../../lib/research/textMethods2029/findings.js";
const parse = go => { const { m, ...q } = Object.fromEntries(new URLSearchParams(go || "")); return { method: METHODS.find(x => x.id === m), q }; };

export const JourneyDesk = createContext(null);
export function Actions(item) {
  const { open, journey, setJourney } = useContext(JourneyDesk), { title, say, go, place, number, word, level } = item, [out, setOut] = useState(false), [busy, setBusy] = useState(false), { method, q } = parse(go), key = `${title}|${go || ""}`, inside = journey.some(s => s.key === key);
  const join = async () => { if (inside) return setJourney(l => l.filter(s => s.key !== key)); setBusy(true); let station = null; try { station = await methodStation({ method, q, open }); } catch { /* the text did not open: the station joins without a number */ } setBusy(false); setJourney(l => (l.some(s => s.key === key) ? l : [...l, { key, title, say, go, place, station: station || stationMethod(method, q) }])); };
  // A result in a list has one button of keeping, as a finding of the book has; opened in its method it stands under the whole row.
  const thing = useMemo(() => { const address = Object.fromEntries(new URLSearchParams(go || "")); return resultThing({ title, say, address: go ? address : { finding: title }, link: hallLink(go ? address : { v: "findings" }), level, place }); }, [title, say, go, level, place]);
  return <><div className="pa-acts">{go && <Link to={to("methods", go)}>פתחו בשיטה</Link>}{method && <button type="button" aria-pressed={inside} disabled={busy} onClick={join}>{busy ? "מחשב" : inside ? "במסע" : "הוסיפו למסע"}</button>}<button type="button" aria-expanded={out} onClick={() => setOut(!out)}>לעולם</button><PersonalSaveButton2029 royal entity={thing} /></div>
    {out && <Out {...{ title, say, go, place, number, word, level, method }} />}</>;
}
function Out({ title, say, go, place, number, word, level, method }) {
  const f = useMemo(() => candidateFinding({ title, say, go, place, method }), [title, say, go, place, method]), sent = level !== "nothing";
  return <div className="mu-world" data-fit={sent || undefined}><i aria-hidden="true" /><p>{f.subject.label}</p><small>{sent ? `מועמד. יופיע בעולם רק אחרי בדיקה ואישור.${level === "candidate" ? " עוד לא אושר בטקסט שני." : ""}` : "לא נשלח לעולם: כך יוצא גם במקרה."}</small>
    <div className="pa-acts">{number > 0 && <Link to={`/number/${number}`}>המספר {fmt(number)}</Link>}{word && <Link to={`/code?q=${encodeURIComponent(word)}`}>המילה בצופן</Link>}<Link to={to("world")}>העולם שמחוץ לספר</Link></div></div>;
}

const scopeName = q => q.s?.replace(/^v:/, "") || (!q.t || q.t === "torah" ? "כל התורה" : `כל ספר ${q.t}`);
export function Journey() {
  const { open, journey, setJourney } = useContext(JourneyDesk), [again, setAgain] = useState({}); if (!journey.length) return null;
  const check = async s => { const { method, q } = parse(s.go); setAgain(a => ({ ...a, [s.key]: "מחשב" })); let now = null; try { now = await methodStation({ method, q, open }); } catch { /* said below */ } setAgain(a => ({ ...a, [s.key]: !now ? "אין לשיטה הזאת מספר אחד להשוות. התחנה מפנה אל ההרצה עצמה." : now.selection.resultValue === s.station.selection.resultValue ? `חושב שוב: ${fmt(now.selection.resultValue)}. זהה.` : `חושב שוב ויצא ${fmt(now.selection.resultValue)}. התחנה לא תעבור.` })); };
  const turn = (i, by) => setJourney(l => { const n = [...l], [x] = n.splice(i, 1); n.splice(i + by, 0, x); return n; });
  return <section className="pa-journey" aria-labelledby="pa-journey"><h2 id="pa-journey">המסע שלך</h2><ol className="mu-path">{journey.map((s, i) => <li key={s.key}><b>{s.title}</b><p>{s.say}</p>{s.station.selection.resultValue !== undefined && <p>התחנה תריץ: {parse(s.go).method.title}, {scopeName(parse(s.go).q)}. תוצאה: {fmt(s.station.selection.resultValue)}.</p>}
    {again[s.key] && <p role="status" className="pa-again">{again[s.key]}</p>}
    <div className="pa-acts"><button type="button" onClick={() => check(s)}>חשבו שוב</button>{i > 0 && <button type="button" onClick={() => turn(i, -1)}>הקדימו</button>}<button type="button" onClick={() => setJourney(l => l.filter(x => x.key !== s.key))}>הוציאו</button></div></li>)}</ol>
    <p className="mu-note">כל תחנה כאן היא שיטה עם הקלט שלה, והיא נבדקת בחישוב חוזר. המסע נשאר בעמוד הזה ולא נשמר.</p></section>;
}

const ORDER = ["stands", "exact", "candidate", "nothing"], LEAD = { stands: "עברו ביקורת מקריות ותיקון על כל מה שחיפשנו.", exact: "ספירה מדויקת, ומקום אחד או שניים שיוצאים מהכלל. ההסבר פתוח.", candidate: "מעניינים, אבל לא אושרו.", nothing: "נבדקו ונפלו. נשארים כאן כדי שלא נחפש אותם שוב." };
const palaceAt = (f, p) => to("methods", new URLSearchParams({ v: "palace", on: f.with.join(","), at: p }).toString());
export function Findings() {
  return <div className="pa-findings"><h2>מה מצאו השיטות</h2><p className="mt-ask">סרקנו את כל התנ״ך ואת המשנה. חלק עמד, חלק נפל. המספרים נספרו בלי סימני פרשה וכפלי קרי וכתיב. במקום שהנוסח הקנוני נותן מספר אחר, הוא כתוב תחת ״איך נבדק״.</p>{ORDER.map(level => <section key={level} data-level={level}><h3>{LEVELS[level]}</h3><p>{LEAD[level]}</p><ul>{FINDINGS.filter(f => f.level === level).map(f => <li key={f.id}><h4>{f.title}</h4><p>{f.say}</p><p className="pa-mark">{[f.again && (f.again.startsWith("לא נכלל") ? "" : "שוחזר בנפרד"), f.known?.startsWith("לא מצאנו") ? "לא מצאנו אותו כתוב" : f.known?.startsWith("לא נבדק") ? "" : f.known ? "ידוע, כולו או חלקו" : ""].filter(Boolean).map(x => <span key={x}>{x}</span>)}</p>
    <details><summary>איך נבדק</summary><p>{f.check}</p>{f.again && <p><b>שחזור עצמאי. </b>{f.again}</p>}{f.known && <p><b>מה ידוע. </b>{f.known}</p>}{CANONICAL_SAYS[f.id] && <p><b>בנוסח הקנוני. </b>{CANONICAL_SAYS[f.id]}</p>}{f.places.length > 0 && f.with[0] !== "word" && <p className="pa-seen">{f.places.slice(0, 6).map(p => <Link key={p} to={palaceAt(f, p)}>{p}</Link>)}</p>}</details>
    <Actions title={f.title} say={f.say} go={f.go} place={f.places[0] || ""} number={f.number || 0} level={f.level} /></li>)}</ul></section>)}</div>;
}
