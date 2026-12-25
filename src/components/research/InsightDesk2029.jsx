// 337 · פרסום תובנה מהטלפון, בפריוויו בלבד: מילים, תאריכים, רזיאל, לאן, והחיים שאחרי. חמישה צעדים על המגילה של העולם, בלי קופסאות.
// שום לחיצה כאן אינה כותבת למסד. "פרסום" שומר הדגמה בדפדפן הזה, והתובנה עוברת אחר כך באותם רכיבים ובאותם קוראים של האתר: הזרם, הספר, הציר, הטיקר וחלונית המספר.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import HumanDateInput from "../HumanDateInput.jsx";
import DiscoveryTicker2029 from "../experience2029/DiscoveryTicker2029.jsx";
import { SystemFeedContext2029 } from "../experience2029/systemFeedContext2029.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { TICKER_WINDOWS_2029, headlineChoices2029, insightNumbers2029, insightSums2029, insightWording2029 } from "../../lib/research/insight2029.js";
import { insightCase2029, insightDemoDoc2029, insightDemoTicker2029, keepInsightDemo2029, openInsightCase2029, readInsightDemo2029 } from "../../lib/research/insightDemo2029.js";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import InsightLayer2029, { soundLayer2029 } from "./InsightLayer2029.jsx";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";

export const INSIGHT_STEPS_2029 = Object.freeze([["words", "המילים"], ["dates", "התאריכים"], ["layer", "רזיאל"], ["where", "לאן"], ["life", "החיים"]]);
const HOUR = 36e5;
const day = (iso) => { const full = formatFullContentCardDate(iso); return full ? <time dateTime={iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time> : null; };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

// בחירה אחת או כמה: שורה ממורכזת עם סימן זהב. הסימן והמילים יחד הם אזור הלחיצה.
const Pick = ({ on, kind = "checkbox", pick, children, note = null, ...rest }) => (
  <button type="button" className="in29-pick" role={kind} aria-checked={on} onClick={pick} {...rest}><i aria-hidden="true" /><span>{children}{note && <small>{note}</small>}</span></button>
);
const Next = ({ onClick, children, note = null }) => <p className="in29-next">{note && <small>{note}</small>}<button type="button" className="r29-btn is-gold" onClick={onClick}>{children}</button></p>;

function Words({ draft, keep, word, go }) {
  const given = insightCase2029(), [writing, setWriting] = useState(!draft.original), [messages, setMessages] = useState();
  const own = Boolean(given.original) && draft.original === given.original, edits = own ? given.edits : [], sums = useMemo(() => insightSums2029(word.text), [word.text]);
  const toggle = (id) => keep({ accepted: draft.accepted.includes(id) ? draft.accepted.filter((one) => one !== id) : [...draft.accepted, id] });
  const ask = () => { setMessages(null); import("../../lib/research/streamMessages2029.js").then((m) => m.readTextMessages2029(getPublicResearchClient(), { limit: 30 })).then((found) => setMessages(found.slice(0, 5)), () => setMessages([])); };
  return <>
    {writing ? <label className="in29-write"><span>המילים, כפי שהן</span><textarea value={draft.original} rows={12} onChange={(event) => keep({ original: event.target.value, accepted: [], from: null, headline: null })} /></label>
      : <InsightLeaf2029 parts={word.parts} data-size="open" />}
    <p className="in29-doors"><button type="button" onClick={() => setWriting(!writing)}>{writing ? "סיום הכתיבה" : "כתיבת תובנה אחרת"}</button>
      {!own && given.original && <button type="button" onClick={() => { setWriting(false); keep({ original: given.original, accepted: [], from: null, headline: null }); }}>חזרה לתובנה שנמסרה</button>}
      {messages === undefined && <button type="button" onClick={ask}>המשך מהודעה שכבר הגיעה</button>}</p>
    {messages === null && <p className="in29-quiet" role="status">קורא את ההודעות שכבר התפרסמו…</p>}
    {messages && (messages.length ? <div className="in29-from"><h4>הודעות בלי תמונה, עם גימטריה כתובה</h4>
      {messages.map((one) => <button key={one.id} type="button" onClick={() => { keep({ original: one.text, accepted: [], headline: null, from: { id: one.id, source: one.source.label, credit: one.credit, at: one.arrived } }); setMessages(undefined); setWriting(false); }}>
        <b dir="ltr">{one.values[0]}</b><span>{one.text.split("\n").find((line) => line.trim())}</span><small>{one.source.label}</small></button>)}
      <p className="in29-quiet">ההודעה נשארת אותה רשומה, עם אותו כותב ואותו תאריך. דבר אינו מועתק.</p></div> : <p className="in29-quiet">לא נמצאו עכשיו הודעות כאלה.</p>)}
    {draft.from && <p className="in29-quiet">מתוך {draft.from.source}{draft.from.credit ? `, מאת ${draft.from.credit}` : ""}. אותה הודעה, בלי העתק.</p>}
    {edits.length > 0 && <section className="in29-part" aria-labelledby="in29-edits"><h4 id="in29-edits">הצעות תיקון</h4>
      {edits.map((edit) => <Pick key={edit.id} on={draft.accepted.includes(edit.id)} pick={() => toggle(edit.id)} note={edit.why}><b>{edit.kind}</b> <del>{edit.from}</del> <ins>{edit.to}</ins></Pick>)}
      <p className="in29-quiet">{word.changed ? "הנוסח המקורי נשמר לצד הנוסח שאושר." : "בלי סימון, המילים יתפרסמו בדיוק כפי שנכתבו."}</p></section>}
    <section className="in29-part" aria-labelledby="in29-sums"><h4 id="in29-sums">הגימטריות שנכתבו</h4>
      {sums.length ? <ul className="in29-sums">{sums.map((sum) => <li key={sum.phrase}><GemExpression2029 phrase={sum.phrase} value={sum.value} method={sum.method} /> <GemValue2029 value={sum.value} phrase={sum.phrase} method={sum.method} /></li>)}</ul>
        : <p className="in29-quiet">לא נמצא במילים ביטוי שהמנוע נתן לו את המספר שלידו.</p>}</section>
    <Next onClick={() => go("dates")}>לתאריכים</Next>
  </>;
}

function Dates({ draft, keep, go, own }) {
  const event = own ? insightCase2029().event : null, now = today();
  const [mine, setMine] = useState(Boolean(draft.event && draft.event !== event?.iso)), [found, setFound] = useState(Boolean(draft.discovered && draft.discovered !== now));
  return <>
    <section className="in29-part" role="radiogroup" aria-labelledby="in29-event"><h4 id="in29-event">מתי זה קרה</h4>
      {own && <Pick kind="radio" on={!mine && draft.event === event.iso} pick={() => { setMine(false); keep({ event: event.iso }); }} note={event.say}>{day(event.iso)}</Pick>}
      <Pick kind="radio" on={mine} pick={() => setMine(true)}>תאריך אחר</Pick>
      {mine && <div className="in29-date"><HumanDateInput value={draft.event} onChange={(iso) => keep({ event: iso })} disableFuture /></div>}
      <Pick kind="radio" on={!mine && !draft.event} pick={() => { setMine(false); keep({ event: null }); }}>לא צוין</Pick>
      {own && <p className="in29-quiet">באתר לא נרשם תאריך לפגישה. ההצעה לפי {event.sources.map((one, i) => <React.Fragment key={one.href}>{i ? " ו־" : ""}<a href={one.href} target="_blank" rel="noreferrer">{one.name}</a></React.Fragment>)}.</p>}</section>
    <section className="in29-part" role="radiogroup" aria-labelledby="in29-found"><h4 id="in29-found">מתי זה התגלה</h4>
      <Pick kind="radio" on={!found && draft.discovered === now} pick={() => { setFound(false); keep({ discovered: now }); }}>היום</Pick>
      <Pick kind="radio" on={found} pick={() => setFound(true)}>תאריך אחר</Pick>
      {found && <div className="in29-date"><HumanDateInput value={draft.discovered} onChange={(iso) => keep({ discovered: iso })} disableFuture /></div>}
      <Pick kind="radio" on={!found && !draft.discovered} pick={() => { setFound(false); keep({ discovered: null }); }}>לא צוין</Pick></section>
    <p className="in29-quiet">מועד הפרסום נרשם מעצמו ברגע האישור. שלושת התאריכים נשמרים בנפרד.</p>
    <Next onClick={() => go("layer")}>לשכבה של רזיאל</Next>
  </>;
}

const KINDS = [["sum", "גימטריות"], ["verse", "פסוקים והפרשה"], ["record", "תיעודים קודמים"]];
function Layer({ draft, keep, go, own }) {
  const toggle = (id) => keep({ layer: draft.layer.includes(id) ? draft.layer.filter((one) => one !== id) : [...draft.layer, id] });
  const items = own ? insightCase2029().layer.filter(soundLayer2029) : [];
  return <>
    <p className="in29-say">רזיאל מציע מה לחבר. המילים עצמן אינן משתנות, ושום הצעה אינה מסומנת מראש.</p>
    {own ? KINDS.map(([kind, title]) => <section key={kind} className="in29-part" aria-labelledby={`in29-${kind}`}><h4 id={`in29-${kind}`}>{title}</h4>
      {items.filter((one) => one.kind === kind).map((one) => <div key={one.id} className="in29-offer"><Pick on={draft.layer.includes(one.id)} pick={() => toggle(one.id)} note={[one.ref, one.why].filter(Boolean).join(". ")}>
        {one.text}{one.sums && <bdi className="in29-eq">{one.sums.map(([phrase, value]) => `${phrase} ${value}`).join(" · ")}</bdi>}</Pick>{one.href && <Link to={one.href}>לתיעוד</Link>}</div>)}</section>)
      : <p className="in29-quiet">לתובנה הזאת עוד לא הוכנו הצעות. בהפעלה מלאה הן ייקראו מהרשומות הקיימות.</p>}
    {own && <section className="in29-part" aria-labelledby="in29-gaps"><h4 id="in29-gaps">מה לא נמצא</h4>{insightCase2029().gaps.filter((one) => !draft.discovered || !one.startsWith("תאריך הגילוי")).map((one) => <p key={one} className="in29-quiet">{one}</p>)}</section>}
    <Next onClick={() => go("where")}>לאן זה מגיע</Next>
  </>;
}

function Where({ draft, keep, word, go }) {
  const numbers = insightNumbers2029(word.text), heads = headlineChoices2029(word.text), head = heads.includes(draft.headline) ? draft.headline : null, ticker = draft.hours > 0;
  const publish = () => { keep({ publishedAt: new Date().toISOString(), headline: ticker ? head : null }); go("life"); };
  return <>
    <section className="in29-part" role="radiogroup" aria-labelledby="in29-hours"><h4 id="in29-hours">כמה זמן בטיקר</h4>
      <div className="in29-row">{TICKER_WINDOWS_2029.map((one) => <Pick key={one.hours} kind="radio" on={draft.hours === one.hours} pick={() => keep({ hours: one.hours })}>{one.label}</Pick>)}</div></section>
    {ticker && <section className="in29-part" role="radiogroup" aria-labelledby="in29-head"><h4 id="in29-head">השורה בטיקר</h4>
      {heads.map((one) => <Pick key={one} kind="radio" on={head === one} pick={() => keep({ headline: one })}>{one}</Pick>)}
      <p className="in29-quiet">{heads.length ? "רק מתוך המילים עצמן, אות באות." : "אין במילים שורה קצרה שמתאימה לטיקר. אפשר לפרסם בלי הטיקר."}</p></section>}
    <section className="in29-part" aria-labelledby="in29-places"><h4 id="in29-places">ונשאר לתמיד</h4>
      <ul className="in29-places"><li>בזרם המציאות ובספר, בכתובת קבועה</li><li>בציר ההתגלות, {draft.event ? <>ביום שקרה: {day(draft.event)}</> : "ביום הפרסום"}</li>
        {numbers.length > 0 && <li>בחלונית ובדף של {numbers.map((n, i) => <React.Fragment key={n}>{i ? " ושל " : ""}<GemValue2029 value={n} /></React.Fragment>)}</li>}</ul></section>
    <Next onClick={publish} note={ticker && !head && heads.length ? "נשאר לבחור שורה לטיקר" : "הדגמה בדפדפן הזה בלבד. דבר אינו עולה לאתר."}>{ticker && !head && heads.length ? "פרסום בלי הטיקר" : "אישור ופרסום בהדגמה"}</Next>
  </>;
}

const MOMENTS = [["now", "עכשיו"], ["after", "כשירד מהטיקר"], ["more", "עם המשך"], ["post", "כשנעשה פוסט"]];
const NEEDED = ["פעולת פרסום אחת במסד, על בסיס זו שכבר מפרסמת ״העת הזאת״: טיוטה, אישור, פרסום, בלי כפילות ועם היסטוריה.", "שמירת הנוסח המקורי ליד הנוסח שאושר, ברשומת המחקר הקיימת.", "הזרם, הספר ודף הבית קוראים היום רק תיעוד עם תמונה. צריך להתיר גם תובנת טקסט.", "הטיקר קורא את חלון הזמן של התובנה.", "עמוד ציבורי לתובנה, לשיתוף ולחיפוש בגוגל.", "ChatGPT ורזיאל שולחים טיוטה לאותה פעולה. הפרסום רק אחרי אישור הנוסח."];
function Life({ draft, word, go, reset, leave, own }) {
  const [moment, setMoment] = useState("now"), doc = useMemo(() => insightDemoDoc2029(draft), [draft]);
  if (!doc) return <><p className="in29-say">התובנה עוד לא פורסמה בהדגמה.</p><p><button type="button" className="r29-btn is-gold" onClick={() => go("words")}>למילים</button></p></>;
  const at = Date.parse(draft.publishedAt), later = at + (draft.hours + 1) * HOUR, rows = insightDemoTicker2029(draft, moment === "now" ? at + 1 : later), numbers = insightNumbers2029(word.text);
  const windowName = TICKER_WINDOWS_2029.find((one) => one.hours === draft.hours)?.label;
  return <>
    <div className="in29-moments" role="tablist" aria-label="החיים של התובנה">{MOMENTS.map(([key, name]) => <button key={key} type="button" role="tab" aria-selected={moment === key} onClick={() => setMoment(key)}>{name}</button>)}</div>
    <section className="in29-ticker" aria-label="הטיקר"><SystemFeedContext2029.Provider value={{ discoveryRows: rows }}><DiscoveryTicker2029 key={moment === "now" ? "now" : "later"} compact /></SystemFeedContext2029.Provider>
      <p className="in29-quiet">{!draft.headline || !draft.hours ? "התובנה פורסמה בלי הטיקר." : moment === "now" ? `התובנה פותחת את הטיקר. היא תעמוד בו ${windowName}.` : "התובנה ירדה מהטיקר, ונשארה בכל המקומות שלמטה."}</p></section>
    {moment === "more" && <section className="in29-part"><h4>המשך</h4><p className="in29-say">תובנה חדשה יכולה להמשיך את זאת. כל אחת נשארת רשומה משלה, והקשר ביניהן נשמר בשתיהן.</p>
      <ol className="in29-chain">{own && insightCase2029().before && <li><Link to={insightCase2029().before.href}>{insightCase2029().before.text}</Link><small>{insightCase2029().before.say}</small></li>}<li aria-current="true">התובנה הזאת<small>{day(draft.publishedAt.slice(0, 10))}</small></li><li>ההמשך הבא<small>ייכתב כשיתגלה</small></li></ol></section>}
    {moment === "post" && <section className="in29-part"><h4>פוסט מורחב</h4><p className="in29-say">כשייכתב פוסט, הוא יקושר מכאן. התובנה המקורית נשארת במקומה, עם המילים, התאריכים והכתובת שלה.</p></section>}
    <InsightLeaf2029 text={doc.description} numbers={doc.values} data-size="open" />
    <InsightLayer2029 layer={doc.layer} />
    <dl className="in29-when"><div><dt>האירוע</dt><dd>{day(draft.event) || "לא צוין"}</dd></div><div><dt>הגילוי</dt><dd>{day(draft.discovered) || "לא צוין"}</dd></div><div><dt>הפרסום</dt><dd>{day(draft.publishedAt.slice(0, 10))}</dd></div></dl>
    <section className="in29-part" aria-labelledby="in29-now"><h4 id="in29-now">איפה היא נמצאת</h4>
      <p className="in29-doors"><button type="button" onClick={leave}>בזרם המציאות</button><Link to={doc.href}>בספר המציאות</Link><Link to="/world?room=time&axis=1">בציר ההתגלות</Link>{numbers.map((n) => <NumberLink2029 key={n} value={n}>במספר <bdi>{n}</bdi></NumberLink2029>)}</p></section>
    <details className="in29-need"><summary>מה חסר כדי להפעיל את זה באמת</summary><ol>{NEEDED.map((one) => <li key={one}>{one}</li>)}</ol></details>
    <p className="in29-doors"><button type="button" onClick={() => go("words")}>חזרה לעריכה</button><button type="button" onClick={reset}>מחיקת ההדגמה</button></p>
  </>;
}

export default function InsightDesk2029(props) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let alive = true; openInsightCase2029().then(() => { if (alive) setReady(true); }); return () => { alive = false; }; }, []);
  return ready ? <Desk {...props} /> : <section className="in29" aria-busy="true"><p className="in29-quiet" role="status">פותח את התובנה…</p></section>;
}

function Desk({ step, go, leave }) {
  const [draft, setDraft] = useState(readInsightDemo2029), top = useRef(null), first = useRef(true);
  const keep = (patch) => setDraft(keepInsightDemo2029(patch));
  const own = Boolean(insightCase2029().original) && draft.original === insightCase2029().original;
  const word = useMemo(() => insightWording2029(draft.original, insightCase2029().edits, own ? draft.accepted : []), [draft.original, draft.accepted, own]);
  const here = INSIGHT_STEPS_2029.some(([key]) => key === step) ? step : "words", props = { draft, keep, word, go, own };
  useEffect(() => { if (first.current) { first.current = false; if (window.scrollY < 40) return; } top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: "start", behavior: "instant" }); }, [here]);
  return <section className="in29" aria-labelledby="in29-title">
    <h2 id="in29-title" ref={top} tabIndex={-1}>{here === "life" ? "החיים של התובנה" : "תובנה חדשה"}</h2>
    <nav aria-label="צעדי הפרסום"><ol className="in29-steps">{INSIGHT_STEPS_2029.map(([key, name]) => <li key={key}><button type="button" aria-current={key === here ? "step" : undefined} onClick={() => go(key)}><i aria-hidden="true" /><span>{name}</span></button></li>)}</ol></nav>
    {here === "words" && <Words {...props} />}
    {here === "dates" && <Dates {...props} />}
    {here === "layer" && <Layer {...props} />}
    {here === "where" && <Where {...props} />}
    {here === "life" && <Life {...props} leave={leave} reset={() => { keep(null); go("words"); }} />}
  </section>;
}
