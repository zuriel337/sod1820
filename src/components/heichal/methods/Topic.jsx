// A free subject: what it is, which of the sixteen methods can ask about it, how they are joined, what came out and how it was checked.
// The research itself runs through the one executor (textMethods2029/executor.js) as a capability of the product's research composer.
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { LIGHTS, chapterOf } from "../../../lib/research/textMethods2029/palace.js";
import { GROUPS } from "../../../lib/research/textMethods2029/study.js";
import { KIND, LEADS, TANAKH, addressOf, first, met, offers, readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { STANDING, STATES } from "../../../lib/research/textMethods2029/verify.js";
import { askedOf, cameOf, name } from "../../../lib/research/textMethods2029/words.js";
import { to } from "./address.js";
import { Clock, Front, useWide } from "./Palace.jsx";
import FromBook from "./FromBook.jsx";
import { Actions } from "./Pass.jsx";
import { SHELVES, warm } from "./texts.js";
import { busyAt, nowDoing, useResearch } from "./useResearch.js";

const TRY = [["אור"], ["חרב", { ms: "absence,vocabulary,edges", lead: "column" }], ["ענן, אש"], ["תהלים קיט"], ["תהלים יד, תהלים נג"], ["כה אמר"], ["337"]], MARK = { pass: "M5 12.5L10 17L19 7.5", differs: "M7 7L17 17M17 7L7 17", none: "M8 12H16", waits: "M12 7V12.5L15.5 14.5" };
const plain = q => Object.fromEntries(Object.entries(q).filter(([, v]) => v)), percent = p => (p < .001 ? "פחות מ־0.1%" : `${(p * 100).toFixed(1)}%`), LEVEL = { stands: "candidate", hint: "candidate", fact: "exact", depends: "candidate", usual: "nothing", broken: "nothing" };

function Stages({ stages }) {
  return <details className="tp-check"><summary><ol aria-label="שלבי האימות">{stages.map(s => <li key={s.id} data-state={s.state}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" /><path d={MARK[s.state]} /></svg><span>{s.title}<span className="mt-hide">: {STATES[s.state]}</span></span></li>)}</ol><em>פירוט האימות</em></summary>
    <dl>{stages.map(s => <div key={s.id} data-state={s.state}><dt>{s.title}<small>{STATES[s.state]}</small></dt><dd>{s.say}</dd></div>)}</dl></details>;
}
function Result({ run, stages, standing, word }) {
  const came = cameOf(run), level = LEVEL[standing] || "exact", first = run.answer?.places?.list?.[0], place = Array.isArray(first) ? first[0] : first || run.answer?.from || run.answer?.place || run.args.passage || "";
  return <li className="tp-result" data-standing={standing}><p className="tp-asked">{askedOf(run)}</p><FromBook id={run.method} short /><h3>{came.head}</h3>{came.lines.length > 0 && <div className="tp-lines">{came.lines.map(l => <p key={l}>{l}</p>)}</div>}
    {standing && <p className="tp-standing"><b>{STANDING[standing]}</b></p>}{stages.length > 0 && <Stages stages={stages} />}
    {run.answer && <Actions title={askedOf(run)} say={came.head} go={addressOf(run)} place={place} word={run.args.word || word} number={run.tool === "count_word" ? run.answer.total : 0} level={level} />}</li>;
}

const NOTHING = {};
/** `part` puts one half of the research inside the one screen (One.jsx), which already holds the subject and its research (`state`). */
export default function Topic({ search, open, part = "", state: given }) {
  const place = part ? { v: "one", in: part } : { v: "topic" };
  const go = useNavigate(), wide = useWide(), address = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]), asked = address.q || "", [typed, type] = useState(asked), topic = useMemo(() => readTopic(typed), [typed]), text = address.t || TANAKH, rule = address.r || "prefixed";
  const [picked, pick] = useState(() => address.ms?.split(",") || null), [lead, setLead] = useState(address.lead || ""), mine = useResearch(given ? NOTHING : address, open), state = given || mine, list = useMemo(() => offers(topic, { text, rule }), [topic, text, rule]), chosen = (picked || first(topic)).filter(id => list.find(o => o.id === id)?.fits || (lead && list.find(o => o.id === id)?.lacks?.startsWith("צריך קטע")));
  const leads = Object.keys(LEADS).filter(id => list.find(o => o.id === id)?.fits), can = id => list.find(o => o.id === id).fits || (lead && list.find(o => o.id === id).lacks.startsWith("צריך קטע")), research = (more = {}) => go(to("methods", new URLSearchParams(plain({ ...place, q: typed.trim(), ms: chosen.join(","), lead, t: text === TANAKH ? "" : text, r: rule === "prefixed" ? "" : rule, l: address.l, ...more })).toString()), { preventScrollReset: true });
  useEffect(() => { type(asked); pick(address.ms?.split(",") || null); setLead(address.lead || ""); }, [asked, address.ms, address.lead]);
  useEffect(() => { warm(); }, []);
  const lights = (address.l || "").split(",").filter(id => LIGHTS.some(l => l[0] === id)), words = state.topic?.words.length > 0, map = useMemo(() => (state.step === "done" && state.tanakh && words ? met({ topic: state.topic, lights, tanakh: state.tanakh, rule }) : null), [state, address.l, rule]), runs = state.out?.trace?.runs || [], busy = busyAt(state), changed = picked && picked.join() !== (address.ms || first(topic).join()) || lead !== (address.lead || "");
  const tap = id => { if (can(id)) pick(chosen.includes(id) ? chosen.filter(x => x !== id) : [...chosen, id]); }, begin = t => { const [q, more = {}] = t; go(to("methods", new URLSearchParams({ ...place, q, ...more }).toString()), { preventScrollReset: true }); }, light = id => research({ q: asked, ms: address.ms, lead: address.lead, l: (lights.includes(id) ? lights.filter(x => x !== id) : [...lights, id].slice(-2)).join(",") });
  const at = map ? (map.alone ? [...map.lit] : map.where).sort((a, b) => a - b) : [], into = i => part === "chapters" ? go(to("methods", new URLSearchParams({ v: "palace", on: "word", w: state.topic.words[0], ...(rule === "exact" && { r: rule }), at: chapterOf(i).name }).toString())) : begin([`${state.topic.words.join(", ")}, ${chapterOf(i).name}`]);
  return <>
    {part !== "chapters" && <section className="tp" aria-label="השיטות לנושא">{!part && <h2>מה חוקרים?</h2>}
      {!part && <form className="tp-ask" role="search" onSubmit={e => { e.preventDefault(); if (topic.kind !== "none") research(); }}><label className="write337"><span className="mt-hide">נושא: מילה, ביטוי, פרק או מספר</span><input value={typed} onChange={e => { type(e.target.value); pick(null); }} maxLength={90} dir="rtl" enterKeyHint="search" placeholder="הקישו כאן מילה" /></label><button type="submit" className="r29-btn is-primary" disabled={topic.kind === "none" || !chosen.length || busy}>חקרו</button></form>}
      {!part && <div className="pa-try"><span>למשל</span>{TRY.map(t => <button key={t[0]} type="button" onClick={() => begin(t)}>{t[0]}</button>)}</div>}
      {!part && typed.trim() && <p className="tp-read" aria-live="polite"><b>{KIND[topic.kind]}</b>{[topic.words.map(w => `״${name(w)}״`).join(", "), topic.passages.join(" · "), topic.number ? fmt(topic.number) : ""].filter(Boolean).map(x => <span key={x}>{x}</span>)}{topic.dropped.length > 0 && <small>בלי: {topic.dropped.join(", ")}</small>}{topic.over.length > 0 && <small>עד שלוש מילים בבת אחת. נשארו בחוץ: {topic.over.join(", ")}</small>}</p>}
      {topic.kind !== "none" && <>
        <div className="mt-inputs"><label className="mt-field"><span>באיזה טקסט</span><select value={text} onChange={e => research({ q: asked || typed.trim(), t: e.target.value === TANAKH ? "" : e.target.value })}><option value={TANAKH}>התנ״ך כולו</option><option value="התורה">התורה</option>{SHELVES.map(([wing, books]) => <optgroup key={wing} label={wing}>{books.map(b => <option key={b} value={b}>{b}</option>)}</optgroup>)}</select></label>
          {topic.words.length > 0 && <label className="mt-field"><span>איך לחפש את המילה</span><select value={rule} onChange={e => research({ q: asked || typed.trim(), r: e.target.value === "exact" ? "exact" : "" })}><option value="prefixed">גם עם אותיות שימוש לפניה</option><option value="exact">רק בצורה הזאת</option></select></label>}
          {leads.length > 0 && <label className="mt-field"><span>איך לשלב</span><select value={lead} onChange={e => { setLead(e.target.value); if (e.target.value && !picked) pick(["absence", "vocabulary", "edges"]); if (!e.target.value) pick(null); }}><option value="">כל שיטה לבדה</option>{leads.map(id => <option key={id} value={id}>{list.find(o => o.id === id).title} מוצאת פרק, והשאר חוקרות אותו</option>)}</select></label>}</div>
        <div className="mt-methods tp-methods" role="group" aria-label="השיטות לנושא הזה">{GROUPS.map(([group, ids]) => <div key={group}><h2>{group}</h2><div>{ids.map(id => { const o = list.find(x => x.id === id), on = chosen.includes(id) || id === lead; return <button key={id} type="button" className="r29-btn is-quiet" aria-pressed={on} aria-disabled={!can(id) || undefined} title={can(id) ? o.question : o.lacks} onClick={() => tap(id)}>{o.title}</button>; })}</div></div>)}</div>
        <details className="tp-lacks"><summary>{list.filter(o => can(o.id)).length} מתוך 16 שיטות מתאימות לנושא</summary><ul>{list.filter(o => !can(o.id)).map(o => <li key={o.id}><b>{o.title}</b> {o.lacks}</li>)}</ul></details>
        {part && changed && <button type="button" className="r29-btn is-primary" disabled={!chosen.length || busy} onClick={() => research()}>להריץ את הבחירה הזאת</button>}</>}
    </section>}
    {busy && <Clock key={asked}>{nowDoing(state)}</Clock>}
    {!part && state.step === "failed" && <p className="pa-wait" role="alert">הטקסט לא נטען. <button type="button" onClick={() => go(0)}>נסו שוב</button></p>}
    {part !== "methods" && map && <section className="tp-map" aria-labelledby="tp-map"><h2 id="tp-map">{map.alone ? `״${state.topic.words.map(name).join("״, ״")}״ ב־929 פרקי התנ״ך` : `איפה ${map.sets.map(s => name(s.title)).join(" ו")} נפגשות`}</h2>
      <Front {...{ lit: map.lit, both: map.both, at: -1, pick: into, wide }} />
      {map.sets.some(s => !s.chapters.length) ? <p className="pa-sum"><span>{map.sets.filter(s => !s.chapters.length).map(s => name(s.title)).join(", ")} לא כתובה בתנ״ך.</span></p> : map.alone ? <p className="pa-sum"><b>{fmt(map.lit.size)}</b><span>{map.lit.size === 1 ? "פרק אחד שבו היא כתובה" : "פרקים שבהם היא כתובה"}. לחיצה על חלון חוקרת את הפרק.</span></p> : <><p className="pa-sum"><b>{fmt(map.where.length)}</b><span>{map.where.length === 1 ? "פרק אחד משותף" : "פרקים משותפים"}. במקרה: {fmt(map.usual)}.</span></p>
        <p className="mt-verdict" data-strength={map.more && map.sure <= .05 ? "beyond" : "usual"}>{map.more && map.sure <= .05 ? `יותר מן המקרה${map.ways > 1 ? `, גם אחרי תיקון על ${fmt(map.ways)} צירופים` : ""}: ${percent(map.sure)}. מילים מאותו נושא נוטות לבוא יחד, ולכן זה מראה איפה לקרוא.` : map.more && map.p <= .05 ? `לבדו זה נדיר (${percent(map.p)}), אבל יכולנו לבחור בין ${fmt(map.ways)} צירופים, ואחרי התיקון זה קורה ב־${percent(map.sure)} מן הפעמים. רמז ולא ממצא.` : `לא יותר מן המקרה. כך יוצא ב־${percent(map.p)} מן הפעמים.`}</p></>}
      {at.length > 0 && at.length <= 40 && <div className="tp-spots">{at.map(i => <button key={i} type="button" onClick={() => into(i)}>{chapterOf(i).name}</button>)}</div>}
      <div className="pa-lights" role="group" aria-label="להוסיף שיטה שמאירה פרקים"><span>לחבר עם</span>{LIGHTS.map(([id, title, says]) => <button key={id} type="button" className="r29-btn is-quiet" title={says} aria-pressed={lights.includes(id)} onClick={() => light(id)}>{title}</button>)}</div></section>}
    {part !== "chapters" && state.step === "done" && <section className="tp-out" aria-labelledby="tp-out"><h2 id="tp-out">{state.out.trace?.chapter ? `השרשרת הובילה אל ${state.out.trace.chapter}` : "מה יצא"}</h2>{runs.length ? <ol className={state.out.trace.lead ? "tp-chain" : undefined}>{runs.map((r, i) => <Result key={i} {...r} word={state.topic.words[0]} />)}</ol> : <p>{state.out.trace ? "אין שיטה שמתאימה לבחירה הזאת." : "אין כאן מילה, קטע או מספר לחקור."}</p>}
      <p className="mu-note">הנושא נקרא כמילים, כקטע או כמספר. לא מחובר כאן מודל שפה, וכל תוצאה חושבה עכשיו מן הנוסח הקנוני.</p></section>}
  </>;
}
