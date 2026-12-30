// The laboratory of discovery: one subject in all the calculation spaces of the Hall, as a walk or in the plain way, and beside it the sixteen methods, the
// palace of the chapters and what was found. Nothing is registered or published, the reader alone chooses what to keep, and a text the reader pastes stays on the page.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useThemePreset } from "../../../lib/themePreset2029.js";
import { resolve2029Palette } from "../../../lib/paletteTokens2029.js";
import { royalRoomVars } from "../../../lib/royalRoom2029.js";
import { to } from "./address.js";
import { SHELVES, open, useText } from "./texts.js";
import * as M from "../../../lib/research/textMethods2029/model.js";
import { ELSEWHERE, METHODS, SIDES, STATES } from "../../../lib/research/textMethods2029/study.js";
import { RUNS, scopeFrom } from "./runs.jsx";
import Uses from "./uses.jsx";
import { placeOf } from "../../../lib/research/textMethods2029/palace.js";
import { CARDS } from "../../../lib/research/textMethods2029/cards.js";
import Palace from "./Palace.jsx";
import FromBook from "./FromBook.jsx";
import HallKeep2029 from "../HallKeep2029.jsx";
import HallRow2029 from "../HallRow2029.jsx";
import { viewThing } from "./kept.js";
import { useHallArrival } from "../useHallFocus.js";
import { useAuth } from "../../../lib/AuthContext.jsx";
import { Findings, Journey, JourneyDesk } from "./Pass.jsx";
import Topic from "./Topic.jsx";
import Entrance from "./Entrance.jsx";
import One, { Ways } from "./One.jsx";
import { spaceAt, stopOf } from "./spaces.js";
import EXPERIMENTS from "../../../lib/research/textMethods2029/experiments.json";
import "./methods.css";
import "../writing.css";

function Waiting({ what }) { const [s, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(t); }, []); return <div className="mt-wait" role="status"><i aria-hidden="true" /><p>פותח את {what === "torah" ? "התורה" : what === "tanakh" ? "התנ״ך" : what}{s > 0 && `, ${s} שנ׳`}</p></div>; }
const TextChoice = ({ label = "באיזה טקסט", value, set, own = true }) => <label className="mt-field"><span>{label}</span><select value={value} onChange={e => set(e.target.value)}><option value="torah">התורה</option>{own && <option value="tanakh">התנ״ך כולו</option>}{SHELVES.map(([name, list]) => <optgroup key={name} label={name}>{list.map(t => <option key={t} value={t}>{t}</option>)}</optgroup>)}{own && <option value="own">טקסט שאדביק</option>}</select></label>;
const Mark = ({ state }) => <i className="mt-mark" data-state={state} aria-hidden="true" />;

function Lab({ method, q, put, start, torah, own, setOwn, tell }) {
  const id = q.t || "torah", { text, failed } = useText(id, own), mine = id === "own" && <label className="mt-own"><span>הדביקו טקסט בעברית, ושורה ריקה בין קטע לקטע. הוא נשאר אצלכם, ולא נשלח ולא נשמר.</span><span className="write337"><textarea dir="rtl" rows={5} value={own} placeholder="הדביקו או כתבו כאן" onChange={e => setOwn(e.target.value.slice(0, 60000))} /></span></label>, second = useText(method.id === "compare" ? q.t2 || id : null, own);
  return <>
    <div className="mt-try"><div><span>כמו בספר</span>{method.book.map(([title, p]) => <button type="button" className="r29-btn is-quiet" key={title} onClick={() => start(p)}>{title}</button>)}</div><div><span>דוגמאות חדשות</span>{method.fresh.map(([title, p]) => <button type="button" className="r29-btn is-quiet" key={title} onClick={() => start(p)}>{title}</button>)}</div></div>
    {mine}{failed ? <p>הטקסט לא נטען. בחרו אותו שוב.</p> : id === "own" && !text ? <div className="mt-inputs"><TextChoice value="own" set={t => put({ t, s: "", x: "", b: "", t2: "", s2: "", refs: "" })} /></div> : text ? <Run key={method.id} {...{ method, text, other: second.text, q, put, torah, tell }} /> : <Waiting what={id} />}
  </>;
}
function Run({ method, text, other, q, put, torah, tell }) {
  const { inputs, run, body } = RUNS[method.id]({ text, other, q, put, Text: TextChoice }), [said, say] = useState(""), scope = method.id === "column" || method.id === "building" || method.id === "nth" ? M.scopeOf(text) : scopeFrom(text, q.s || (["vocabulary", "absence", "formula", "census", "compare", "span"].includes(method.id) ? "p0" : "torah"));
  const line = run ? M.trace(`${method.title} (עמ׳ ${method.page})`, text, scope.title, run.note, run.n !== undefined ? M.fmt(run.n) : run.big) : "";
  // The row at the top of the page keeps this result. A text that was pasted here stays on the page, so nothing of it is handed on.
  useEffect(() => { tell(run && ![q.t, q.t2].includes("own") ? { title: method.title, say: run.say, result: run.n ?? run.big ?? null, check: run.check, corpus: text.title, scope: scope.title } : null); return () => tell(null); }, [line, run?.say, q.t2]); // eslint-disable-line
  const copy = () => navigator.clipboard?.writeText(line).then(() => say("הועתק"), () => say("סמנו והעתיקו ידנית"));
  return <>
    <div className="mt-inputs"><TextChoice value={q.t || "torah"} set={t => put({ t, s: "", x: "", b: "", t2: "", s2: "", refs: "" })} />{inputs}</div>
    <div className="mt-out" aria-live="polite">{run && <p className="mt-big" data-long={String(run.big || "").length > 9 || undefined}><b>{run.n !== undefined ? M.fmt(run.n) : run.big}</b><span>{run.what}</span></p>}
      {run && <p className="mt-verdict" data-strength={run.strength}>{run.check}</p>}{body}{run && <p className="mt-not"><b>לזכור: </b>{run.not}</p>}</div>
    {run && <><Uses key={method.id} {...{ method, run, text, scope, q, line, torah }} />
      <div className="mt-trace"><h2>לשחזור</h2><p>{line.replace(/יהוה/g, "ידו״ד")}</p><div><button type="button" className="r29-btn is-quiet" onClick={copy}>העתק</button><span role="status">{said}</span></div></div></>}
  </>;
}
const Study = ({ method }) => { const tests = EXPERIMENTS.rows.filter(r => r.method === method.id), card = CARDS.find(c => c.key.endsWith(`:${method.id}`)); return <section className="mt-study" aria-labelledby="mt-study"><h2 id="mt-study">כרטיס השיטה</h2>
  <dl><div><dt>הגדרה</dt><dd>{card.define}</dd></div><div><dt>המקור</dt><dd>{card.source.did} <small>אהבת תורה, עמ׳ {card.source.pages}</small></dd></div><div><dt>מה מכניסים</dt><dd>{card.input}</dd></div><div><dt>השלבים</dt><dd><ol>{card.steps.map(s => <li key={s}>{s}</li>)}</ol></dd></div><div><dt>מה מקבלים</dt><dd>{card.output}</dd></div><div><dt>הביקורת</dt><dd>{card.control}</dd></div><div><dt>המגבלה</dt><dd>{card.limit}</dd></div><div><dt>מה כבר קיים</dt><dd>{card.parallel}</dd></div><div><dt>מצב</dt><dd>מועמדת למחקר, גרסה {card.version}. אינה כלל ואינה שיטת גימטריה. {card.home}</dd></div></dl>
  {tests.length > 0 && <><h3>ניסויים על דוגמאות שאינן של המחבר</h3><ul>{tests.map(t => <li key={t.title}><Mark state={t.verdict} /><div><b>{t.title}</b><p>{t.found}</p>{t.chance && <small>{t.chance}</small>}</div></li>)}</ul></>}</section>; };

// What a reader left behind on the way out: how far each address was read, and the journey that was being built.
const LEFT = { who: null, at: new Map(), journey: [] };
// What one account left here is never shown to the next one that opens the Hall in the same tab.
const leftOf = who => { if (LEFT.who !== who) { LEFT.who = who; LEFT.at.clear(); LEFT.journey = []; } return LEFT; };
/** @param {{ id: string, title: string, View: Function }[]} extra views that only the workshop has (the recorded researches and the rows that wait for approval). */
export default function MethodsLab2029({ extra = [] }) {
  const go = useNavigate(), { key, state, search } = useLocation(), light = useThemePreset(), kind = useNavigationType(), sheet = useRef(null), views = [...VIEWS, ...extra.map(x => [x.id, x.title])], here = Object.fromEntries(new URLSearchParams(search)), q = { ...here }, method = METHODS.find(m => m.id === q.m) || METHODS.find(m => m.id === "absence"), [own, setOwn] = useState(""), [ran, tell] = useState(null), torah = useText("torah").text, lab = useRef(null), jump = useRef(false), view = views.some(([id]) => id === q.v) ? q.v : q.m ? "cards" : "one", [journey, setJourney] = useState(leftOf(useAuth().user?.id || "guest").journey), desk = useMemo(() => ({ open, journey, setJourney }), [journey]);
  // A research that arrives from another room stands here on its own subject. A first visit is an empty line.
  const { held } = useHallArrival(), empty = !Object.keys(here).some(k => k !== "lab");
  useEffect(() => { const q = held?.word || held?.value; if (empty && q && String(q).length <= 90) go(to("methods", `v=one&q=${encodeURIComponent(q)}`), { replace: true, state }); }, [empty]); // eslint-disable-line
  if (!q.m || !Object.keys(q).some(k => !["m", "lab"].includes(k))) Object.assign(q, first(method));
  const board = (more, how = {}) => { const next = new URLSearchParams({ v: "palace", ...Object.fromEntries(["on", "w", "x", "r", "at", "p", "k", "f"].map(k => [k, more[k] ?? (view === "palace" ? new URLSearchParams(search).get(k) : "") ?? ""]).filter(([, v]) => v)) }); go(to("methods", next.toString()), { replace: !how.push, preventScrollReset: true }); };
  const write = (next, how = { replace: true }) => go(to("methods", new URLSearchParams(Object.entries(next).filter(([k, v]) => k !== "lab" && v !== undefined && (v !== "" || k === "w"))).toString()), how);
  const put = more => write({ ...q, m: method.id, ...more }), start = p => (p.go ? go(to("museum", p.go)) : write({ m: method.id, ...p, ...(p.refs && { refs: "1" }) }));
  useEffect(() => { if (jump.current) { jump.current = false; lab.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }, [key, method.id]);
  useEffect(() => { LEFT.journey = journey; }, [journey]);
  // Coming back lands on the exact line. The texts of a view arrive a moment later, so the place waits until the page is long enough.
  useEffect(() => { const top = LEFT.at.get(search); if (!top || (kind !== "POP" && !state?.returned)) return undefined; const began = Date.now(); let frame; const land = () => { if (!sheet.current) return; if (document.documentElement.scrollHeight - window.innerHeight >= top) window.scrollTo({ top, behavior: "instant" }); else if (Date.now() - began < 6000) frame = requestAnimationFrame(land); }; land(); return () => cancelAnimationFrame(frame); }, []); // eslint-disable-line
  useEffect(() => { const on = () => { if (sheet.current) LEFT.at.set(search, window.scrollY); }; window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on); }, [search]);
  // A view that holds something to keep has the row of actions; a view that only shows a list shares from the line of the way, with no line of its own.
  const rowed = !["walk", "one"].includes(view) && (view !== "palace" || placeOf(here.at) < 0), kept = rowed ? viewThing({ view, here, ran }) : null, bare = rowed && !kept?.thing && !kept?.value, rowName = (view === "palace" && here.w) || here.q || (here.m && method.title) || views.find(([id]) => id === view)?.[1];
  return <JourneyDesk.Provider value={desk}><section className="hm mt" dir="rtl" data-light={light} style={royalRoomVars(resolve2029Palette(light))} aria-labelledby="hm-name"><header className="hm-top"><nav aria-label="הדרך לכאן"><Link to="/heichal">היכל המחקר</Link><span aria-hidden="true">/</span>{view === "cards" ? <Link to="/heichal?room=trials">שיטות ניסיוניות</Link> : <Link to="/heichal?wing=labs">מעבדות המחקר</Link>}{bare && <HallRow2029 title={`${rowName || "מעבדת הגילוי"} · היכל המחקר`} />}</nav><h1 id="hm-name">מעבדת הגילוי</h1>{!["walk", "one"].includes(view) && <>{view !== "palace" && <p>נותנים נושא, ושואלים עליו ב־16 שיטות ניסיוניות מתוך הספר ״אהבת תורה״.</p>}{!bare && rowed && <HallKeep2029 {...kept} title={`${rowName || "מעבדת הגילוי"} · היכל המחקר`} />}</>}
      {(view === "one" || (view === "walk" && here.walk !== undefined)) && <Ways way={view} turn={way => { const at = way === "walk" ? { v: "walk", q: here.q, walk: String(here.q ? stopOf(here.in) : 1) } : { v: "one", q: here.q, in: spaceAt(here.walk) }; go(to("methods", new URLSearchParams(Object.entries(at).filter(([, v]) => v)).toString()), { preventScrollReset: true }); }} />}</header>
    <div className="hm-sheet" data-view={view} ref={sheet}>
      {view === "walk" && <Entrance search={search} open={open} light={light} />}
      {view === "one" && <One search={search} open={open} light={light} />}
      {["walk", "one"].includes(view) ? <More q={here.q} extra={extra} /> : <nav className="mu-tabs pa-tabs" aria-label="חלקי המעבדה">{[...TABS, ...extra.map(x => [x.id, x.title])].map(([id, title]) => <button key={id} type="button" aria-pressed={view === id || (id === "one" && view === "walk")} onClick={() => go(to("methods", id === "one" ? "" : `v=${id}`))}>{title}</button>)}</nav>}
      {view === "topic" && <Topic search={search} open={open} />}
      {view === "palace" && <Palace q={Object.fromEntries(new URLSearchParams(search))} put={board} open={open} light={light} />}
      {view === "findings" && <Findings />}
      {extra.filter(x => x.id === view).map(({ id, View }) => <View key={id} q={q} open={open} put={(r, n) => go(to("methods", `v=${id}&r=${r}${n ? `&n=${n}` : ""}`), { replace: true, preventScrollReset: true })} />)}
      {view === "cards" && <><nav className="mt-methods mt-sides" aria-label="השיטות"><p>כל שיטה כאן היא מועמדת לבדיקה, ואינה כלל של האתר. בחרו שיטה, תנו לה נושא, וראו מה יוצא ומה היה יוצא סתם כך.</p>{SIDES.map(side => <section key={side.id} aria-labelledby={`mt-side-${side.id}`}><h2 id={`mt-side-${side.id}`}>{side.title}</h2><p>{side.say}</p>{side.groups.map(([name, ids]) => <div key={name}><h3>{name}</h3><div>{ids.map(id => { const m = METHODS.find(x => x.id === id); return <button key={id} type="button" className="r29-btn is-quiet" aria-pressed={id === method.id} title={m.ask} onClick={() => { jump.current = true; write({ m: id, ...first(m) }); }}><Mark state={m.state} /><b>{m.title}<span className="mt-hide">, {STATES[m.state]}</span></b><small>{m.ask}</small><i>עמ׳ {m.sheet}</i></button>; })}</div></div>)}{side.id === "text" && <p className="mt-doors"><Link to="/heichal?lab=tanakh">חיפוש בתנ״ך</Link><Link to={to("methods", "v=palace")}>ארמון 929</Link><Link to={to("museum")}>מוזיאון הספר</Link></p>}</section>)}
        <ul className="mt-key">{Object.entries(STATES).map(([k, t]) => <li key={k}><Mark state={k} />{t}</li>)}</ul></nav>
      <section className="mt-lab" aria-labelledby="mt-name" ref={lab}><h2 id="mt-name">{method.title}</h2><p className="mt-ask">{method.ask}</p><p className="mt-from"><FromBook id={method.id} /></p>
        <Lab {...{ method, q, put, start, torah, own, setOwn, tell }} /></section>
      <Study method={method} />
      <section className="mt-else"><h2>דרכים נוספות בספר, שלא הפכו למעבדה</h2><ul>{ELSEWHERE.map(([title, page, line, where]) => <li key={title}><b>{title}</b> <small>עמ׳ {page}</small><p>{line}{where && <> <Link to={to("museum", where)}>פתחו</Link></>}</p></li>)}</ul></section></>}
      <Journey />
    </div></section></JourneyDesk.Provider>;
}
// Under the research itself the other parts of the laboratory are doors that say what is behind them. A line of tabs there looked like a page with nothing in it.
// A subject of one word goes with the reader into the palace.
function More({ q = "", extra }) {
  const word = /^[א-ת]{2,14}$/.test(q) ? q : "";
  return <nav className="lab-more" aria-labelledby="lab-more"><h2 id="lab-more">עוד במעבדת הגילוי</h2><ul>{[["palace", "ארמון 929", word ? `באילו פרקים בתנ״ך כתובה המילה ״${word}״` : "כותבים מילה, והפרקים שבהם היא כתובה נדלקים", word && { w: word, on: "word" }], ["cards", "16 השיטות", "כל שיטה מן הספר ״אהבת תורה״, עם דוגמה שאפשר לשנות"], ["findings", "מה נמצא", "התוצאות של השיטות האלה, וגם מה שלא עמד בבדיקה"], ...extra.map(x => [x.id, x.title, ""])].map(([v, title, say, more]) => <li key={v}><Link to={to("methods", new URLSearchParams({ v, ...more }).toString())}><b>{title}</b><small>{say}</small></Link></li>)}</ul></nav>;
}
const TABS = [["one", "המחקר"], ["palace", "הארמון"], ["cards", "16 שיטות"], ["findings", "מה נמצא"]], VIEWS = [...TABS, ["walk"], ["topic"]];
const first = m => { const p = m.fresh[0][1]; return { ...p }; };
