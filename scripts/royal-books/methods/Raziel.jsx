// Raziel as a researcher: four researches that a fresh agent did alone, twelve runs each, over the same tools that this laboratory has.
// The page shows the record as it was written (sessions.json) and computes every run again here, one after the other. Nothing is sent, saved or registered.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { to } from "../../../src/components/heichal/methods/address.js";
import { secondReading } from "../../../src/lib/research/textMethods2029/tanakh.js";
import { askedOf, cameOf, many, name, quoted } from "../../../src/lib/research/textMethods2029/words.js";
import { RELATIONS, waysOut } from "../world/ways.js";
import { calcGem } from "../../../src/lib/gematriaCore.js";
import { fmt } from "./model.js";
import { Actions } from "../../../src/components/heichal/methods/Pass.jsx";
import { runTool, toolNamed } from "./tools.js";

const ROLE = { finding: "הממצא נשען עליה", against: "אמרה לא", fact: "נתנה עובדה", dark: "בלי תשובה", none: "לא נכנסה להסבר" };
const roleOf = (s, r) => (!r.answer ? "dark" : s.finding.runs.includes(r.n) ? "finding" : s.negative.some(x => x.runs.includes(r.n)) ? "against" : s.facts.some(x => x.runs.includes(r.n)) ? "fact" : "none");

export function useData(load) { const [data, set] = useState(null); useEffect(() => { let on = true; load().then(m => on && set(m.default)); return () => { on = false; }; }, []); return data; } // eslint-disable-line
const Opening = ({ what }) => <div className="mt-wait" role="status"><i aria-hidden="true" /><p>{what}</p></div>;
const Steps = ({ runs, pick }) => <span className="rz-refs">{runs.map(n => <button key={n} type="button" onClick={() => pick(n)} aria-label={`הרצה ${n}`}>{n}</button>)}</span>;
/** The first few stay open, the rest wait behind one line. */
const Points = ({ list, most, pick }) => { const item = f => <li key={f.say}><p>{name(f.say)}</p><p className="rz-from">{f.place && <small>{f.place}</small>}<Steps runs={f.runs} pick={pick} /></p></li>, rest = list.slice(most); return <><ul>{list.slice(0, most).map(item)}</ul>{rest.length > 0 && <details><summary>עוד {rest.length}</summary><ul>{rest.map(item)}</ul></details>}</>; };
const Said = ({ came }) => <><p className="rz-head">{came.head}</p>{came.verses && <ol className="rz-verses">{came.verses.slice(0, 5).map(([at, v]) => <li key={at}><small>{at}</small> {name(v)}</li>)}{came.verses.length > 5 && <li><small>ועוד {came.verses.length - 5} פסוקים</small></li>}</ol>}{came.lines?.filter(Boolean).map(l => <p key={l}>{l}</p>)}</>;

function Research({ s, open, world, at, pick }) {
  const [again, setAgain] = useState({}), [live, setLive] = useState(null), stop = useRef(false), card = useRef(null), run = s.runs[at - 1], came = cameOf(run), now = again[at];
  useEffect(() => () => { stop.current = true; }, []);
  // Every run, in its order, in this page. The clock is the real one.
  const replay = async () => {
    const began = Date.now(), tick = setInterval(() => setLive(l => l && { ...l, seconds: Math.round((Date.now() - began) / 1000) }), 500); setAgain({}); stop.current = false;
    for (const r of s.runs) { if (stop.current) break; setLive(l => ({ seconds: 0, ...l, n: r.n })); await new Promise(done => setTimeout(done, 30)); let got; try { got = await runTool(r.tool, r.args, open); } catch (e) { got = { error: e.message }; } const as = x => JSON.stringify(x.answer) === JSON.stringify(r.answer), same = r.answer ? as(got) : !got.answer, marks = !same && as(await runTool(r.tool, r.args, async id => { const t = await open(id); return t && secondReading(t); })); if (stop.current) break; setAgain(a => ({ ...a, [r.n]: { same, marks, answer: got.answer, control: got.control, error: got.error } })); }
    clearInterval(tick); if (!stop.current) setLive({ over: true, seconds: Math.round((Date.now() - began) / 1000) });
  };
  const show = n => { pick(n); card.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const dark = s.runs.filter(r => !r.answer).length, equal = Object.values(again).filter(x => x.same).length - dark, marked = Object.values(again).filter(x => x.marks).length, changed = s.runs.length - dark - equal - marked, n = calcGem(s.word), ref = s.id === "light" ? [1, 10, 23] : null;
  const ways = useMemo(() => waysOut({ id: s.id, page: 0, numbers: [n], kinds: { [n]: "calc" }, parts: [], go: { lens: "count", subject: "השם", ref } }, world), [s.id, n, world]); // eslint-disable-line
  return <article className="rz">
    <h2>{s.question}</h2>
    <div className="rz-found"><h3>{s.finding.title}</h3><p>{name(s.finding.say)}</p><p className="pa-mark"><span>{s.state}</span><span>{s.finding.place}</span></p><Actions key={s.id} title={s.finding.title} say={name(s.finding.say)} go={s.go} place={s.finding.place} number={0} level="candidate" /></div>
    <section className="rz-way" aria-labelledby="rz-way"><h3 id="rz-way">שתים עשרה הרצות, לפי הסדר</h3>
      <ol className="rz-beads">{s.runs.map(r => <li key={r.n}><button type="button" className="r29-btn" data-role={roleOf(s, r)} data-again={again[r.n] ? (again[r.n].same ? "same" : "other") : live?.n === r.n ? "now" : undefined} aria-pressed={r.n === at} aria-label={`הרצה ${r.n}, ${r.title}, ${ROLE[roleOf(s, r)]}`} onClick={() => pick(r.n)}>{r.n}</button></li>)}</ol>
      <p className="rz-signs">{[["finding", "הממצא נשען עליה"], ["against", "אמרה לא"], ["fact", "נתנה עובדה"], ["dark", "בלי תשובה"]].filter(([id]) => s.runs.some(r => roleOf(s, r) === id)).map(([id, say]) => <span key={id}><i data-role={id} aria-hidden="true" />{say}</span>)}</p>
      <div className="rz-run" ref={card} aria-live="polite"><p className="rz-why">{name(s.plan[at - 1])}</p><p className="rz-ask"><b>{run.title}</b> {askedOf(run)}</p><Said came={came} />
        <p className="rz-role">{ROLE[roleOf(s, run)]}{now && !now.same && now.answer ? `. ${now.marks ? "המחקר נעשה בלי סימני פרשה, ושם יוצא אותו דבר. בנוסח הקנוני" : "הכלי תוקן אחרי המחקר, ועכשיו"} יוצא: ${cameOf({ ...run, ...now }).head}` : now?.same && run.answer ? ". חושב כאן שוב, ויצא אותו דבר" : ""}.</p>
        <div className="rz-next"><button type="button" disabled={at === 1} onClick={() => pick(at - 1)}>הקודמת</button><button type="button" disabled={at === s.runs.length} onClick={() => pick(at + 1)}>הבאה</button></div></div>
      <p className="rz-live" role="status" data-on={(live && !live.over) || undefined}>{!live ? <button type="button" onClick={replay}>הריצו שוב את כל המחקר</button> : live.over ? `${equal} מתוך ${s.runs.length} יצאו זהות, ${live.seconds ? `${live.seconds} שנ׳` : "בפחות משנייה"}.${marked ? ` ב־${marked} סימני הפרשה שבנוסח הקנוני משנים את התוצאה.` : ""}${changed ? ` ב־${changed} הכלי תוקן בעקבות המחקר.` : ""}${dark ? " אחת בלי תשובה, כמו במחקר." : ""}` : <><i aria-hidden="true" />{`מחשב הרצה ${live.n} מתוך ${s.runs.length}, ${live.seconds} שנ׳`}</>}</p></section>
    <div className="rz-two"><section><h3>מה כתוב</h3><Points list={s.facts} most={3} pick={show} /></section>
      <section data-tone="against"><h3>איפה ניסה להפריך, ומה נפל</h3><Points list={s.negative} most={3} pick={show} /></section></div>
    <section className="rz-read"><h3>קריאה אפשרית, לא תוצאה</h3><p>{name(s.interpretation)}</p></section>
    <div className="rz-two"><section><h3>מה ידוע כבר</h3><p>{s.known} {s.links.map(([t, href]) => <a key={href} href={href} target="_blank" rel="noreferrer">{t}</a>)}</p>{s.after.length > 0 && <><h3>מה התברר אחרי תיקון הכלים</h3>{s.after.map(a => <p key={a.say}>{a.say}</p>)}</>}</section>
      <section><h3>המשך שהוא מציע</h3><ul>{s.next.map(x => <li key={x}><p>{x}</p></li>)}</ul><details><summary>מגבלות המחקר</summary><p>{name(s.limits)}</p></details></section></div>
    <section className="rz-world"><h3>מכאן לעולם</h3><p>המילה {quoted(s.word)} היא <Link to={`/2029/number/${n}`}>{fmt(n)}</Link> בגימטריה רגילה. אלה הקשרים שכבר באתר, לפי קריאה מ־{world.taken.split("-").reverse().join(".")}.</p>
      <ul>{ways.flatMap(w => w.items.flatMap(i => (w.id === "number" ? i.equals.map(e => ({ key: e.text, href: e.href, title: e.text, why: "אותו ערך" })) : [{ key: `${w.id}-${i.id}`, href: i.href, title: i.title, why: i.why, tag: RELATIONS[i.relation]?.name }]))).filter(x => x.href).slice(0, 7).map(x => <li key={x.key}><Link to={x.href}>{x.title}</Link><small>{x.why}</small></li>)}</ul>
      <p className="mu-note">גימטריה כאן היא דרך לצאת לעולם. היא לא חלק מן הממצא.</p><Link className="rz-out" to={to("world")}>העולם שמחוץ לספר</Link></section>
  </article>;
}

const score = (rows, group) => rows.filter(x => x.group === group && x.right.includes(x.first[0])).length;
function Choosing({ rows }) {
  const groups = [["כלי אחד", "שאלה שיש לה כלי אחד"], ["כמה כלים", "שאלה שצריכה כמה כלים"], ["לא לכאן", "שאלה שאינה למחקר הזה"]], missed = rows.filter(x => !x.right.includes(x.first[0])), title = id => (id === "none" ? "לא לענות" : toolNamed(id)?.title);
  return <section className="rz-choose"><h2>איך הוא יודע במה לבחור</h2><p className="mt-ask">36 שאלות שנכתבו לפני הניסוי. שתי הרצות נפרדות נתנו אותה תוצאה.</p>
    <dl>{groups.map(([id, say]) => { const n = rows.filter(x => x.group === id).length; return <div key={id}><dt>{say}</dt><dd><b>{score(rows, id)}</b> מתוך {n}</dd></div>; })}</dl>
    <p>טעה בשתיים: {missed.map(x => `״${x.q}״`).join(", ")}. באחת קרא לפני שחישב. בשנייה לא היה לו כלי לכל התנ״ך, ואחרי הניסוי הוספנו.</p>
    <details><summary>כל השאלות, ומה בחר</summary><ul>{rows.map(x => <li key={x.q}><p>{x.q}</p><small>{title(x.first[0])}. {x.why}</small></li>)}</ul></details>
    <p className="mu-note">השאלות והתשובות הנכונות נכתבו בידי מי שכתב את הכלים, ושני הבוחרים הם אותו מודל. זה מראה שההגדרות ברורות, ולא שהבחירה תמיד נכונה.</p></section>;
}

export default function Raziel({ q, put, open }) {
  const data = useData(() => import("./sessions.json")); if (!data) return <Opening what="פותח את המחקרים" />;
  const s = data.sessions.find(x => x.id === q.r) || data.sessions[0];
  return <div className="rz-all"><h2 className="rz-title">רזיאל חוקר לבד</h2><p className="mt-ask">נתנו לו שאלה, 22 כלים ו־12 הרצות. הוא בחר, הריץ, ניסה להפריך את עצמו והסביר.</p>
    <nav className="mu-tabs" aria-label="המחקרים">{data.sessions.map(x => <button key={x.id} type="button" aria-pressed={x === s} onClick={() => put(x.id)}>{x.name}</button>)}</nav>
    <Research key={s.id} s={s} open={open} world={data.world} at={s.runs[q.n - 1] ? +q.n : s.show} pick={n => put(s.id, n)} />
    <Choosing rows={data.questions} />
    <section className="rz-choose"><h2>מה זה עדיין לא</h2><p>המחקרים האלה נעשו בסביבת הפיתוח. באתר רזיאל עדיין לא מפעיל כלים בעצמו. כדי שזה יקרה צריך את אישורך לשיטות, ולשלב אחד במתכנן המחקר הקיים.</p></section></div>;
}

const RESULT = { OBSERVATION: "תצפית", NEGATIVE_RESULT: "תוצאה שלילית" };
/** What waits for the owner: the rows as they would be written, and the trial of a clean text for the cipher. Nothing here has been written. */
export function Approval() {
  const rows = useData(() => import("./records.json")), clean = useData(() => import("./clean-stream.json")), [pack, setPack] = useState("A"); if (!rows || !clean) return <Opening what="פותח את הרשומות" />;
  const list = pack === "A" ? rows.methods : rows.results, saved = clean.saved, parts = [[saved.torah, "בתורה, בלי שינוי", "same"], [saved.otherSkip, "נמצאים בדילוג אחר, קרוב", "moved"], [saved.noneNear, "אינם נמצאים באותו אזור", "gone"]], books = clean.books.filter(b => b[1] !== b[2]);
  return <div className="rz-all"><h2 className="rz-title">לאישורך</h2><p className="mt-ask">שום שורה לא נכתבה. כך ייראו הרשומות אם תאשר.</p>
    <section className="rz-rows"><nav className="mu-tabs" aria-label="החבילות"><button type="button" aria-pressed={pack === "A"} onClick={() => setPack("A")}>16 השיטות</button><button type="button" aria-pressed={pack === "B"} onClick={() => setPack("B")}>18 התוצאות</button></nav>
      <p>{pack === "A" ? "כל שיטה נשמרת כמועמדת פרטית ואינה מוצגת באתר. היא לא נעשית כלל, ולא נכנסת לשיטות הגימטריה." : "כל תוצאה נקשרת לשיטה שלה. גם מה שנפל נשמר, כדי שלא נחפש אותו שוב."}</p>
      <ul>{list.map(r => { const op = r.meta.ext.numeric_op, p = r.meta.ext.procedure || (op && Object.values(op)[0]), m = r.meta.ext.method_run, [head, ...rest] = r.statement.replace(/^.*?עמ׳ [^:]*: /, "").split(m ? "? " : ". "); return <li key={r.source_ref}><h3>{head}{m ? "?" : ""}</h3><p>{rest.join(m ? "? " : ". ")}</p><p className="pa-mark"><span>{m ? RESULT[m.result_class] : (op ? "חשבון בלבד" : p.verdict)}</span>{m?.independent_replay && <span>שוחזר בנפרד</span>}</p>
        <details><summary>השורה המלאה</summary><dl><div><dt>מזהה</dt><dd dir="ltr">{r.source_ref}</dd></div><div><dt>מצב</dt><dd>מועמדת, פרטית, לא אומתה במנוע</dd></div>{r.evidence && <div><dt>{m ? "הראיה" : "המקור בספר"}</dt><dd>{name(r.evidence)}</dd></div>}{p?.fits && <><div><dt>מתאימה ל</dt><dd>{p.fits}</dd></div><div><dt>המגבלה</dt><dd>{p.limit}</dd></div><div><dt>מה כבר קיים</dt><dd>{p.already_exists}</dd></div></>}{m?.p != null && <div><dt>סיכוי במקרה</dt><dd>{m.p < .001 ? "פחות מאחד לאלף" : m.p.toFixed(3)}{m.p_corrected != null && `, אחרי תיקון ${m.p_corrected.toFixed(3)}`}</dd></div>}</dl></details></li>; })}</ul></section>
    <section className="rz-clean"><h2>נוסח נקי לצופן, ניסוי בלבד</h2><p>בטקסט הצופן של הנביאים והכתובים נשארו {fmt(clean.letters.removed)} אותיות שאינן חלק מן הכתוב, ב־{fmt(clean.letters.places)} מקומות. בניסוי הוצאנו אותן בנוסח נפרד וממוספר. הנוסח הקיים וכל המחקרים השמורים לא השתנו.</p>
      <h3>מה קורה ל־{saved.ciphers} הצפנים השמורים שנבדקו</h3><div className="rz-bar" role="img" aria-label={parts.map(([n, t]) => `${n} ${t}`).join(", ")}>{parts.map(([n, , id]) => <i key={id} data-part={id} style={{ flexGrow: n }}><b>{n}</b></i>)}</div><ul className="rz-key">{parts.map(([n, t, id]) => <li key={id}><i data-part={id} aria-hidden="true" />{n} {t}</li>)}</ul>
      <p>אף צופן מן הנביאים והכתובים לא נשאר באותו דילוג. לכן נוסח נקי אינו תיקון של צפנים קיימים אלא טקסט אחר, והצעתי היא להוסיף אותו ליד הקיים ולא להחליף.</p>
      <details><summary>איפה מתחיל כל ספר, בנוסח הקיים ובנקי</summary><div className="mt-grid" tabIndex={0} role="region" aria-label="תחילת הספרים"><table><thead><tr><th>ספר</th><th>קיים</th><th>נקי</th><th>הפרש</th></tr></thead><tbody>{books.map(([b, x, y]) => <tr key={b}><th scope="row">{b}</th><td>{fmt(x)}</td><td>{fmt(y)}</td><td>{fmt(x - y)}</td></tr>)}</tbody></table></div></details></section></div>;
}
