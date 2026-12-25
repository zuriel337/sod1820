// The palace of 929 windows: a window for every chapter of the Tanakh, a storey for each of its three parts, a tower for each book. A method lights the
// chapters where it has something to say; two methods together show where they meet, and how often as many would meet by chance.
import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { to } from "./address.js";
import { useLiveLocks } from "../../../lib/featureState.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import FromBook from "./FromBook.jsx";
import { Clock, Picker } from "./parts.jsx";
import { Actions } from "./Pass.jsx";
import { labHref, roomOpen } from "../royal20/destinations.js";
import { BOOKS, LIGHTS, cleanLights, SIZE, chapterOf, chaptersOf, lightsOf, meeting, nameOf, placeOf, plan, research, waysOf } from "../../../lib/research/textMethods2029/palace.js";
const Scene = lazy(() => import("./PalaceScene.jsx")), Chamber = lazy(() => import("./Chamber.jsx")), hide = t => String(t).replace(/יהוה/g, "ידו״ד");
export { Clock };
export const NAKH = BOOKS.filter(b => b.wing).map(b => b.title);

const pane = ([x, y], k = 1) => { const w = .3 * k, h = .4 * k; return `M${(x - w).toFixed(2)} ${(y + h).toFixed(2)}V${(y - h + w).toFixed(2)}A${w} ${w} 0 0 1 ${(x + w).toFixed(2)} ${(y - h + w).toFixed(2)}V${(y + h).toFixed(2)}Z`; };
const wall = t => { const l = t.right - t.cols - .22, r = t.right + .22, m = (l + r) / 2, b = t.top + t.high + .5, a = t.top - .25, rise = Math.min(1.5, .75 + t.cols * .12); return `M${l} ${b}V${a}C${l} ${a - rise * .6} ${m - (m - l) * .35} ${a - rise * .72} ${m} ${a - rise}C${m + (r - m) * .35} ${a - rise * .72} ${r} ${a - rise * .6} ${r} ${a}V${b}ZM${m} ${a - rise}V${a - rise - .45}`; };

/** Four strengths of light, by how dense the word is in the chapter beside the densest one. */
const strengthOf = (heat, top) => (heat > top * .5 ? 4 : heat > top * .25 ? 3 : heat > top * .1 ? 2 : 1);
export function Front({ lit, both, at, pick, wide, heat = null, shown = null }) {
  const p = useMemo(() => plan(wide), [wide]), ref = useRef(null), dark = useMemo(() => p.spots.map((s, i) => (lit.has(i) ? "" : pane(s, .8))).join(""), [p, lit]);
  const near = e => { const box = ref.current.getBoundingClientRect(), k = p.W / box.width, x = (e.clientX - box.left) * k, y = (e.clientY - box.top) * k, reach = Math.max(1, 24 * k); let best = null, far = reach; const look = list => { for (const i of list) { const d = Math.hypot(p.spots[i][0] - x, p.spots[i][1] - y); if (d < far) { far = d; best = i; } } }; look(lit); if (best === null) { far = .9; look(p.spots.keys()); } if (best !== null) pick(best); };
  const spot = at >= 0 ? p.spots[at] : null, top = heat?.size ? Math.max(...heat.values()) : 0, by = heat?.size ? [1, 2, 3, 4].map(k => [k, [...lit].filter(i => strengthOf(heat.get(i) || 0, top) === k)]) : null;
  return <div className="pa-front" style={{ aspectRatio: `${p.W} / ${p.H}` }}>
    <svg ref={ref} style={{ "--u": (wide ? 1040 : 358) / p.W }} viewBox={`0 0 ${p.W} ${p.H}`} onClick={near} role="img" aria-label={`929 פרקי התנ״ך כחלונות בארמון. ${lit.size} מוארים. הרשימה שמתחת פותחת כל אחד מהם.`}>
      <defs><radialGradient id="pa-halo"><stop offset="0" stopColor="var(--g-gold)" stopOpacity=".75" /><stop offset=".45" stopColor="var(--g-gold)" stopOpacity=".22" /><stop offset="1" stopColor="var(--g-gold)" stopOpacity="0" /></radialGradient></defs>
      {p.wings.map(w => <g key={w.name}><path className="pa-wall" d={w.towers.map(wall).join("")} /><path className="pa-base" d={`M${p.W - w.x - w.width - .5} ${w.base + .16}H${p.W - w.x + .5}`} />{wide && w.towers.filter(t => t.title.length * .5 < t.cols + .6).map(t => <text key={t.b} x={t.right - t.cols / 2} y={w.base + 1.25}>{t.title}</text>)}</g>)}
      <path className="pa-dark" d={dark} />
      {[...both, ...(by?.[3][1] || [])].map(i => <circle key={i} cx={p.spots[i][0]} cy={p.spots[i][1]} r="2" fill="url(#pa-halo)" />)}
      {by ? by.map(([k, list]) => <path key={k} className="pa-lit" data-heat={k} d={list.map(i => pane(p.spots[i], .85 + k * .1)).join("")} />) : <path className="pa-lit" d={[...lit].filter(i => !both.has(i)).map(i => pane(p.spots[i])).join("")} />}<path className="pa-both" d={[...both].map(i => pane(p.spots[i], 1.25)).join("")} />
      {shown?.size > 0 && <path className="pa-shown" d={[...shown].map(i => pane(p.spots[i], 1.45)).join("")} />}
      {spot && <path className="pa-at" d={pane(spot, 1.75)} />}</svg>
    {p.wings.map(w => <span key={w.name} className="pa-wing" style={{ insetBlockStart: `${(w.y - (wide ? .6 : 1.2)) / p.H * 100}%` }}>{w.name}</span>)}
  </div>;
}
export function useWide() { const q = "(min-width: 720px)", [wide, set] = useState(() => window.matchMedia(q).matches); useEffect(() => { const m = window.matchMedia(q), on = () => set(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []); return wide; }

/** The whole Tanakh, opened once, with the stage and the seconds in sight. */
function useTanakh(open, wanted) {
  const [state, set] = useState({ step: 0 }), started = useRef(false);
  useEffect(() => { if (!wanted || started.current) return; started.current = true; (async () => { try { const texts = [await open("torah")]; set({ step: 1 }); for (const t of NAKH) { texts.push(await open(t)); if (["מלכים ב", "מלאכי"].includes(t)) set({ step: t === "מלאכי" ? 3 : 2 }); } set({ step: 4, tanakh: chaptersOf(texts) }); } catch { started.current = false; set({ step: 0, failed: true }); } })(); }, [wanted, open]);
  return state;
}
const STEP = ["פותח את התורה", "פותח את הנביאים הראשונים", "פותח את הנביאים האחרונים", "פותח את הכתובים"];
const TRY = ["חרב", "מנוחה", "ענן", "שלום", "אור"];

export default function Palace({ q, put, open, light }) {
  const locks = useLiveLocks(), wide = useWide(), on = (q.on ?? "odd,steps").split(",").filter(id => id === "word" || lightsOf(id).size), word = q.w || "", [typed, type] = useState(word), out = q.x ? q.x.split("_") : [], { tanakh, step, failed } = useTanakh(open, Boolean(word)), [tried, count] = useState(() => new Set()), [deep, setDeep] = useState(false), [more, setMore] = useState(false);
  const topic = useMemo(() => (tanakh && word ? research(tanakh, word, q.r || "prefixed", out) : null), [tanakh, word, q.r, q.x]), sets = useMemo(() => on.map(id => [id, id === "word" ? new Map([...(topic?.counts.keys() || [])].map(i => [i, topic.light.get(i) || { says: [`״${hide(word)}״ כתובה כאן ${topic.counts.get(i) === 1 ? "פעם אחת" : `${fmt(topic.counts.get(i))} פעמים`}.`] }])) : lightsOf(id)]).filter(([id]) => id !== "word" || word), [on.join(), topic, word]);
  useEffect(() => type(word), [word]);
  const lit = useMemo(() => new Set(sets.flatMap(([, m]) => [...m.keys()])), [sets]), met = useMemo(() => (sets.length > 1 && sets.every(([, m]) => m.size) ? meeting(sets.map(([, m]) => [...m.keys()])) : null), [sets]), both = useMemo(() => new Set(met?.where || []), [met]);
  useEffect(() => { if (met && word) count(old => (old.has(word) ? old : new Set(old).add(word))); }, [met, word]);
  const list = [...(met ? both : lit)].sort((a, b) => a - b), at = q.at ? placeOf(q.at) : -1, here = at >= 0 ? sets.map(([id, m]) => [id, m.get(at)]).filter(([, x]) => x) : [], ways = waysOf(sets.filter(([id]) => id !== "word").length, sets.some(([id]) => id === "word") ? tried.size : 0), sure = met ? Math.min(1, met.p * ways) : 1, more1 = met && both.size > met.usual, percent = p => (p < .001 ? "פחות מ־0.1%" : `${(p * 100).toFixed(1)}%`);
  const calm = useMemo(() => (met && more1 && sure <= .05 ? Math.min(1, meeting(sets.map(([id, m]) => (id === "word" ? [...m.keys()] : cleanLights(id)))).p * ways) : 0), [met, sure]), stands = more1 && sure <= .05 && calm <= .05;
  const toggle = id => { const next = on.includes(id) ? on.filter(x => x !== id) : [...on, id].slice(-3); put({ on: next.join(",") || "none", at: "" }); }, pick = i => put({ at: chapterOf(i).name, p: "", k: "" }, { push: true }), ask = w => { const clean = String(w).replace(/[^א-ת]/g, ""); if (clean.length > 1) put({ w: clean, x: "", at: "", f: "", p: "", k: "", on: "word" }); };
  // The word alone lights every chapter it is written in, brighter where it is denser. With a method beside it, the two are held against each other.
  const alone = on.length === 1 && on[0] === "word" && topic?.total > 0, windows = useMemo(() => (alone ? new Set(topic.counts.keys()) : lit), [alone, topic, lit]), heat = alone ? topic.heat : null, seen = topic?.found.find(f => f.id === q.f), shown = useMemo(() => new Set(seen?.span ? Array.from({ length: seen.span[1] - seen.span[0] + 1 }, (_, i) => seen.span[0] + i) : seen?.places || []), [seen]);
  const room = useRef(null), before = useRef(at); useEffect(() => { if (before.current === at) return; const enters = before.current < 0 || at < 0; before.current = at; if (enters) room.current?.scrollIntoView({ block: "start", behavior: "auto" }); }, [at]);
  const form = key => put({ x: (out.includes(key) ? out.filter(k => k !== key) : [...out, key]).join("_"), at: "" }), ordered = alone ? [...topic.counts.keys()].sort((a, b) => topic.heat.get(b) - topic.heat.get(a)) : list, short = ordered.slice(0, more ? 929 : 12);
  const about = here.length > 0 && <section className="pa-room" aria-labelledby="pa-at"><h3 id="pa-at">מה השיטות רואות בפרק הזה</h3><ul>{here.map(([id, x]) => <li key={id}><b>{nameOf(id)}</b><FromBook id={id === "word" ? "sieve" : id} short />{x.says.map(s => <p key={s}>{s}</p>)}<Actions title={`${nameOf(id)} ב${chapterOf(at).name}`} say={x.says[0]} go={x.go} place={chapterOf(at).name} level="exact" /></li>)}</ul></section>;
  if (at >= 0) return <div className="pa-in" ref={room}><Suspense fallback={<Clock>פותח את {chapterOf(at).name}</Clock>}><Chamber {...{ at, light, address: q, term: word, rule: q.r || "prefixed", verse: Number(q.p || 0) - 1, word: Number(q.k || 0) - 1, move: more => put(more, { push: true }) }}>{about}</Chamber></Suspense></div>;
  return <>
    <section className="pa" aria-labelledby="pa-name" ref={room}><h2 id="pa-name">התנ״ך, ארמון של 929 חלונות</h2><p className="mt-ask">חלון לכל פרק. כתבו מילה, והפרקים שבהם היא כתובה יידלקו. לחיצה על חלון פותחת את הפרק.</p>
      <form className="pa-ask" onSubmit={e => { e.preventDefault(); ask(typed); }}><label><span className="mt-hide">מילה לחיפוש בתנ״ך</span><span className="write337"><input value={typed} onChange={e => type(e.target.value)} maxLength={14} dir="rtl" enterKeyHint="search" placeholder="הקישו כאן מילה" /></span></label><button type="submit" className="r29-btn is-primary">להאיר</button></form>
      <div className="pa-try"><span>למשל</span>{TRY.map(w => <button key={w} type="button" onClick={() => ask(w)}>{w}</button>)}</div>
      <Picker at={-1} pick={pick} />
      {word && !topic && (failed ? <p className="pa-wait" role="alert">הטקסט לא נטען. <button type="button" onClick={() => put({ w: "", on: "odd,steps" })}>חזרה</button></p> : <Clock key={step}>{step < 4 ? `${STEP[step]}, שלב ${step + 1} מתוך 4` : "מחפש בכל השיטות"}</Clock>)}
      {deep ? <Suspense fallback={<Clock>בונה את הארמון</Clock>}><Scene {...{ light, lit: windows, both, at, pick, heat, shown }} /></Suspense> : <Front {...{ lit: windows, both, at, pick, wide, heat, shown }} />}
      <button className="pa-deep" type="button" aria-pressed={deep} onClick={() => setDeep(!deep)}>{deep ? "חזרה לציור" : "הארמון בתלת־ממד"}</button>
      <div className="pa-lights" role="group" aria-label="שיטות שמאירות"><p>המנורות: שיטות מתוך הספר אהבת תורה. הדליקו אחת, או שתיים כדי לראות איפה הן נפגשות.</p>{LIGHTS.map(([id, title, says]) => <button key={id} type="button" className="r29-btn is-quiet" aria-pressed={on.includes(id)} title={says} onClick={() => toggle(id)}>{title}<small>{lightsOf(id).size}</small></button>)}{word && <button type="button" className="r29-btn is-quiet" aria-pressed={on.includes("word")} onClick={() => toggle("word")}>״{hide(word)}״{topic && <small>{fmt(topic.counts.size)}</small>}</button>}</div>
      <div className="pa-say" aria-live="polite">{met ? <><p className="pa-sum"><b>{both.size}</b><span>{both.size === 1 ? "פרק אחד שבו נפגשות" : "פרקים שבהם נפגשות"} {sets.map(([id]) => (id === "word" ? `״${hide(word)}״` : nameOf(id))).join(" ו")}. במקרה: {met.usual}.</span></p>
        <p className="mt-verdict" data-strength={stands ? "beyond" : "usual"}>{more1 && sure <= .05 && !stands ? `תלוי בקריאה. בנוסח הקנוני זה יותר מן המקרה גם אחרי תיקון (${percent(sure)}), אבל בלי סימני פרשה וכפלי קרי וכתיב לא: ${percent(calm)}. לכן זה רמז ולא ממצא.` : stands ? `יותר מן המקרה, גם אחרי תיקון על ${fmt(ways)} הצירופים האפשריים: ${percent(sure)}.` : more1 && met.p <= .05 ? `רמז, לא ממצא. לבדו זה קורה ב־${percent(met.p)} מן הפעמים, אבל היו ${fmt(ways)} צירופים לבחור מהם. אחרי תיקון: ${percent(sure)}.` : `לא יותר מן המקרה. כך יוצא ב־${percent(met.p)} מן הפעמים.`}</p></> : alone ? <p className="pa-sum"><b>{fmt(topic.total)}</b><span>{topic.total === 1 ? "פעם אחת" : "פעמים"} ב־{fmt(windows.size)} {windows.size === 1 ? "פרק" : "פרקים"}. ככל שהחלון בהיר יותר, ״{hide(word)}״ צפופה בו יותר.</span></p> : <p className="pa-sum"><b>{lit.size}</b><span>{lit.size ? `פרקים מוארים. ${sets.map(([id]) => (id === "word" ? (topic?.dense ? "כאן המילה מרוכזת" : "כאן המילה כתובה") : LIGHTS.find(l => l[0] === id)[2])).join(" ו")}.` : "בחרו שיטה כדי להאיר."}</span></p>}</div>
    </section>
    {ordered.length > 0 && <nav className="pa-list" aria-label="הפרקים המוארים"><h2>{met ? "כל המפגשים" : alone ? "הפרקים, מן הצפוף אל הדליל" : "כל הפרקים המוארים"}</h2><div>{short.map(i => <button key={i} type="button" className="r29-btn is-quiet" aria-pressed={i === at} onClick={() => pick(i)}>{chapterOf(i).name}{alone && <small>{topic.counts.get(i)}</small>}</button>)}{ordered.length > short.length && <button type="button" className="r29-btn is-quiet pa-more" onClick={() => setMore(true)}>עוד {fmt(ordered.length - short.length)}</button>}</div></nav>}
    {topic && <section className="pa-topic" aria-labelledby="pa-word"><h2 id="pa-word">״{hide(word)}״ בשיטות של אהבת תורה</h2>
      {topic.caught?.length > 1 && <div className="mt-forms" role="group" aria-label="צורות שנתפסו. לחיצה מוציאה">{topic.caught.slice(0, 12).map(([f, k]) => <button key={f} type="button" className="r29-btn is-quiet" aria-pressed={!out.includes(f)} onClick={() => form(f)}>{hide(f)} <b>{fmt(k)}</b></button>)}</div>}
      {topic.found.length ? <ul>{topic.found.map(f => <li key={f.id} data-strength={f.strength}><h3>{f.title}</h3><FromBook id={f.id} short /><p>{f.say}</p><small>{f.check}</small>{f.places.length > 0 && <button type="button" className="r29-btn is-quiet pa-show" aria-pressed={q.f === f.id} onClick={() => { put({ f: q.f === f.id ? "" : f.id }); if (q.f !== f.id) room.current?.scrollIntoView({ block: "center", behavior: "auto" }); }}>{q.f === f.id ? "מסומן בארמון" : "לראות בארמון"}</button>}{f.go && <Actions title={`${f.title}: ״${hide(word)}״`} say={f.say} go={f.go} place={f.places.length ? chapterOf(f.places[0]).name : ""} number={f.id === "sieve" ? topic.total : 0} word={word} level={f.strength === "beyond" ? "stands" : f.strength === "usual" ? "nothing" : "exact"} />}</li>)}</ul> : <p>המילה לא כתובה בתנ״ך בצורה הזאת.</p>}</section>}
    <p className="pa-foot"><Link to={to("methods", "v=findings")}>כל מה שנמצא עד עכשיו, וגם מה שלא</Link>{roomOpen("tanakh", locks) && <Link to={labHref("tanakh", "/heichal")}>חיפוש לפי ערך או טווח פסוקים</Link>}</p>
  </>;
}
