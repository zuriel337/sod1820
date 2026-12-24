// The laboratory of the book's methods: choose a method, give it a subject, see what comes out and what the same question gives by chance.
// A preview study. Nothing is saved, registered or published, and a text the reader pastes stays on the page.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { loadTorahRoom } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { Dock, Lights, to } from "../walk/frame.jsx";
import * as M from "./model.js";
import { ELSEWHERE, GROUPS, METHODS, STATES } from "./study.js";
import { RUNS, scopeFrom } from "./runs.jsx";
import Uses from "./uses.jsx";
import { CARDS } from "./cards.js";
import Palace from "./Palace.jsx";
import { Findings, Journey, JourneyDesk } from "./Pass.jsx";
import Raziel, { Approval } from "./Raziel.jsx";
import { joined } from "./tools.js";
import EXPERIMENTS from "./experiments.json";
import "./methods.css";

const SHELVES = [["נביאים", ["יהושע", "שופטים", "שמואל א", "שמואל ב", "מלכים א", "מלכים ב", "ישעיהו", "ירמיהו", "יחזקאל", "הושע", "יואל", "עמוס", "עובדיה", "יונה", "מיכה", "נחום", "חבקוק", "צפניה", "חגי", "זכריה", "מלאכי"]], ["כתובים", ["תהלים", "משלי", "איוב", "שיר השירים", "רות", "איכה", "קהלת", "אסתר", "דניאל", "עזרא", "נחמיה", "דברי הימים א", "דברי הימים ב"]], ["מן הספרייה", ["דעת תבונות", "ספר הבהיר"]], ["משנה", ["עדיות", "יבמות", "ברכות"]]];
const packOf = title => { const i = SHELVES[0][1].indexOf(title); return i >= 6 ? 2 : i >= 0 ? 1 : SHELVES[1][1].includes(title) ? 3 : SHELVES[2][1].includes(title) ? 4 : SHELVES[3][1].includes(title) ? 5 : 0; };
const packs = new Map(), texts = new Map();
const pack = n => { if (!packs.has(n)) packs.set(n, fetch(`/book-data/methods/texts-${n}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(e => { packs.delete(n); throw e; })); return packs.get(n); };
async function open(id) {
  if (!texts.has(id)) { if (id === "torah") texts.set(id, M.torahText(await loadTorahRoom())); else if (id === "tanakh") texts.set(id, joined(await Promise.all(["torah", ...SHELVES[0][1], ...SHELVES[1][1]].map(open)))); else for (const p of await pack(packOf(id))) if (!texts.has(p.title)) texts.set(p.title, M.packText(p)); }
  return texts.get(id);
}
function useText(id, own) {
  const [got, set] = useState(null), [failed, fail] = useState(null), mine = useMemo(() => (id === "own" ? M.ownText(own) : null), [id, own]);
  useEffect(() => { let on = true; fail(null); if (id && id !== "own") open(id).then(t => on && set([id, t]), () => on && fail(id)); return () => { on = false; }; }, [id]);
  return { text: id === "own" ? mine : got?.[0] === id ? got[1] : texts.get(id) || null, failed: failed === id };
}
function Waiting({ what }) { const [s, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(t); }, []); return <div className="mt-wait" role="status"><i aria-hidden="true" /><p>פותח את {what === "torah" ? "התורה" : what}{s > 0 && `, ${s} שנ׳`}</p></div>; }
const TextChoice = ({ label = "באיזה טקסט", value, set, own = true }) => <label className="mt-field"><span>{label}</span><select value={value} onChange={e => set(e.target.value)}><option value="torah">התורה</option>{SHELVES.map(([name, list]) => <optgroup key={name} label={name}>{list.map(t => <option key={t} value={t}>{t}</option>)}</optgroup>)}{own && <option value="own">טקסט שאדביק</option>}</select></label>;
const Mark = ({ state }) => <i className="mt-mark" data-state={state} aria-hidden="true" />;

function Lab({ method, q, put, start, torah, own, setOwn }) {
  const id = q.t || "torah", { text, failed } = useText(id, own), mine = id === "own" && <label className="mt-own"><span>הדביקו טקסט בעברית, ושורה ריקה בין קטע לקטע. הוא נשאר אצלכם, ולא נשלח ולא נשמר.</span><textarea dir="rtl" rows={5} value={own} onChange={e => setOwn(e.target.value.slice(0, 60000))} /></label>, second = useText(method.id === "compare" ? q.t2 || id : null, own);
  return <>
    <div className="mt-try"><div><span>כמו בספר</span>{method.book.map(([title, p]) => <button type="button" key={title} onClick={() => start(p)}>{title}</button>)}</div><div><span>דוגמאות חדשות</span>{method.fresh.map(([title, p]) => <button type="button" key={title} onClick={() => start(p)}>{title}</button>)}</div></div>
    {mine}{failed ? <p>הטקסט לא נטען. בחרו אותו שוב.</p> : id === "own" && !text ? <div className="mt-inputs"><TextChoice value="own" set={t => put({ t, s: "", x: "", b: "", t2: "", s2: "", refs: "" })} /></div> : text ? <Run key={method.id} {...{ method, text, other: second.text, q, put, torah }} /> : <Waiting what={id} />}
  </>;
}
function Run({ method, text, other, q, put, torah }) {
  const { inputs, run, body } = RUNS[method.id]({ text, other, q, put, Text: TextChoice }), [said, say] = useState(""), scope = method.id === "column" || method.id === "building" || method.id === "nth" ? M.scopeOf(text) : scopeFrom(text, q.s || (["vocabulary", "absence", "formula", "census", "compare", "span"].includes(method.id) ? "p0" : "torah"));
  const line = run ? M.trace(`${method.title} (עמ׳ ${method.page})`, text, scope.title, run.note, run.n !== undefined ? M.fmt(run.n) : run.big) : "";
  const copy = () => navigator.clipboard?.writeText(line).then(() => say("הועתק"), () => say("סמנו והעתיקו ידנית"));
  return <>
    <div className="mt-inputs"><TextChoice value={q.t || "torah"} set={t => put({ t, s: "", x: "", b: "", t2: "", s2: "", refs: "" })} />{inputs}</div>
    <div className="mt-out" aria-live="polite">{run && <p className="mt-big" data-long={String(run.big || "").length > 9 || undefined}><b>{run.n !== undefined ? M.fmt(run.n) : run.big}</b><span>{run.what}</span></p>}
      {run && <p className="mt-verdict" data-strength={run.strength}>{run.check}</p>}{body}{run && <p className="mt-not"><b>לזכור: </b>{run.not}</p>}</div>
    {run && <><Uses key={method.id} {...{ method, run, text, scope, q, line, torah }} />
      <div className="mt-trace"><h2>לשחזור</h2><p>{line.replace(/יהוה/g, "ידו״ד")}</p><div><button type="button" onClick={copy}>העתק</button><span role="status">{said}</span></div></div></>}
  </>;
}
const Study = ({ method }) => { const tests = EXPERIMENTS.rows.filter(r => r.method === method.id), card = CARDS.find(c => c.key.endsWith(`:${method.id}`)); return <section className="mt-study" aria-labelledby="mt-study"><h2 id="mt-study">כרטיס השיטה</h2>
  <dl><div><dt>הגדרה</dt><dd>{card.define}</dd></div><div><dt>המקור</dt><dd>{card.source.did} <small>אהבת תורה, עמ׳ {card.source.pages}</small></dd></div><div><dt>מה מכניסים</dt><dd>{card.input}</dd></div><div><dt>השלבים</dt><dd><ol>{card.steps.map(s => <li key={s}>{s}</li>)}</ol></dd></div><div><dt>מה מקבלים</dt><dd>{card.output}</dd></div><div><dt>הביקורת</dt><dd>{card.control}</dd></div><div><dt>המגבלה</dt><dd>{card.limit}</dd></div><div><dt>מה כבר קיים</dt><dd>{card.parallel}</dd></div><div><dt>מצב</dt><dd>מועמדת למחקר, גרסה {card.version}. אינה כלל ואינה שיטת גימטריה. {card.home}</dd></div></dl>
  {tests.length > 0 && <><h3>ניסויים על דוגמאות שאינן של המחבר</h3><ul>{tests.map(t => <li key={t.title}><Mark state={t.verdict} /><div><b>{t.title}</b><p>{t.found}</p>{t.chance && <small>{t.chance}</small>}</div></li>)}</ul></>}</section>; };

// What a reader left behind on the way out: how far each address was read, and the journey that was being built.
const LEFT = { at: new Map(), journey: [] };
export default function Methods({ light, setLight, search }) {
  const go = useNavigate(), { key, state } = useLocation(), kind = useNavigationType(), sheet = useRef(null), q = Object.fromEntries(new URLSearchParams(search)), method = METHODS.find(m => m.id === q.m) || METHODS.find(m => m.id === "absence"), [own, setOwn] = useState(""), torah = useText("torah").text, lab = useRef(null), jump = useRef(false), view = q.v || (q.m ? "cards" : "palace"), [journey, setJourney] = useState(LEFT.journey), desk = useMemo(() => ({ open, journey, setJourney }), [journey]);
  if (!q.m || !Object.keys(q).some(k => !["m", "surface"].includes(k))) Object.assign(q, first(method));
  const board = more => { const next = new URLSearchParams({ v: "palace", ...Object.fromEntries(["on", "w", "x", "r", "at"].map(k => [k, more[k] ?? (view === "palace" ? new URLSearchParams(search).get(k) : "") ?? ""]).filter(([, v]) => v)) }); go(to("methods", next.toString()), { replace: true, preventScrollReset: true }); };
  const write = (next, how = { replace: true }) => go(to("methods", new URLSearchParams(Object.entries(next).filter(([k, v]) => k !== "surface" && v !== undefined && (v !== "" || k === "w"))).toString()), how);
  const put = more => write({ ...q, m: method.id, ...more }), start = p => (p.go ? go(to("museum", p.go)) : write({ m: method.id, ...p, ...(p.refs && { refs: "1" }) }));
  useEffect(() => { if (jump.current) { jump.current = false; lab.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }, [key, method.id]);
  useEffect(() => { LEFT.journey = journey; }, [journey]);
  // Coming back lands on the exact line. The texts of a view arrive a moment later, so the place waits until the page is long enough.
  useEffect(() => { const top = LEFT.at.get(search); if (!top || (kind !== "POP" && !state?.returned)) return undefined; const began = Date.now(); let frame; const land = () => { const e = sheet.current; if (!e) return; if (e.scrollHeight - e.clientHeight >= top) e.scrollTop = top; else if (Date.now() - began < 6000) frame = requestAnimationFrame(land); }; land(); return () => cancelAnimationFrame(frame); }, []); // eslint-disable-line
  return <JourneyDesk.Provider value={desk}><div className="rg29 rw rx mt"><header className="rg-top"><h1><small>אהבת תורה</small>מעבדת השיטות</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rg-sheet" data-view={view} ref={sheet} onScroll={e => { if (e.target === sheet.current) LEFT.at.set(search, e.target.scrollTop); }}>
      <nav className="mu-tabs pa-tabs" aria-label="חלקי המעבדה">{VIEWS.map(([id, title]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => go(to("methods", `v=${id}`))}>{title}</button>)}</nav>
      {view === "palace" && <Palace q={Object.fromEntries(new URLSearchParams(search))} put={board} open={open} light={light} />}
      {view === "findings" && <Findings />}
      {view === "raziel" && <Raziel q={q} open={open} put={(r, n) => go(to("methods", `v=raziel&r=${r}${n ? `&n=${n}` : ""}`), { replace: true, preventScrollReset: true })} />}
      {view === "approval" && <Approval />}
      {view === "cards" && <><nav className="mt-methods" aria-label="השיטות"><p>בחרו שיטה, תנו לה נושא, וראו מה יוצא ומה היה יוצא סתם כך.</p>{GROUPS.map(([name, ids]) => <div key={name}><h2>{name}</h2><div>{ids.map(id => { const m = METHODS.find(x => x.id === id); return <button key={id} type="button" aria-pressed={id === method.id} title={m.ask} onClick={() => { jump.current = true; write({ m: id, ...first(m) }); }}><Mark state={m.state} />{m.title}<span className="mt-hide">, {STATES[m.state]}</span></button>; })}</div></div>)}
        <ul className="mt-key">{Object.entries(STATES).map(([k, t]) => <li key={k}><Mark state={k} />{t}</li>)}</ul></nav>
      <section className="mt-lab" aria-labelledby="mt-name" ref={lab}><h2 id="mt-name">{method.title}</h2><p className="mt-ask">{method.ask}</p>
        <Lab {...{ method, q, put, start, torah, own, setOwn }} /></section>
      <Study method={method} />
      <section className="mt-else"><h2>דרכים נוספות בספר, שלא הפכו למעבדה</h2><ul>{ELSEWHERE.map(([title, page, line, where]) => <li key={title}><b>{title}</b> <small>עמ׳ {page}</small><p>{line}{where && <> <a href={`?surface=books-royal&${where}`} onClick={e => { e.preventDefault(); go(to("museum", where)); }}>פתחו</a></>}</p></li>)}</ul></section></>}
      <Journey />
    </main><Dock now="index" /></div></JourneyDesk.Provider>;
}
const VIEWS = [["palace", "הארמון"], ["findings", "מה נמצא"], ["cards", "השיטות"], ["raziel", "רזיאל חוקר"], ["approval", "לאישורך"]];
const first = m => { const p = m.fresh[0][1]; return { ...p }; };
