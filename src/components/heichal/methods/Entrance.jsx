// The walk through the one research: the hall and the gate of the approved walk, and behind the gate the subject that was asked, standing as bodies, one for
// each calculation space. The door is a picture. The walk (three.js) is read only when somebody walks in, and the words and the numbers stand beside it
// with or without 3D. The plain way (One.jsx) is the same structure without the walk, and the switch between them keeps the subject and the place.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveLocks } from "../../../lib/featureState.js";
import { detectWebGLSupport, prefersReducedMotion } from "../../../lib/spatial/gpuCapability.js";
import { hallOf } from "../../books2029/royal/walk/hallArt.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { chapterOf } from "../../../lib/research/textMethods2029/palace.js";
import { KIND, readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { resolve2029Palette } from "../../../lib/paletteTokens2029.js";
import { STANDING } from "../../../lib/research/textMethods2029/verify.js";
import { askedOf, cameOf, name } from "../../../lib/research/textMethods2029/words.js";
import { to } from "./address.js";
import Steps2029, { around } from "../Steps2029.jsx";
import Icon from "../../experience2029/NavigationIcon2029.jsx";
import Keep from "./Keep.jsx";
import HallRow2029 from "../HallRow2029.jsx";
import { Ask, Tries } from "./One.jsx";
import { Clock, useWide } from "./Palace.jsx";
import { LAST_STOP, PLACES, cipherHref, figureOf, openSpaces, primesLine, saidOf, spaceAt } from "./spaces.js";
import { warm } from "./texts.js";
import { busyAt, nowDoing, useResearch } from "./useResearch.js";

// Until a subject is given the room holds this one, computed like any other and called an example, so no station of the walk is empty.
const EXAMPLE = "אהבה";
function Live({ light, stop, apart, said, onStop, onReady, onFault }) {
  const host = useRef(null), walk = useRef(null), make = useRef(null), now = useRef({}); now.current = { stop, said, onStop, onReady, onFault };
  useEffect(() => { let on = true; import("./labBodies.js").then(({ createWalk, bodiesOf }) => { if (!on) return undefined; make.current = bodiesOf; const one = createWalk(host.current, { light, calm: prefersReducedMotion(), start: 0, ground: resolve2029Palette(light).royalGround, room: Promise.resolve(null), bodies: bodiesOf(now.current.said), onRest: n => on && n !== now.current.stop && now.current.onStop(n) }); walk.current = one; return one.ready.then(() => { if (!on) return; now.current.onReady(); const at = now.current.stop; one.go(at, at > 2); }); }).catch(() => on && now.current.onFault()); return () => { on = false; walk.current?.stop(); walk.current = null; }; }, [light]);
  useEffect(() => { walk.current?.go(stop); }, [stop]); useEffect(() => { walk.current?.setApart(apart ? 1 : 0); }, [apart, stop]); useEffect(() => { if (make.current) walk.current?.show(make.current(said)); }, [said]);
  return <div ref={host} className="en-live" aria-hidden="true" />;
}

export default function Entrance({ search, open, light }) {
  const go = useNavigate(), wide = useWide(), locks = useLiveLocks(), address = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]), asked = address.q || "", live = /^\d$/.test(address.walk || "") && Number(address.walk) <= LAST_STOP, stop = live ? Number(address.walk) : null, sample = live && !asked, shown = sample ? EXAMPLE : asked, topic = useMemo(() => readTopic(shown), [shown]), inside = useMemo(() => (sample && stop >= 2 ? { ...address, q: EXAMPLE } : address), [address, sample, stop]), state = useResearch(inside, open), said = useMemo(() => saidOf(state, topic, address.r), [state, topic, address.r]), [stage, setStage] = useState("still"), [apart, setApart] = useState(false), room = useRef(null), busy = busyAt(state), art = hallOf(light, wide), spaces = openSpaces(locks);
  const walk = (more, how) => { setApart(false); go(to("methods", new URLSearchParams(Object.entries({ v: "walk", q: asked, walk: stop ?? "", ...more }).filter(([, v]) => v !== "" && v !== undefined)).toString()), { preventScrollReset: true, ...how }); }, step = n => walk({ walk: Math.max(0, Math.min(LAST_STOP, n)) }, { replace: true }), ask = (q, at = Math.max(2, stop)) => walk({ q, walk: at }, { replace: live && !asked });
  const plain = id => to("methods", new URLSearchParams(Object.entries({ v: "one", q: shown, in: id }).filter(([, v]) => v)).toString()), here = spaceAt(stop), space = spaces.find(s => s.id === here);
  useEffect(() => { setStage(live ? (detectWebGLSupport() ? "loading" : "fault") : "still"); }, [live, light]); useEffect(() => { warm(); }, []);
  // On a phone the words are below the room, so what was pressed is brought back into sight.
  useEffect(() => { const el = room.current; if (live && el && el.getBoundingClientRect().top < 40) el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" }); }, [stop, apart]); // eslint-disable-line
  const subject = said && [said.opening ? "" : name(said.expression), topic.passages.join(" · "), (!said.expression || said.opening) && topic.number ? fmt(topic.number) : ""].filter(Boolean).join(" · "), WAIT = <p>{busy ? "עוד רגע." : "אין כאן תוצאה לנושא הזה."}</p>, NONE = <p>אין כאן מילה, פרק או מספר לחקור.</p>, sum = said?.shape?.rows || [];
  const says = {
    0: <p>בקצה ההיכל עומד השער, ומאחוריו חדר המחקר.</p>, 1: <p>הדלתות נפתחות לפניכם. תנו נושא, והוא יעמוד בחדר.</p>,
    2: said ? <><p className="en-line"><b>{subject}</b> {KIND[topic.kind]}</p><ul className="en-three">{spaces.map(s => { const f = figureOf(s.id, said), inside = <><b>{f.lacks ? "אין" : f.waits ? "…" : f.big || "✦"}</b><span>{s.title}</span><small>{s.badge || f.lacks || f.unit}</small></>; return <li key={s.id}>{s.stop ? <button type="button" onClick={() => step(s.stop)}>{inside}</button> : f.lacks ? <span className="en-shut">{inside}</span> : <Link to={s.id === "cipher" ? cipherHref(said) : plain(s.id)}>{inside}</Link>}</li>; })}</ul></> : NONE,
    3: said?.value ? <><p className="en-big">{fmt(said.value.total)}</p><p>{said.expression ? <>אבן לכל אחד מן הערך של ״{name(said.expression)}״ בגימטריה רגילה, במנוע המחשבון של האתר.</> : "אבן לכל אחד מן המספר."}</p>{said.expression && <p className="en-sum">{said.value.letters.map(([c, v], i) => <span key={i}>{c} <b>{v}</b></span>)}</p>}{!asked && <Link to={`/number/${said.value.total}`}>לדף המספר {said.value.total}</Link>}</> : said ? (said.pending ? WAIT : <p>לקטע שלם אין כאן ערך אחד. כתבו מילה או מספר.</p>) : NONE,
    4: said?.shape ? <><p className="en-big" data-long={sum.length > 3 || undefined}>{sum.map(r => fmt(r.sum)).slice(0, 4).join(" + ")}{sum.length > 4 && " …"}</p><p>האותיות עומדות במשולש, מימין לשמאל לפי סדר הביטוי. כל אות בולטת לפי הערך שלה{said.shape.empty > 0 ? `, ו${said.shape.empty === 1 ? "מקום אחד נשאר ריק" : `־${fmt(said.shape.empty)} מקומות נשארו ריקים`}` : ", והמשולש מלא"}.</p></> : said ? (said.pending ? WAIT : <p>הצורה נבנית מאותיות. כתבו מילה או ביטוי.</p>) : NONE,
    5: said?.number ? <><p className="en-big" dir="ltr" data-long={primesLine(said.number).join("").length > 8 || undefined}>{said.number.total === 1 ? "1" : primesLine(said.number).map((p, i) => { const [base, up] = p.split("^"); return <React.Fragment key={p}>{i > 0 && " × "}{base}{up && <sup>{up}</sup>}</React.Fragment>; })}</p><p>{said.number.total === 1 ? "אבן אחת." : said.number.prime ? `${fmt(said.number.total)} הוא מספר ראשוני. האבנים שלו עומדות בטבעת אחת, כי אין איך לסדר אותן בשורות שוות.` : `${fmt(said.number.total)} ${said.number.total <= 6000 ? "אבנים עומדות" : "עומד"} בסידור של ${said.number.sides.filter(n => n > 1).map(fmt).join(" על ")}.`}</p></> : said ? (said.pending ? WAIT : <p>לקטע שלם אין כאן מספר אחד. כתבו מילה או מספר.</p>) : NONE,
    6: said?.done ? <><p className="en-big">{fmt(said.lit.size)}</p><p>{topic.words.length ? (said.lit.size === 1 ? "פרק אחד שבו זה כתוב" : "פרקים שבהם זה כתוב") : "הפרקים שהמחקר הגיע אליהם"}, מתוך 929 פרקי התנ״ך.{said.met && !said.met.alone && ` ${fmt(said.met.where.length)} משותפים, ובמקרה ${fmt(said.met.usual)}.`}</p>{said.lit.size > 0 && <p className="en-sum">{[...(said.both.size ? said.both : said.lit)].sort((a, b) => a - b).slice(0, 6).map(i => <button key={i} type="button" onClick={() => ask([...topic.words, chapterOf(i).name].join(", "), 2)}>{chapterOf(i).name}</button>)}</p>}</> : said ? WAIT : NONE,
    7: said?.done ? <><p>עמוד לכל תוצאה, ושבעה שלבי אימות. זהב עבר, כהה ענה נגדה, דק לא נשאל, והטבעת מחכה להחלטה.</p><ol className="en-came">{said.answers.slice(0, 8).map(({ run, standing }, i) => <li key={i}><span>{askedOf(run)}</span><b>{cameOf(run).head}</b><em>{STANDING[standing]}</em></li>)}</ol></> : said ? WAIT : NONE,
  }, APART = { 3: "להפריד לאותיות", 4: "להפריד לשורות", 5: "להפריד לקומות", 6: "לפי חלקי התנ״ך", 7: "להפריד לשלבים" }, stands = said && [said.value, said.shape, said.number, said.done, said.done][stop - 3];
  return <section className="en" data-live={live || undefined} aria-label="הכניסה למעבדה"><div className="en-stage" ref={room}><img data-on={stage !== "ready" || undefined} src={art.src} alt={live ? "" : "היכל המחקר, ובקצהו שער מואר"} style={{ objectPosition: art.end }} decoding="async" draggable="false" />
    {live && stage !== "fault" && <Live {...{ light, stop, apart, said }} onStop={step} onReady={() => setStage("ready")} onFault={() => setStage("fault")} />}{stage === "loading" && <Clock key="walk">פותח את המעבר</Clock>}
      {live && stop < 2 && stage !== "loading" && <button type="button" className="r29-btn is-primary en-in" onClick={() => step(stop + 1)}>{stop ? "להיכנס" : "אל השער"}</button>}</div>
    {live && <Steps2029 label="תחנות המעבר" {...around(PLACES.map((title, id) => ({ id, title })), stop, step)} last="סוף המסע"><label className="en-jump"><span className="mt-hide">לדלג לתחנה</span><select value={stop} onChange={e => step(Number(e.target.value))}>{PLACES.map((p, i) => <option key={p} value={i}>{i + 1}. {p}</option>)}</select></label><ol className="en-line29" aria-hidden="true">{PLACES.map((p, i) => <li key={p} data-now={i === stop || undefined} data-on={i <= stop || undefined} />)}</ol></Steps2029>}
    <div className="en-say">{!live ? <><h2>מה חוקרים?</h2><p>תנו נושא אחד, והוא עומד בכל מרחבי החישוב של ההיכל: אותיות, גת״ם, מתמטיקה, הצלבות, תנ״ך, 16 שיטות והצופן.</p><Ask asked={asked} busy={busy} ask={q => go(to("methods", `v=one&q=${encodeURIComponent(q)}`))} /><Tries ask={q => go(to("methods", `v=one&q=${encodeURIComponent(q)}`))} /><button type="button" className="r29-btn" onClick={() => walk({ walk: 1 })}><Icon name="journey" size={20} />להיכנס להיכל כמסע</button></>
      : <><h2>{PLACES[stop]}</h2>{sample && stop >= 2 && <p className="en-sample">דוגמה: <b>{EXAMPLE}</b>. כתבו נושא משלכם, והוא יחליף אותה.</p>}{said?.opening && stop >= 3 && stop <= 5 && <p className="en-sample">{said.opening.from === "passage" ? "מילות הפתיחה של" : "המילה הראשונה בתנ״ך עם הערך הזה,"} {said.opening.place}: <b>{name(said.expression)}</b></p>}{busy && <Clock key={asked}>{nowDoing(state)}</Clock>}{state.step === "failed" && <p role="alert">הטקסט לא נטען. <button type="button" className="en-quiet" onClick={() => go(0)}>נסו שוב</button></p>}{stage === "fault" && <p>הדפדפן הזה לא פתח תלת־ממד. החישוב והמילים כאן בכל מקרה.</p>}
        <div className="en-words" aria-live="polite">{says[stop]}</div>
        <div className="en-acts">{APART[stop] && stands && stage !== "fault" && <button type="button" className="r29-btn" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? "להחזיר למקום" : APART[stop]}</button>}{space && stands && <Link className="r29-btn is-primary" to={plain(here)}>{space.enter}</Link>}{!(stop > 1 && said && asked) && <HallRow2029 title={`${PLACES[stop]} · היכל המחקר`} />}</div>{(stop <= 2 || sample) && <Ask {...{ asked, ask }} busy={busy && !sample} label="לחקור" />}{sample && <Tries ask={q => ask(q)} />}
        {stop > 1 && said && asked ? <Keep {...{ said, q: asked, at: here }} /> : null}</>}</div></section>;
}
