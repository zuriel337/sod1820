import WaitingLine from "../WaitingLine.jsx";
// 337 · ציר ההתגלות: איך מחקר אחד התפתח לאורך השנים. דף אחד: ההתכנסות בלב, ומתחתיה הציר משנה לשנה עם שש העדשות שלו (קבלה עיצובית 25.12.2026).
// שלוש התצוגות הקודמות נשמרות להשוואה, בפריוויו בלבד, בכתובת ?as=.
// המקום של הקורא נשמר בכתובת: המוקד, התצוגה, העדשה והפריט הפתוח. מעבר ביניהם אינו סוגר את הפריט, וחזרה אחורה מגיעה לאותה נקודה.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { readAnonymousSourceRows2029 } from "../../lib/readAnonymousSourceRows2029.js";
import { galThumb } from "../../lib/img.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { REVELATION_CUTS_2029, REVELATION_KINDS_2029, REVELATION_LENSES_2029, revelationCut2029, revelationGround2029, revelationGrowth2029, revelationKind2029, revelationLens2029, revelationMeetings2029, revelationPicked2029, revelationRays2029, revelationWhen2029, sumMethods2029 } from "../../lib/research/revelation2029.js";
import { moreRevelation2029, readRevelation2029, readRevelationFindings2029, readRevelationPost2029 } from "../../lib/research/revelationRead2029.js";
import { calculatorSavedExpressionHref } from "../../lib/research/calculatorSavedEntity2029.js";
import ConvergenceRatings2029 from "../experience2029/ConvergenceRatings2029.jsx";
import WorldHeichalHandoff2029 from "./WorldHeichalHandoff2029.jsx";
import { RESEARCHER_HALLS_REVIEW } from "../contributor2029/hall/hallSwitch2029.js";
import { ResearchText2029 } from "./ResearchNumbers2029.jsx";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import { Mark } from "./RevelationMark2029.jsx";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./revelation2029.css";

export const REVELATION_WAYS_2029 = Object.freeze([["whole", "הציר עם ההתכנסות"], ["stream", "הזרם החכם"], ["axis", "הציר לבדו"], ["meeting", "ההתכנסות לבדה"]]);
const FRESH = 12e4; // חזרה אחורה מפוסט או מתיעוד, בתוך שתי דקות, פותחת את אותו ציר בלי קריאה נוספת
let held = null;
// רשימה שנפתחה נשארת פתוחה בחזרה אחורה, כדי שהקורא יעמוד באותו מקום. כניסה חדשה לציר מתחילה סגורה
const openedLists = new Set();
const useOpened = (name) => { const [open, setOpen] = useState(() => openedLists.has(name)); return [open, () => { openedLists.add(name); setOpen(true); }]; };
const ORDER = REVELATION_KINDS_2029.map((kind) => kind.key);
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const RANK = ["sum", "date", "link", "read", "fact"];
const strongest = (one) => [...one.why].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));

export { Mark };
const Sum = ({ sum }) => <><GemExpression2029 phrase={sum.phrase} value={sum.value} method={sum.methods.length === 1 ? sum.methods[0] : null} /> <GemValue2029 value={sum.value} phrase={sum.phrase} method={sum.methods.length === 1 ? sum.methods[0] : null} />{sum.methods[0] !== "רגיל" || sum.methods.length > 1 ? <small> {sumMethods2029(sum.methods)}</small> : null}</>;
const Why = ({ why, full = false }) => <span className="rv29-why" data-kind={why.kind}><Mark kind={why.kind} /><span>{full && <b>{revelationKind2029(why.kind).name}</b>}{why.sum ? <Sum sum={why.sum} /> : <ResearchText2029 text={why.text} />}</span></span>;
// כמה סיבות מאותה דרגה עומדות תחת שם אחד
const Reasons = ({ list }) => [...list].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)).map((why, i, all) => <Why key={i} why={why} full={why.kind !== all[i - 1]?.kind} />);
const When = ({ one }) => { const when = revelationWhen2029(one); return <span className="rv29-when" title={when.basis || undefined}>{one.iso && one.precision === "day" ? <time dateTime={one.iso}>{when.text} <bdi>{when.civil}</bdi></time> : when.text}</span>; };
// כותרת של פוסט ישן מחברת כמה נושאים בקו: הראשון הוא השם, והשאר נשארים מתחתיו. שום מילה אינה יורדת.
// בלי כותרת, השורה הראשונה שיש בה תוכן היא השם. בס"ד ושם הכותב נשארים במקומם ואינם הופכים לשם.
const nameRow = (one) => one.words.split("\n").findIndex((row) => row.trim() && !/^ב["״]?ס["״]?ד\.?$/u.test(row.trim()) && !one.people.includes(row.trim()));
const headed = (one) => { const [name, ...rest] = (one.title || "").split(/\s\|\s/u); return { name: name || (one.words ? one.words.split("\n")[nameRow(one)] : "") || (one.why.find((why) => why.sum) || one.why.find((why) => why.kind !== "fact"))?.text || "תיעוד", rest: rest.join(" | ") }; };
// שם קצר לשורה: צופן עם הדילוג ומי שמצא אותו, ועדכון ישן בלי שם משלו לפי הגימטריה שאומתה בו
const rowName = (one) => { const { name } = headed(one), sum = one.why.find((why) => why.sum)?.sum; return one.type === "cipher" ? `${name}, דילוג ${one.skip}${one.people.length ? `, ${one.people[0]}` : ""}` : sum && /^עדכון/u.test(name) ? `${sum.phrase} = ${sum.value}` : name; };
const OPENS = { event: null, finding: "לממצא", picture: "לתיעוד", post: "לפוסט", cipher: "לצופן", message: "להודעה", topic: "לנושא", insight: "לתובנה" };

/** פריט אחד של הציר. סגור: מה זה, מתי, ולמה הוא כאן. פתוח: המילים המלאות, כל הסיבות לפי דרגתן, ומה שכתוב במקור עצמו. */
function Station({ one, focus, open, toggle, deep, place = "", lead = false, note = null, again = [] }) { // place: "h-" כשהפריט נפתח בלב. אותו פריט יכול לעמוד גם על הציר, ולכן לכל מקום מזהה משלו
  const { name, rest } = headed(one), reasons = strongest(one).filter((why) => why.text !== name || why.kind === "fact"), asked = one.sums.find((sum) => sum.value === focus.number), tool = asked && calculatorSavedExpressionHref({ expression: asked.phrase, methodKey: asked.methods[0], resultValue: asked.value }), at = one.title ? -1 : nameRow(one), said = one.title ? one.words : one.words.split("\n").filter((row, i) => row.trim() && i > at && !one.people.includes(row.trim())).join("\n"), above = one.title ? "" : one.words.split("\n").slice(0, Math.max(0, at)).filter((row) => row.trim() && !one.people.includes(row.trim())).join("\n"); // בלי כותרת, השורה הראשונה היא השם, והשאר ממשיך אחריה
  const [quotes, setQuotes] = useState(null);
  useEffect(() => {
    if (!open || !one.post || quotes) return undefined;
    const stop = new AbortController();
    readRevelationPost2029((path) => readAnonymousSourceRows2029(path, stop.signal), one.post, focus).then(setQuotes, () => stop.signal.aborted || setQuotes([]));
    return () => stop.abort();
  }, [open, one.post]); // eslint-disable-line react-hooks/exhaustive-deps
  if (one.type === "insight") return <article className="rv29-one" id={`rv-${one.id}`} data-type="insight" data-lead={lead || undefined}>{/* המילים במרכז: שלמות, כלשונן, בלי כותרת ובלי קיצור */}
    <InsightLeaf2029 text={one.words} numbers={one.numbers} data-size="open" />
    <p className="rv29-line"><When one={one} />{one.people.map((who) => <span key={who} className="rv29-by">{who}</span>)}{one.id === focus.center && focus.status && <span>{focus.status}</span>}</p>
    {open && <div className="rv29-all"><Reasons list={one.why} /></div>}
    <p className="rv29-doors"><button data-action-id="axis.suggested" type="button" aria-expanded={open} onClick={() => toggle(one.id)}>{open ? "סגירת החיבורים" : "החיבורים שהמערכת מציעה"}</button>{one.href && <Link to={one.href}>לתובנה</Link>}</p>
  </article>;
  return <article className="rv29-one" id={`rv-${place}${one.id}`} data-type={one.type} data-open={open || undefined} data-lead={lead || undefined}>
    {note && <p className="rv29-quiet">{note}</p>}
    {one.picture && <img className="rv29-picture" style={open && one.thumb ? { backgroundImage: `url("${one.thumb}")` } : undefined} src={galThumb({ thumb_url: open ? null : one.thumb, image_url: one.picture }, 640)} alt="" loading="lazy" decoding="async" />}
    {above && <p className="rv29-rest">{above}</p>}
    <h4><ResearchText2029 text={name} /></h4>
    {rest && <p className="rv29-rest">{rest}</p>}
    {said && <p className="rv29-words"><ResearchText2029 text={said} /></p>}
    <p className="rv29-line"><When one={one} />{one.people.map((who) => <span key={who} className="rv29-by">{who}</span>)}</p>
    {open ? <div className="rv29-all">
      <Reasons list={one.why} />
      {one.sums.filter((sum) => sum.value !== focus.number).length > 0 && <p className="rv29-more"><b>עוד גימטריות שנכתבו כאן</b>{one.sums.filter((sum) => sum.value !== focus.number).map((sum) => <span key={sum.phrase + sum.value}><Sum sum={sum} /></span>)}</p>}
      {one.post && quotes === null && <WaitingLine className="rv29-quiet">קורא מה כתוב בפוסט…</WaitingLine>}
      {quotes?.length > 0 && <blockquote><b>כתוב בפוסט</b>{quotes.map((row) => <p key={row}><ResearchText2029 text={row} /></p>)}</blockquote>}
      {deep && one.numbers.length > 0 && <p className="rv29-more"><b>כל המספרים שנרשמו</b>{one.numbers.filter((n) => n > 9).slice(0, 24).map((n) => <GemValue2029 key={n} value={n} />)}</p>}
      {deep && one.claims?.some((claim) => !claim.about) && <div className="rv29-all"><b className="rv29-again">עוד באותה הודעה, על מספרים ונושאים אחרים</b><Reasons list={one.claims.filter((claim) => !claim.about)} /></div>}
      {one.verses?.length > 0 && <p className="rv29-more"><b>פסוקים שנכתבו כאן</b>{one.verses.map((verse) => <Link key={verse.key} to={verse.href}>{verse.label}</Link>)}</p>}
      {one.waiting && <p className="rv29-quiet">{one.waiting}</p>}
      {deep && one.basis && <p className="rv29-quiet">{one.basis}</p>}
      {again.length > 0 && <div className="rv29-rows"><b className="rv29-again">אותו ביטוי נרשם גם כאן</b>{again.map((two) => <Row key={two.id} one={two} pick={toggle} place={`${place}again-`} />)}</div>}
      {one.sources?.length > 0 && <p className="rv29-doors">{one.sources.map((source) => <a key={source.href} href={source.href} target="_blank" rel="noreferrer">{source.name}</a>)}</p>}
    </div> : <div className="rv29-reasons">{(reasons.some((why) => why.kind !== "fact") ? reasons.filter((why) => why.kind !== "fact") : reasons.slice(0, 1)).slice(0, lead ? 2 : 1).map((why, i) => <Why key={i} why={why} />)}</div>}
    <p className="rv29-doors"><button data-action-id="axis.reasons" type="button" aria-expanded={open} onClick={() => toggle(one.id)}>{open ? "סגירה" : "למה זה כאן"}</button>{one.href && OPENS[one.type] && <Link to={one.href}>{OPENS[one.type]}</Link>}{open && one.sourceHref && <Link to={one.sourceHref}>להודעת המקור</Link>}{open && tool && <Link to={tool}>לבדיקה במחשבון</Link>}
      {open && (one.finding || asked) && <WorldHeichalHandoff2029 id={one.finding || String(focus.number)} type={one.finding ? "research_object" : "number"} label={asked ? `${asked.phrase} = ${asked.value}` : name} sourceRef={one.ref || null} studyFocus={{ expression: asked?.phrase, method: asked?.methods[0], value: asked?.value ?? focus.number }} returnAnchor={`rv-${place}${one.id}`} labelAction="לבדיקה בהיכל" className="" />}</p>
  </article>;
}

// בתוך שנה אחת אומרים את היום, ובשאר המקומות את השנה
const Row = ({ one, pick, text, more = 0, place = "", day = false }) => <button data-action-id="axis.entry" type="button" className="rv29-row" id={`row-${place}${one.id}`} onClick={() => pick(one.id)}><bdi>{day && one.precision === "day" ? `${Number(one.iso.slice(8))}.${Number(one.iso.slice(5, 7))}` : one.iso.slice(0, 4) || "—"}</bdi><span>{text || rowName(one)}{more > 0 && <small> ועוד {more === 1 ? "רישום" : `${more} רישומים`}</small>}</span></button>;
function Rest({ items, pick, keep, first = 4, name = "עוד", day = false }) {
  const [all, openAll] = useOpened(keep), take = all ? items.length : first, more = items.length - take;
  return <>{items.slice(0, take).map((one) => <Row key={one.id} one={one} pick={pick} day={day} />)}
    {more > 0 && <button data-action-id="axis.expand" type="button" className="rv29-next" onClick={openAll}>{name} {more}</button>}</>;
}

/** חלופה 1. הזרם: מהחדש לישן, וגילויים שנפגשים עומדים יחד. החדש פתוח, ומה שקדם לו נמשך אחריו. */
function Stream({ axis, items, at, pick, station }) {
  const { meetings, rest } = useMemo(() => revelationMeetings2029(axis, items), [axis, items]);
  const center = axis.focus.center && items.find((one) => one.id === axis.focus.center);
  return <div className="rv29-stream">{center && <section className="rv29-meet" aria-label={axis.focus.name}>{station(center, { lead: true })}</section>}{meetings.map((meet) => { const main = meet.items.find((one) => one.id === at) || meet.items[0], others = meet.items.filter((one) => one !== main);
    return <section key={meet.key} className="rv29-meet" aria-label={meet.title}>
      <header><Mark kind={meet.kind === "cipher" ? "link" : meet.kind === "date" ? "date" : "sum"} /><h3>{meet.title}</h3>
        <p>{[count(meet.years.length, "שנה אחת", "שנים"), count(meet.sources.length, "מקור אחד", "מקורות"), meet.people.length ? count(meet.people.length, `מאת ${meet.people[0]}`, "כותבים") : null].filter(Boolean).join(" · ")}</p>
        <p className="rv29-dots" aria-label={`נפגשו בשנים ${meet.years.join(", ")}`}>{axis.years.map((year) => <span key={year} data-on={meet.years.includes(year) || undefined}><bdi>{year}</bdi></span>)}</p></header>
      {station(main, { lead: true })}
      <ol className="rv29-before" aria-label="מה עוד נפגש כאן" tabIndex={0}>{others.map((one) => <li key={one.id}><button data-action-id="axis.related" type="button" onClick={() => pick(one.id)}><bdi>{one.iso.slice(0, 4) || "—"}</bdi>
        {one.picture ? <img src={galThumb({ thumb_url: one.thumb, image_url: one.picture }, 320)} alt="" loading="lazy" decoding="async" /> : null}<span>{rowName(one)}</span></button></li>)}</ol>
    </section>; })}
    {rest.length > 0 && <section className="rv29-meet" aria-label="עוד על הציר"><header><h3>עוד על הציר</h3></header><div className="rv29-rows">{rest.map((one) => (one.id === at ? <React.Fragment key={one.id}>{station(one)}</React.Fragment> : <Row key={one.id} one={one} pick={pick} />))}</div></section>}
  </div>;
}

// מי מייצג שנה בקריאה הראשונה: אחד מכל סוג של ראיה, קודם מה שנרשם ביום עצמו ומה שיש לו תמונה. השאר מאחורי לחיצה, ולא נעלמים.
function leadsOf(items, take) {
  const tests = [(one) => one.type === "insight", (one) => one.type === "event", (one) => one.type === "cipher", (one) => one.why.some((why) => why.kind === "date" && why.text.startsWith("נרשם")), (one) => one.picture && one.why.some((why) => why.sum), (one) => one.type === "finding" && one.why.some((why) => why.sum), (one) => one.type === "post" && one.why.some((why) => why.code), (one) => one.type === "message", (one) => one.type === "topic", (one) => one.type === "post", () => true, () => true, () => true, () => true];
  const picked = [];
  for (const test of tests) { if (picked.length >= take) break; const next = items.find((one) => !picked.includes(one) && test(one)); if (next) picked.push(next); }
  return items.filter((one) => picked.includes(one));
}
const Growth = ({ year, focus }) => {
  const [all, openAll] = useOpened(`${focus.number}/sums/${year.year}`), sums = all ? year.sums : year.sums.slice(0, 3);
  if (!year.sums.length && !year.codes.length && !year.numbers.length && !year.people.length) return null;
  return <p className="rv29-growth"><b>נכנס למחקר</b>{year.codes.map((code) => <span key={code}>הצופן {code}</span>)}{sums.map((sum) => <span key={sum.phrase}><GemExpression2029 phrase={sum.phrase} value={sum.value} method={sum.methods.length === 1 ? sum.methods[0] : null} /></span>)}
    {year.sums.length > sums.length && <button data-action-id="axis.expressions" type="button" onClick={openAll}>ועוד {year.sums.length - sums.length} ביטויים של {focus.numbers.join(" ו־")}</button>}
    {year.numbers.length > 0 && <span>לצד {focus.number}: {year.numbers.map((n) => <React.Fragment key={n}><GemValue2029 value={n} /> </React.Fragment>)}</span>}{year.people.length > 0 && <span>מאת {year.people.join(", ")}</span>}</p>;
};
// שני צידי השדרה. במחשב כל צד זורם לבדו, בלי רווחים ריקים; בטלפון הם טור אחד לפי הסדר.
const Sides = ({ items, station }) => <div className="rv29-stations" data-one={items.length === 1 || undefined}>{[0, 1].map((side) => <div key={side}>{items.map((one, i) => (i % 2 === side ? <div key={one.id} style={{ order: i }} data-type={one.type}>{station(one)}</div> : null))}</div>)}</div>;
/** חלופה 2. הציר: מהרישום הראשון ועד היום. בכל שנה מה נכנס למחקר, ומי מייצג אותה. */
function Axis({ axis, items, at, pick, station, whole = false }) {
  const years = useMemo(() => revelationGrowth2029(axis, items), [axis, items]), undated = items.filter((one) => !one.iso);
  return <div className="rv29-axis">{years.map((year, i) => { const leads = leadsOf(whole ? year.items.filter((one) => one.id !== axis.focus.center) : year.items, year.items.length > 8 ? 4 : 3), chosen = year.items.find((one) => one.id === at), center = year.items.find((one) => one.id === axis.focus.center), shown = chosen && !leads.includes(chosen) ? [...leads, chosen] : leads, gap = i ? Number(year.year) - Number(years[i - 1].year) - 1 : 0;
    return <section key={year.year} className="rv29-year" id={`rv-year-${year.year}`} aria-labelledby={`rv-name-${year.year}`}>
      {gap > 0 && <p className="rv29-gap">{gap === 1 ? `ב־${Number(year.year) - 1} אין רישום על הציר` : `${gap} שנים בלי רישום על הציר`}</p>}
      <h3 id={`rv-name-${year.year}`}><span className="r29-medal" data-long><span dir="ltr">{year.year}</span></span></h3>
      <Growth year={year} focus={axis.focus} />
      <Sides items={shown.filter((one) => one !== center)} station={station} />
      {center && (whole ? <p className="rv29-doors"><button data-action-id="axis.center" type="button" onClick={() => document.getElementById("rv-heart")?.scrollIntoView({ block: "start" })}>כאן עומדת התובנה שבלב הציר</button></p> : <div className="rv29-center">{station(center)}</div>)}
      {year.items.some((one) => !shown.includes(one) && one !== center) && <div className="rv29-rows"><Rest items={year.items.filter((one) => !shown.includes(one) && one !== center)} pick={pick} keep={`${axis.focus.number}/${year.year}`} first={0} day name={`עוד מ־${year.year}:`} /></div>}
    </section>; })}
    {undated.length > 0 && <section className="rv29-year"><h3>בלי תאריך מאומת</h3><Sides items={undated} station={station} /></section>}
  </div>;
}

/** מה התחדש: מהחדש לישן, בלי חלוקה לשנים. */
const Fresh = ({ axis, items, pick, station }) => <div className="rv29-axis"><section className="rv29-year"><Sides items={items.slice(0, 6)} station={station} />{items.length > 6 && <div className="rv29-rows"><Rest items={items.slice(6)} pick={pick} keep={`${axis.focus.number}/new`} first={4} day /></div>}</section></div>;

const BRANCHES = ["sum", "date", "fact", "link", "read"]; // סדר הקנים: המאומת מימין, העובדה באמצע, הפרשנות בקצה
/** ההתכנסות: המוקד באמצע, וסביבו החומר לפי דרגת הראיה. החוט אל כל דרגה נראה אחרת, כמו הסימן שלה.
 *  בלב הציר (whole) היא קצרה: שלושה רישומים לכל דרגה, ובטלפון חמישה קנים בשורה אחת שפותחים דרגה אחת בכל פעם. */
function Meeting({ axis, items, at, pick, station, whole = false }) {
  const rays = useMemo(() => revelationRays2029(axis, items).filter((ray) => ray.rows.length || (ray.key === "fact" && axis.calendar.length)), [axis, items]), box = useRef(null), [threads, setThreads] = useState([]), [wide, setWide] = useState(() => window.innerWidth >= 1100), [chosen, setChosen] = useState(null);
  // במחשב הרישום שנפתח עולה אל מתחת למוקד, ברוחב מלא, והחוטים יוצאים ממנו. בטלפון הוא נפתח במקומו ברשימה.
  const risen = wide && at ? rays.flatMap((ray) => ray.rows).filter((row) => !row.own).flatMap((row) => [row, ...(row.more || []).map((item) => ({ item }))]).find((row) => row.item.id === at)?.item : null;
  useLayoutEffect(() => {
    const draw = () => {
      const frame = box.current?.getBoundingClientRect(), heart = [...(box.current?.querySelectorAll(".rv29-core,.rv29-risen") || [])].at(-1)?.getBoundingClientRect();
      if (!frame || !heart) return;
      setWide(frame.width >= 1000);
      if (frame.width < 1000 && !whole) { setThreads([]); return; }
      const x0 = heart.x + heart.width / 2 - frame.x, y0 = heart.bottom - frame.y - 12;
      setThreads([...box.current.querySelectorAll("[data-ray]")].map((ray) => { const to = ray.querySelector(".rv29-mark").getBoundingClientRect(), x = to.x + to.width / 2 - frame.x, y = to.y - frame.y - 10; return { kind: ray.dataset.ray, d: `M${x0} ${y0}C${x0} ${y0 + (y - y0) * .62} ${x} ${y0 + (y - y0) * .3} ${x} ${y}` }; }));
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [rays, risen, wide, whole]);
  const { focus } = axis, place = whole ? "h-" : "", holding = (ray) => at && ray.rows.some((row) => !row.own && (row.item.id === at || row.more?.some((one) => one.id === at)));
  const branches = whole && !wide ? [...rays].sort((a, b) => BRANCHES.indexOf(a.key) - BRANCHES.indexOf(b.key)) : null, ray1 = branches && (branches.find((ray) => ray.key === chosen) || branches.find(holding) || branches[0]);
  return <div className="rv29-meeting" id={whole ? "rv-heart" : undefined} data-whole={whole || undefined} data-narrow={branches ? "" : undefined} style={{ "--rays": rays.length }} ref={box}>
    {threads.length > 0 && <svg className="rv29-threads" aria-hidden="true">{threads.map((one) => <path key={one.kind} data-kind={one.kind} d={one.d} />)}</svg>}
    <div className="rv29-core" data-words={focus.words ? "" : undefined}>{focus.words ? <><InsightLeaf2029 text={focus.words} numbers={focus.wordNumbers} data-size="open" /><p className="rv29-line"><span className="rv29-when">{focus.status}</span></p></> : <Heart focus={focus} />}</div>
    {risen && <div className="rv29-risen">{station(risen)}</div>}
    {branches && <div className="rv29-branches" role="group" aria-label="החומר לפי דרגת הראיה">{branches.map((ray) => <button data-action-id="axis.evidence" key={ray.key} type="button" data-ray={ray.key} aria-pressed={ray === ray1} onClick={() => setChosen(ray.key)}><Mark kind={ray.key} /><span>{ray.name}</span></button>)}</div>}
    {ray1 && <section key={ray1.key} aria-label={ray1.name}><p className="rv29-quiet">{ray1.say}</p>{ray1.key === "fact" && <Calendar axis={axis} />}<Ray rows={ray1.rows} keep={`${axis.focus.number}/${ray1.key}`} at={at} pick={pick} station={station} place={place} first={3} /></section>}
    {!branches && rays.map((ray) => <section key={ray.key} data-ray={ray.key} aria-label={ray.name}><header><Mark kind={ray.key} /><h3>{ray.name}</h3><p>{ray.say}</p></header>
      {ray.key === "fact" && <Calendar axis={axis} />}
      <Ray rows={ray.rows} keep={`${axis.focus.number}/${ray.key}`} at={wide ? null : at} pick={pick} station={station} place={place} first={whole ? 3 : 5} /></section>)}
  </div>;
}
function Ray({ rows, at, pick, station, keep, place = "", first = 5 }) {
  const [all, openAll] = useOpened(keep), take = all ? rows.length : Math.max(first, rows.filter((row) => row.own).length + (first > 3 ? 3 : 0)), [spot, setSpot] = useState(null), holds = (row) => !row.own && (row.item.id === at || row.more?.some((one) => one.id === at)), shown = rows.slice(0, take);
  // הודעה אחת יכולה לעמוד בכמה שורות, כל ממצא בשורה שלו. היא נפתחת במקום שנלחץ, ורק שם, וזה גם המקום שאליו חוזרים.
  const chosen = rows.find((row) => row === spot && holds(row)) || rows.find(holds), list = chosen && !shown.includes(chosen) ? [...shown, chosen] : shown, held = new Set(spot && !spot.own && list.includes(spot) ? [spot.item.id] : []);
  const text = ({ why, item, claim }) => (why.sum ? `${why.sum.phrase} (${sumMethods2029(why.sum.methods)})` : claim ? why.short || why.text : item.type === "topic" && why.kind === "read" ? why.text : null);
  return <div className="rv29-rows">{list.map((row, i) => { if (row.own) return <p key={i} className="rv29-own"><Why why={row.why} /></p>; const again = row !== spot && held.has(row.item.id); held.add(row.item.id);
    return row === chosen ? <React.Fragment key={i}>{station([row.item, ...(row.more || [])].find((one) => one.id === at))}</React.Fragment> : <Row key={i} one={row.item} pick={(id) => { setSpot(row); pick(id); }} text={text(row)} more={row.more?.length} place={again ? `${place}${i}-` : place} />; })}
    {rows.length > take && <button data-action-id="axis.remaining" type="button" className="rv29-next" onClick={openAll}>עוד {rows.length - take}</button>}</div>;
}

const Heart = ({ focus }) => <><GemValue2029 value={focus.number} className="r29-medal rv29-stone" data-long={focus.number > 999 || undefined}><span dir="ltr">{focus.number}</span></GemValue2029>
  {focus.title && <p className="rv29-phrase"><GemExpression2029 phrase={focus.title.phrase} value={focus.number} method={focus.title.methods[0]} /><small>{sumMethods2029(focus.title.methods)}</small></p>}{focus.topic && <p className="rv29-doors rv29-named"><Link to={focus.topic.href}>{focus.topic.name}</Link></p>}</>;
// מה הלוח אומר, ולא יותר: מתי היום הלועזי והיום העברי היו אותו יום על הציר, ומה המצב בשנה האחרונה שבו.
function Calendar({ axis: { focus, calendar } }) {
  const same = calendar.filter((one) => one.same).map((one) => one.year), last = calendar.at(-1);
  if (!last || !focus.day || !focus.hebrew) return null;
  const own = formatFullContentCardDate(last.civil), other = last.hebrew && formatFullContentCardDate(last.hebrew);
  return <p className="rv29-calendar">{same.length > 0 && <>מבין השנים שעל הציר, {focus.day.text} ו{focus.hebrew.text} היו אותו יום {same.map((year) => `ב־${year}`).join(" ו")}. </>}{!last.same && own && other && <>ב־{last.year} חל {focus.day.text} ב{own.hebrew}, ו{focus.hebrew.text} חל ב־<bdi>{other.gregorian}</bdi>.</>}</p>;
}

/** על מה זה נשען. סוגי הראיות עומדים בלב הציר; כאן שלושה דברים אחרים, כל אחד לבדו: ספירות המחקר, מה שנשמר בנושא, ופעילות הציבור. שום אחד מהם אינו מחושב מהאחר. */
function Ground({ axis }) {
  const ground = useMemo(() => revelationGround2029(axis), [axis]), { sole, top } = ground;
  return <details className="rv29-key rv29-ground"><summary>על מה זה נשען</summary><div>
    <section><h3>בסיס המחקר</h3><p>{count(ground.sums, "ביטוי אחד שהמנוע אימת", "ביטויים שונים שהמנוע אימת")}, {count(ground.items, "רישום אחד", "רישומים")}, {count(ground.sources.length, "סוג מקור אחד", "סוגי מקורות")}, {ground.people.length ? `${count(ground.people.length, "כותב אחד", "כותבים")}, ` : ""}{count(ground.years.length, "שנה אחת", "שנים")}.</p>
      {(sole || top) && <p className="rv29-quiet">{sole ? `הכול מאת ${sole}` : `${top.count} מתוך ${ground.items} הרישומים מאת ${top.name}`}. ריבוי רישומים של אותו כותב אינו ריבוי מקורות, ועצמאות המקורות טרם הוכרעה.</p>}
      {ground.missed > 0 && <p className="rv29-quiet">{count(ground.missed, "ביטוי אחד נכתב", "ביטויים נכתבו")} עם המספר, והמנוע מחשב {ground.missed === 1 ? "לו מספר אחר. התוצאה כתובה לידו" : "להם מספר אחר. התוצאה כתובה ליד כל אחד"}, בקשר המחקרי המוצע.</p>}
      {axis.cursor && <p className="rv29-quiet">הספירה היא של מה שנקרא עד כה. יש עוד ממצאי חוקרים, ואפשר לטעון אותם בתחתית הציר.</p>}</section>
    <section><h3>דירוג שנשמר בנושא</h3>{axis.rated.map((card) => <div key={card.slug} className="rv29-rated"><p className="rv29-doors"><Link to={card.href}>{card.name}</Link></p><ConvergenceRatings2029 quality={card.quality} meterScore={card.meter} highlightNumbers={card.highlights} numbers={card.numbers} /></div>)}
      {axis.rated.length ? <p className="rv29-quiet">איכות היא דירוג ידני. חוזק הוא מד ההתכנסות שנשמר בנושא. שניהם אינם נגזרים מהספירות שלידם.</p> : <p className="rv29-quiet">אין נושא מאושר שזה המספר הראשון שלו, ולכן אין לו דירוג ידני או מד שמור.</p>}</section>
    <section><h3>פעילות ציבורית</h3><p className="rv29-quiet">נמדדת במדים שמתחת לעץ. היא אינה חלק מהחוזק ואינה משנה את סדר החומר כאן.</p><p className="rv29-doors"><Link to="/world">לעץ ולמדים</Link></p></section>
  </div></details>;
}

/** העדשה: דרכים להביט באותו חומר. בחירה מצמצמת, אפשר לצרף בחירות מכמה עדשות, ולחיצה נוספת מסירה. */
function Lens({ axis, items, by, picks, go, choose }) {
  const lenses = useMemo(() => REVELATION_LENSES_2029.filter(([key]) => key === by || revelationLens2029(axis, key).length), [axis, by]), values = useMemo(() => revelationLens2029(axis, by, revelationPicked2029(axis, items, picks, by)), [axis, by, items, picks]), top = Math.max(1, ...values.map((one) => one.ids.length));
  return <div className="rv29-lens"><div role="group" aria-label="לפי מה מביטים" className="rv29-tabs">{lenses.map(([key, name]) => <button data-action-id="axis.lens" key={key} type="button" aria-pressed={key === by} onClick={() => go({ by: key === "time" ? null : key })}>{name}</button>)}</div>
    <div role="group" aria-label={`בחירה לפי ${REVELATION_LENSES_2029.find(([key]) => key === by)[1]}`} className="rv29-values" data-by={by}>{values.map((one) => <button data-action-id="axis.value" key={one.key} type="button" aria-pressed={picks.some((pick) => pick.lens === by && pick.key === one.key)} style={{ "--w": (one.ids.length / top).toFixed(2) }} onClick={() => choose(by, one.key)}>{by === "time" && <i className="rv29-dot" aria-hidden="true" />}{one.label}<small>{one.ids.length}</small></button>)}
      {!values.length && <span className="rv29-quiet">אין כאן רישום כזה.</span>}</div></div>;
}

export default function Revelation2029({ start = 2212, given = null, compact = false }) {
  const [params, setParams] = useSearchParams(), asked = Number(params.get("number")), number = Number.isSafeInteger(asked) && asked > 9 ? asked : start;
  const arrival = useNavigationType(); useState(() => { if (arrival !== "POP") openedLists.clear(); });
  const [axis, setAxis] = useState(() => given || (held?.axis.focus.number === number && Date.now() - held.at < FRESH ? held.axis : null)), [stage, setStage] = useState("קורא את התיעודים, הנושאים וההודעות"), [failed, setFailed] = useState(false), [tries, setTries] = useState(0);
  useEffect(() => {
    if (given) { setAxis(given); return undefined; }
    if (axis?.focus.number === number && !tries) return undefined;
    const stop = new AbortController();
    setAxis(null); setFailed(false);
    readRevelation2029((path) => readAnonymousSourceRows2029(path, stop.signal), number, { stage: setStage, findings: readRevelationFindings2029 }).then((next) => { if (stop.signal.aborted) return; if (!next.missing.length) held = { at: Date.now(), axis: next }; setAxis(next); }, () => stop.signal.aborted || setFailed(true));
    return () => stop.abort();
  }, [number, given, tries]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickOf = (key, list, other) => (list.some(([name]) => name === params.get(key)) ? params.get(key) : other);
  const way = RESEARCHER_HALLS_REVIEW ? pickOf("as", REVELATION_WAYS_2029, "whole") : "whole", whole = way === "whole", inHeart = whole && params.get("from") === "heart", by = pickOf("by", REVELATION_LENSES_2029, "time"), said = params.getAll("of").join("\n"), at = params.get("at"), cut = params.get("deep") === "1" ? "all" : pickOf("cut", REVELATION_CUTS_2029, "direct"), deep = cut === "all";
  const go = (patch, replace = false) => setParams((now) => { const next = new URLSearchParams(now); for (const [key, value] of Object.entries(patch)) { next.delete(key); for (const one of [value].flat()) if (one != null) next.append(key, one); } return next; }, { replace, preventScrollReset: true });
  const closed = useRef(null), toggleIn = (heart) => (id) => { const shut = id === at && heart === inHeart; closed.current = shut ? (heart ? "h-" : "") + id : null; go({ at: shut ? null : id, from: !shut && heart ? "heart" : null }, true); }, toggle = toggleIn(false), toggleHeart = toggleIn(true);
  // סגירה מחזירה לשורה שממנה הרישום נפתח
  useLayoutEffect(() => {
    if (at || !closed.current) return;
    const row = document.getElementById(`row-${closed.current}`) || document.getElementById(`rv-${closed.current}`), box = row?.getBoundingClientRect();
    closed.current = null;
    if (!row) return;
    if (box.top < 90 || box.top > window.innerHeight * .8) row.scrollIntoView({ block: "center", behavior: "instant" });
    (row.matches("button") ? row : row.querySelector("button[aria-expanded]"))?.focus({ preventScroll: true });
  }, [at]);
  // הבחירות נשמרות בכתובת, כל אחת עם העדשה שלה: of=time:2021
  const picks = useMemo(() => said.split("\n").filter(Boolean).map((one) => { const mark = one.indexOf(":"), lens = one.slice(0, mark); return REVELATION_LENSES_2029.some(([key]) => key === lens) ? { lens, key: one.slice(mark + 1) } : { lens: by, key: one }; }), [said]); // eslint-disable-line react-hooks/exhaustive-deps
  const write = (list) => go({ of: list.map((one) => `${one.lens}:${one.key}`) }), choose = (lens, key) => write(picks.some((one) => one.lens === lens && one.key === key) ? picks.filter((one) => one.lens !== lens || one.key !== key) : [...picks, { lens, key }]);
  const { items, say } = useMemo(() => (axis ? revelationCut2029(axis, cut) : { items: [], say: "" }), [axis, cut]), core = useMemo(() => (axis && cut === "new" ? revelationCut2029(axis, "direct").items : items), [axis, cut, items]); // הלב נשאר שלם גם כשמביטים רק במה שהתחדש
  const shown = useMemo(() => (axis && picks.length ? revelationPicked2029(axis, items, picks) : items), [axis, items, picks]);
  const [reading, setReading] = useState(false), [stuck, setStuck] = useState(false);
  const more = () => { setReading(true); setStuck(false); moreRevelation2029(axis, readRevelationFindings2029).then((next) => { if (!next.missing.length) held = { at: Date.now(), axis: next }; setAxis((now) => (now === axis ? next : now)); }, () => setStuck(true)).finally(() => setReading(false)); };
  const kept = at && axis && !inHeart ? axis.items.find((one) => one.id === at) : null, aside = kept && !shown.includes(kept) ? kept : null;
  // אחרי שינוי של תצוגה, עדשה או חזרה מדף אחר: הפריט הפתוח נשאר מול העיניים
  const placed = useRef(null);
  useEffect(() => {
    if (!axis || !at) return;
    const key = [way, by, said, cut, at, inHeart].join("|");
    if (placed.current === key) return;
    placed.current = key;
    requestAnimationFrame(() => { const node = document.getElementById(`rv-${inHeart ? "h-" : ""}${at}`); if (!node) return; const box = node.getBoundingClientRect(); if (box.top < 90 || box.top > window.innerHeight * .6) node.scrollIntoView({ block: "start", behavior: "instant" }); });
  }, [axis, way, by, said, cut, at, inHeart]);
  // קישור לשנה אחת (מהעולם, או כתובת ששותפה) מגיע אליה גם כשהחומר נטען אחרי הדף
  const { hash, key: visit } = useLocation(), arrived = useRef(null);
  useEffect(() => {
    if (!axis || compact || !/^#rv-year-\d{4}$/.test(hash) || arrived.current === visit) return;
    arrived.current = visit;
    requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start", behavior: "instant" }));
  }, [axis, compact, hash, visit]);

  if (failed) return <div className="r29 tr29 rv29"><p role="alert">הציר לא נטען כרגע.</p><p className="rv29-doors"><button data-action-id="axis.retry" type="button" onClick={() => setTries(tries + 1)}>ניסיון נוסף</button></p></div>;
  if (!axis) return <div className="r29 tr29 rv29" aria-busy="true"><div className="rv29-hold"><CanonicalProgress compact title={stage} /></div></div>;
  const { focus } = axis, same = (one) => { const sum = one.why.find((why) => why.sum)?.sum; return sum ? axis.items.filter((two) => two !== one && !two.spread && two.why.some((why) => why.sum?.phrase === sum.phrase)).slice(0, 12) : []; }, stationIn = (heart) => (one, more = {}) => { const open = one.id === at && heart === inHeart; return <Station one={one} place={heart ? "h-" : ""} again={open ? same(one) : []} focus={focus} open={open} toggle={heart ? toggleHeart : toggle} deep={deep} {...more} />; }, station = stationIn(false), dated = shown.map((one) => one.iso.slice(0, 4)).filter(Boolean).sort(), first = dated[0], last = dated.at(-1);
  if (!axis.items.length) return <div className="r29 tr29 rv29"><header className="rv29-heart"><Heart focus={focus} /></header><p className="rv29-quiet">עוד אין חומר ציבורי שמספיק לציר של {number}. מה שנרשם על המספר נמצא בדף שלו.</p><p className="rv29-doors"><Link to={`/number/${number}`}>לדף המספר {number}</Link></p></div>;
  const sources = new Set(shown.map((one) => one.source)).size, props = { axis, items: shown, at: inHeart ? null : at, pick: toggle, station };
  const address = (patch) => { const next = new URLSearchParams(); for (const [key, value] of Object.entries(patch)) next.set(key, value); return `/timeline?${next}`; };
  if (compact) return <div className="r29 tr29 rv29" data-compact><header className="rv29-heart"><Heart focus={focus} /><p className="rv29-say">{count(items.length, "רישום אחד", "רישומים")}{first === last ? `, מ־${first}` : `, מ־${first} ועד ${last}`}.</p></header>
    <ol className="rv29-short">{revelationGrowth2029(axis, items).map((year) => <li key={year.year}><Link to={`${address({ number: focus.number })}#rv-year-${year.year}`}><b dir="ltr">{year.year}</b><span>{year.codes[0] ? `הצופן ${year.codes[0]}` : rowName(leadsOf(year.items, 1)[0])}</span></Link></li>)}</ol>
    <p className="rv29-doors"><Link to={address({ number: focus.number })}>לציר המלא</Link></p></div>;
  const ways = RESEARCHER_HALLS_REVIEW ? <nav className="rv29-tabs rv29-ways" aria-label="חלופות להשוואה">{REVELATION_WAYS_2029.map(([key, name]) => <button data-action-id="axis.layout" key={key} type="button" aria-pressed={key === way} onClick={() => { go({ as: key === "whole" ? null : key, from: null }); window.scrollTo({ top: 0 }); }}>{name}</button>)}</nav> : null;
  return <div className="r29 tr29 rv29" dir="rtl" data-way={way}>
    {whole ? <><Meeting axis={axis} items={core} at={inHeart ? at : null} pick={toggleHeart} station={stationIn(true)} whole />{!focus.words && <Ground axis={axis} />}<h2 className="rv29-years">לאורך השנים</h2></> : ways}
    {!whole && way !== "meeting" && !focus.words && <header className="rv29-heart"><Heart focus={focus} /></header>}
    <div role="group" aria-label="מה להציג" className="rv29-tabs">{REVELATION_CUTS_2029.map(([key, name]) => <button data-action-id="axis.cut" key={key} type="button" aria-pressed={key === cut} onClick={() => go({ cut: key === "direct" ? null : key, deep: null })}>{name}</button>)}</div>
    <div className="rv29-told"><p className="rv29-quiet">{say}</p>
      <p className="rv29-say" role="status">{shown.length ? <>{count(shown.length, "רישום אחד", "רישומים")} {sources === 1 ? "ממקור אחד" : `מ־${sources} סוגי מקורות`}{first && (first === last ? `, מ־${first}` : `, מ־${first} ועד ${last}`)}.</> : "אין רישום שעונה על כל הבחירות יחד."}{axis.missing?.length > 0 && <> {axis.missing.join(", ")} לא נטענו כרגע.</>}</p></div>
    <Lens axis={axis} items={items} by={by} picks={picks} go={go} choose={choose} />
    {picks.length > 0 && <p className="rv29-picked" role="group" aria-label="הבחירות">{picks.map((one) => <button data-action-id="axis.remove" key={one.lens + one.key} type="button" aria-label={`הסרת ${one.key}`} onClick={() => choose(one.lens, one.key)}>{revelationLens2029(axis, one.lens).find((row) => row.key === one.key)?.label || one.key}<span aria-hidden="true">×</span></button>)}<button data-action-id="axis.reset" type="button" onClick={() => write([])}>להצגת הכול</button></p>}
    {aside && <div className="rv29-aside">{station(aside, { note: "הרישום שפתחת נשאר כאן. הוא אינו חלק מהבחירה הזאת." })}</div>}
    {way === "stream" ? <Stream {...props} /> : way === "meeting" ? <Meeting {...props} /> : cut === "new" ? <Fresh {...props} /> : <Axis {...props} whole={whole} />}
    {axis.cursor && <div className="rv29-further">{reading ? <CanonicalProgress compact title="קורא עוד ממצאי חוקרים" /> : <p className="rv29-doors"><button data-action-id="world.axisload" type="button" onClick={more}>{stuck ? "הקריאה לא הושלמה. לניסיון נוסף" : "לטעינת עוד ממצאי חוקרים"}</button></p>}</div>}
    <details className="rv29-key"><summary>מה אומר כל סימן</summary><dl>{REVELATION_KINDS_2029.map((kind) => <div key={kind.key}><dt><Mark kind={kind.key} />{kind.name}</dt><dd>{kind.say}</dd></div>)}</dl></details>
    <section className="rv29-deep" aria-labelledby="rv29-deep"><h3 id="rv29-deep">העמקה לבני ההיכל</h3>
      <p className="rv29-quiet">{deep ? "כל הרישומים מוצגים, גם אלה שהחישוב שבהם עוד לא אומת." : `${axis.items.length > core.length ? `${count(axis.items.length - core.length, "עוד רישום אחד שנושא", "רישומים נוספים שנושאים")} את המספר, ובכל רישום` : "בכל רישום"} גם המספרים, השיטות ובסיס התאריך.`}</p>
      <p className="rv29-doors"><button data-action-id="axis.depth" type="button" aria-pressed={deep} onClick={() => go({ cut: deep ? null : "all", deep: null })}>{deep ? "חזרה לקריאה הפשוטה" : "פתיחת ההעמקה"}</button></p>
    </section>
    {axis.companions.length > 0 && !given && <section className="rv29-deep" aria-labelledby="rv29-near"><h3 id="rv29-near">צירים שכנים</h3><p className="rv29-doors">{axis.companions.map((n) => <Link key={n} to={address({ number: n })}><bdi>{n}</bdi></Link>)}</p></section>}
    {whole && ways && <><p className="rv29-quiet">להשוואה בפריוויו בלבד</p>{ways}</>}
  </div>;
}
