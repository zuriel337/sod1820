// The research methods of Ahavat Torah, opened for the reader: each on any word or stretch of the Torah, with what the book claims, what was
// checked, what is only interpretation, and one line that brings the same result back. A preview study; nothing is saved or published.
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { COUNT_RULES, loadTorahRoom } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { Dock, Lights, to } from "../walk/frame.jsx";
import * as M from "./model.js";
import "./methods.css";

const fmt = M.fmt;
const METHODS = [
  { id: "sieve", title: "הנפה", ask: "כמה פעמים? לפי כלל מוצהר", page: "69–70", says: "רמ״ח עשיות במשכן, ותרמ״ז פעמים משה. המחבר כותב מה נכנס למניין ומה יוצא ממנו.", checked: "248 ו־647 יוצאים בדיוק מן הטקסט.", open: "מה נחשב עשייה או אזכור הוא הכרעה של המונה." },
  { id: "silence", title: "השתיקה", ask: "כמה זמן התורה אינה אומרת מילה", page: "6", says: "יש קטעים ארוכים שבהם השם אינו נזכר.", checked: "השתיקה הארוכה של שם ה׳: 17,120 אותיות. בפיזור מקרי היא קצרה בהרבה.", open: "זו תכונה של סיפור יוסף, ולא צופן." },
  { id: "centre", title: "האמצע", ask: "מה עומד באמצע", page: "71", says: "״דרש דרש״ הוא באמצע התיבות הכפולות, פ״ט במספר.", checked: "89 כפולות לפי שני הכללים שלו, ו״דרש דרש״ היא ה־45.", open: "בלי שני הכללים יש 91, והאמצע זז." },
  { id: "layers", title: "הנדבכים", ask: "האם המניין נסגר בקומות שלמות", page: "22", says: "1,820 הם שבעים קומות של כ״ו.", checked: "מופעי השם: 70 קומות שלמות, בלי שארית.", open: "חלוקה בלי שארית ב־26 קורית במקרה אחת ל־26." },
  { id: "building", title: "הבניין", ask: "חיבור קטעים אל יעד", page: "16–24", says: "צירופים של פסוקים ופרשיות שעולים 1,820.", checked: "51 מ־65 נסגרים כפי שנדפסו, ועוד 8 בתיקון אות אחת.", open: "כשבוחרים מה לחבר, קל להגיע למספר. לכן מוצג גם המרחק מן היעד." },
  { id: "column", title: "הטור", ask: "איפה אות או מילה מתרכזת", page: "35–41", says: "לוחות של כל אות, פרשה אחר פרשה.", checked: "1,436 מ־1,512 תאים זהים לטקסט; 27 הם טעויות דפוס שסכומי הספר מתקנים.", open: "ריכוז בפרשה אינו אומר שיש לו משמעות." },
];
const ELSEWHERE = [["museum", "lens=molad", "המולד", "חשבון של לוח, לא של טקסט. עמ׳ 43"], ["museum", "lens=proof", "המגיה", "דורש לוח מודפס עם סכומים. עמ׳ 35–41"], ["museum", "lens=voices", "הקולות", "דורש סימון מי מדבר בכל פסוק. עמ׳ 25–31"]];

const Choice = ({ label, value, set, options }) => <label className="mt-field"><span>{label}</span><select value={value} onChange={e => set(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
const Term = ({ value, set }) => <label className="mt-field"><span>מילה או אות</span><input value={value} dir="rtl" maxLength={14} onChange={e => set(e.target.value.replace(/[^א-ת]/g, ""))} /></label>;
const Scope = ({ room, value, set }) => <label className="mt-field"><span>היכן</span><select value={value} onChange={e => set(e.target.value)}><option value="torah">כל התורה</option>{["בראשית", "שמות", "ויקרא", "במדבר", "דברים"].map((n, i) => <option key={n} value={`b${i}`}>חומש {n}</option>)}{room.parashot.map((p, i) => <option key={p.name} value={`p${i}`}>פרשת {p.name}</option>)}</select></label>;
const Rule = ({ value, set }) => <Choice label="מה נמנה" value={value} set={set} options={COUNT_RULES.map(r => [r.id, r.label])} />;
const Big = ({ n, what }) => <p className="mt-big"><b>{typeof n === "number" ? fmt(n) : n}</b><span>{what}</span></p>;
const Bars = ({ room, values, mark }) => { const top = Math.max(1, ...values); return <div className="mt-bars" role="img" aria-label="התפלגות לפי 54 הפרשיות">{values.map((v, i) => <i key={i} title={`${room.parashot[i].name}: ${v}`} data-mark={i === mark || undefined} data-book={room.parashot[i].book} style={{ height: `${Math.max(v ? 4 : 1, v / top * 100)}%` }} />)}</div>; };
const Verse = ({ room, v }) => <p className="mt-verse"><small>{M.where(room, v)}</small>{room.verses[v].join(" ").replace(/יהוה/g, "ידו״ד")}</p>;

function Sieve({ room, q, put }) {
  const word = q.w ?? "משה", rule = q.r ?? "prefixed", out = q.x ? q.x.split("_") : [], scope = M.scopeOf(room, q.s);
  const found = useMemo(() => M.sieve(room, word, rule, scope, out), [room, word, rule, scope.id, q.x]);
  const [open, setOpen] = useState(12);
  const flip = key => put({ x: (out.includes(key) ? out.filter(k => k !== key) : [...out, key]).join("_") });
  return { inputs: <><Term value={word} set={w => put({ w, x: "" })} /><Rule value={rule} set={r => put({ r, x: "" })} /><Scope room={room} value={scope.id} set={s => put({ s, x: "" })} /></>,
    value: found?.total, note: `מילה ״${word}״, ${COUNT_RULES.find(r => r.id === rule).label}${out.length ? `, הוצאו ${out.length}` : ""}`,
    body: found && <><Big n={found.total} what={out.length ? `מופעים, אחרי שהוצאת ${out.length} מתוך ${fmt(found.net)}` : "מופעים"} />
      {found.forms.length > 1 && <p className="mt-forms">{found.forms.slice(0, 10).map(([f, n]) => <span key={f}>{f} <b>{fmt(n)}</b></span>)}</p>}
      <h3>הוצא מן המניין בלחיצה</h3>
      <ul className="mt-hits">{found.hits.slice(0, open).map(h => { const key = found.keyOf(h), off = out.includes(key), words = room.verses[h.verse]; return <li key={key}><button type="button" aria-pressed={off} onClick={() => flip(key)}><small>{M.where(room, h.verse)}</small><span>{words.slice(Math.max(0, h.index - 3), h.index).join(" ")} <b>{words[h.index]}</b> {words.slice(h.index + 1, h.index + 4).join(" ")}</span></button></li>; })}</ul>
      {found.hits.length > open && <button type="button" className="mt-more" onClick={() => setOpen(open + 40)}>עוד {fmt(Math.min(40, found.hits.length - open))}</button>}</> };
}
function Silence({ room, q, put }) {
  const word = q.w ?? "יהוה", rule = q.r ?? "prefixed", scope = M.scopeOf(room, q.s);
  const found = useMemo(() => M.silence(room, word, rule, scope), [room, word, rule, scope.id]);
  return { inputs: <><Term value={word} set={w => put({ w })} /><Rule value={rule} set={r => put({ r })} /><Scope room={room} value={scope.id} set={s => put({ s })} /></>,
    value: found?.letters, note: `מילה ״${word}״`,
    body: found ? <><Big n={found.letters} what="אותיות בלי אף מופע" />
      <p className="mt-control">{fmt(found.total)} מופעים מפוזרים באקראי ({found.trials} ניסיונות): בדרך כלל הרצף הארוך הוא <b>{fmt(found.usual)}</b>, והגדול ביותר שיצא <b>{fmt(found.top)}</b>.</p>
      <Verse room={room} v={found.from} /><p className="mt-between">ואז, אחרי {fmt(found.letters)} אותיות:</p><Verse room={room} v={found.to} /></> : <p>צריך לפחות שני מופעים בטווח הזה.</p> };
}
function Centre({ room, q, put }) {
  const unit = q.u ?? "doubles", scope = M.scopeOf(room, q.s), author = q.a !== "0";
  const found = useMemo(() => M.centre(room, unit, scope, author), [room, unit, scope.id, author]);
  const units = [["doubles", "תיבות כפולות"], ["verses", "פסוקים"], ["words", "תיבות"], ["letters", "אותיות"]];
  return { inputs: <><Choice label="מה מונים" value={unit} set={u => put({ u })} options={units} /><Scope room={room} value={scope.id} set={s => put({ s })} />{unit === "doubles" && <Choice label="כלל המחבר" value={author ? "1" : "0"} set={a => put({ a })} options={[["1", "בלי ״לך לך״ ו״שם שם״"], ["0", "כל כפילה"]]} />}</>,
    value: found?.middles.map(m => m.text).join(" / "), note: units.find(u => u[0] === unit)[1],
    body: found ? <><Big n={found.middles.map(m => m.text).join(" · ")} what={`${found.middles.length > 1 ? "שני האמצעיים" : "האמצעי"}: מספר ${found.middles.map(m => fmt(m.order)).join(" ו־")} מתוך ${fmt(found.total)}`} />
      {found.middles.map(m => <Verse key={m.order} room={room} v={m.verse} />)}</> : <p>אין כאן מה למנות.</p> };
}
function Layers({ room, q, put }) {
  const word = q.w ?? "יהוה", rule = q.r ?? "prefixed", scope = M.scopeOf(room, q.s), size = Math.min(200, Math.max(2, Number(q.n) || 26));
  const found = useMemo(() => M.layers(room, word, rule, scope, size), [room, word, rule, scope.id, size]);
  const rows = found ? Math.min(120, found.full) : 0;
  return { inputs: <><Term value={word} set={w => put({ w })} /><Rule value={rule} set={r => put({ r })} /><Scope room={room} value={scope.id} set={s => put({ s })} /><label className="mt-field"><span>אבנים בקומה</span><input type="number" min="2" max="200" value={size} onChange={e => put({ n: e.target.value })} /></label></>,
    value: found ? `${found.full} קומות${found.rest ? ` ו־${found.rest}` : ""}` : undefined, note: `מילה ״${word}״, קומה של ${size}`,
    body: found && <><Big n={found.full} what={found.rest ? `קומות שלמות, ועוד ${fmt(found.rest)} מתוך ${size}` : "קומות שלמות, בלי שארית"} />
      <p className="mt-control">{fmt(found.total)} מופעים. חלוקה בלי שארית ב־{size} יוצאת במקרה בערך פעם אחת מכל {size}.</p>
      {found.total > 0 && <svg className="mt-tower" viewBox={`0 0 ${size} ${rows + (found.rest ? 1 : 0)}`} role="img" aria-label={`${found.full} קומות`} preserveAspectRatio="none">{Array.from({ length: rows }, (_, i) => <path key={i} d={`M0 ${rows + (found.rest ? 1 : 0) - i - .5}h${size}`} />)}{found.rest > 0 && <path className="mt-rest" d={`M${size - found.rest} .5h${found.rest}`} />}</svg>}</> };
}
function Building({ room, q, put }) {
  const ids = q.b ? q.b.split("_") : ["b0", "b1", "b2", "b3", "b4"], unit = q.u ?? "names";
  const found = useMemo(() => M.building(room, ids, unit), [room, q.b, unit]);
  return { inputs: <><Choice label="היחידה" value={unit} set={u => put({ u })} options={Object.entries(M.BUILD_UNITS)} /><label className="mt-field"><span>הוסף קטע</span><select value="" onChange={e => e.target.value && put({ b: [...ids, e.target.value].join("_") })}><option value="">בחר…</option>{["בראשית", "שמות", "ויקרא", "במדבר", "דברים"].map((n, i) => <option key={n} value={`b${i}`}>חומש {n}</option>)}{room.parashot.map((p, i) => <option key={p.name} value={`p${i}`}>פרשת {p.name}</option>)}</select></label></>,
    value: found.sum, note: `${M.BUILD_UNITS[unit]}: ${found.parts.map(p => p.title).join(" + ")}`,
    body: <><Big n={found.sum} what={found.is1820 ? "בדיוק 1,820" : found.of26 ? `כ״ו כפול ${fmt(found.of26)}` : found.toward > 0 ? `חסרים ${fmt(found.toward)} אל 1,820` : `${fmt(-found.toward)} מעבר ל־1,820`} />
      <ul className="mt-parts">{found.parts.map((p, i) => <li key={`${p.id}-${i}`}><span>{p.title}</span><b>{fmt(p.value)}</b><button type="button" onClick={() => put({ b: ids.filter((_, k) => k !== i).join("_") || "p0" })} aria-label={`הסר ${p.title}`}>×</button></li>)}</ul></> };
}
function Column({ room, q, put }) {
  const word = q.w ?? "ף", rule = q.r ?? "exact";
  const found = useMemo(() => M.column(room, word, rule), [room, word, rule]);
  return { inputs: <><Term value={word} set={w => put({ w })} />{word.length > 1 && <Rule value={rule} set={r => put({ r })} />}</>,
    value: found?.total, note: `${found?.single ? "האות" : "המילה"} ״${word}״`,
    body: found && <><Big n={found.total} what={found.single ? "פעמים בתורה" : "מופעים בתורה"} /><Bars room={room} values={found.values} mark={found.dense} />
      <p className="mt-control">הכי הרבה: פרשת {room.parashot[found.most].name} ({fmt(found.values[found.most])}). הצפופה ביותר ביחס לאורכה: <b>{room.parashot[found.dense].name}</b>. {found.none ? `ב־${found.none} פרשיות אין אף אחת.` : "מופיע בכל 54 הפרשיות."}</p></> };
}
// The author's own starting points.
const TRY = {
  sieve: [["משה כמו המחבר: תרמ״ז", "w=משה&x=AUTHOR"], ["שם ה׳: 1,820", "w=יהוה"]],
  silence: [["שם ה׳", "w=יהוה"], ["אלהים", "w=אלהים"]],
  centre: [["הכפולות", "u=doubles"], ["אמצע התורה בפסוקים", "u=verses"]],
  layers: [["שם ה׳ בקומות של כ״ו", "w=יהוה&n=26"], ["משה", "w=משה&n=26"]],
  building: [["חמשת החומשים בשמות ה׳", "u=names&b=b0_b1_b2_b3_b4"], ["בראשית ונח בפסוקים", "u=verses&b=p0_p1"]],
  column: [["האות ף", "w=ף"], ["יששכר", "w=יששכר&r=prefixed"]],
};
const NOT_MOSES = ["1.12.4", "4.15.2"];
const RUN = { sieve: Sieve, silence: Silence, centre: Centre, layers: Layers, building: Building, column: Column };

function Lab({ room, method, q, put }) {
  const { inputs, value, note, body } = RUN[method.id]({ room, q, put }), [said, setSaid] = useState("");
  const line = value === undefined ? "" : M.trace(`${method.title} (עמ׳ ${method.page})`, M.scopeOf(room, q.s).title, note, typeof value === "number" ? fmt(value) : value);
  const copy = () => navigator.clipboard?.writeText(line).then(() => setSaid("הועתק"), () => setSaid("סמנו והעתיקו ידנית"));
  const start = params => { const next = Object.fromEntries(new URLSearchParams(params)); if (next.x === "AUTHOR") { const found = M.sieve(room, next.w, "prefixed", M.scopeOf(room)); next.x = found.hits.filter(h => NOT_MOSES.includes(room.refs[h.verse].join("."))).map(found.keyOf).join("_"); } put({ w: undefined, r: "", s: "", x: "", u: "", a: "", n: "", b: "", ...next }); };
  return <>
    <div className="mt-try">{TRY[method.id].map(([title, params]) => <button type="button" key={title} onClick={() => start(params)}>{title}</button>)}</div>
    <div className="mt-inputs">{inputs}</div>
    <div className="mt-out" aria-live="polite">{body}</div>
    {line && <div className="mt-trace"><h3>לשחזור</h3><p>{line}</p><div><button type="button" onClick={copy}>העתק</button>{said && <span>{said}</span>}
      {typeof value === "number" && value > 0 && <a href={`https://sod1820.co.il/2029/number/${value}`} target="_blank" rel="noreferrer">דף המספר {fmt(value)}</a>}</div></div>}
    <dl className="mt-status"><div><dt>הספר אומר</dt><dd>{method.says} <small>עמ׳ {method.page}</small></dd></div><div><dt>נבדק</dt><dd>{method.checked}</dd></div><div><dt>לזכור</dt><dd>{method.open}</dd></div></dl>
  </>;
}

export default function Methods({ light, setLight, search }) {
  const go = useNavigate(), { key } = useLocation(), q = Object.fromEntries(new URLSearchParams(search)), method = METHODS.find(m => m.id === q.m) || METHODS[0];
  const [room, setRoom] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => { loadTorahRoom().then(setRoom, () => setFailed(true)); }, []);
  const put = more => { const next = { ...q, m: method.id, ...more }; delete next.surface; go(to("methods", new URLSearchParams(Object.entries(next).filter(([k, v]) => v !== undefined && (v !== "" || k === "w"))).toString()), { replace: true }); };
  return <div className="rg29 rw rx mt"><header className="rg-top"><h1><small>אהבת תורה</small>שיטות המחקר</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rg-sheet">
      <nav className="mt-methods" aria-label="השיטות">{METHODS.map(m => <button key={m.id} type="button" aria-pressed={m.id === method.id} onClick={() => go(to("methods", `m=${m.id}`), { replace: true })}><b>{m.title}</b><small>{m.ask}</small></button>)}</nav>
      <section className="mt-lab" aria-labelledby="mt-name"><h2 id="mt-name">{method.title}</h2>
        {failed ? <p>הטקסט לא נטען. רעננו את הדף.</p> : room ? <Lab key={method.id} {...{ room, method, q, put }} /> : <p role="status">פותח את התורה…</p>}</section>
      <section className="mt-else"><h2>שיטות שצריכות עוד משהו</h2><ul>{ELSEWHERE.map(([g, more, title, line]) => <li key={title}><a href={`?surface=books-royal&${more}`} onClick={e => { e.preventDefault(); go(to(g, more)); }}><b>{title}</b><small>{line}</small></a></li>)}
        <li><a href="https://sod1820.co.il/els" target="_blank" rel="noreferrer"><b>מרווח שווה</b><small>שייך למנוע הצפנים הקיים. עמ׳ 75</small></a></li></ul></section>
    </main><Dock now="index" /></div>;
}
