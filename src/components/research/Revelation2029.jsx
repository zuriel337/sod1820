// 337 · ציר ההתגלות: איך מחקר אחד התפתח לאורך השנים. דף אחד: ההתכנסות בלב, ומתחתיה הציר משנה לשנה עם שש העדשות שלו (קבלה עיצובית 25.12.2026).
// שלוש התצוגות הקודמות נשמרות להשוואה, בפריוויו בלבד, בכתובת ?as=.
// המקום של הקורא נשמר בכתובת: המוקד, התצוגה, העדשה והפריט הפתוח. מעבר ביניהם אינו סוגר את הפריט, וחזרה אחורה מגיעה לאותה נקודה.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { readAnonymousSourceRows2029 } from "../../lib/readAnonymousSourceRows2029.js";
import { galThumb } from "../../lib/img.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { REVELATION_KINDS_2029, REVELATION_LENSES_2029, revelationGrowth2029, revelationKind2029, revelationLens2029, revelationMeetings2029, revelationRays2029, revelationWhen2029, sumMethods2029 } from "../../lib/research/revelation2029.js";
import { readRevelation2029, readRevelationPost2029 } from "../../lib/research/revelationRead2029.js";
import { RESEARCHER_HALLS_REVIEW } from "../contributor2029/hall/hallSwitch2029.js";
import { ResearchText2029 } from "./ResearchNumbers2029.jsx";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import "../experience2029/royal2029.css";
import "./realityTreasury2029.css";
import "./revelation2029.css";

export const REVELATION_WAYS_2029 = Object.freeze([["whole", "הציר עם ההתכנסות"], ["stream", "הזרם החכם"], ["axis", "הציר לבדו"], ["meeting", "ההתכנסות לבדה"]]);
const FRESH = 12e4; // חזרה אחורה מפוסט או מתיעוד, בתוך שתי דקות, פותחת את אותו ציר בלי קריאה נוספת
let held = null;
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const RANK = ["sum", "date", "link", "read", "fact"];
const strongest = (one) => [...one.why].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));

const MARKS = {
  fact: <circle cx="10" cy="10" r="4.6" fill="currentColor" stroke="none" />,
  sum: <path d="M4 7.5h12M4 12.5h12" />,
  date: <path d="M13.6 3.6a7 7 0 1 0 0 12.8 5.6 5.6 0 0 1 0-12.8Z" />,
  link: <><circle cx="4.4" cy="10" r="2.2" /><circle cx="15.6" cy="10" r="2.2" /><path d="M8 10h4" strokeDasharray="1.5 1.6" /></>,
  read: <path d="M4 12.5c0-3.4 1.6-5.6 4.2-6.6M4 12.5a2 2 0 1 0 2-2M11.4 12.5c0-3.4 1.6-5.6 4.2-6.6M11.4 12.5a2 2 0 1 0 2-2" />,
};
export const Mark = ({ kind }) => <svg className="rv29-mark" data-kind={kind} viewBox="0 0 20 20" aria-hidden="true">{MARKS[kind]}</svg>;
const Sum = ({ sum }) => <><GemExpression2029 phrase={sum.phrase} value={sum.value} method={sum.methods.length === 1 ? sum.methods[0] : null} /> <GemValue2029 value={sum.value} phrase={sum.phrase} method={sum.methods.length === 1 ? sum.methods[0] : null} />{sum.methods[0] !== "רגיל" || sum.methods.length > 1 ? <small> {sumMethods2029(sum.methods)}</small> : null}</>;
const Why = ({ why, full = false }) => <span className="rv29-why" data-kind={why.kind}><Mark kind={why.kind} /><span>{full && <b>{revelationKind2029(why.kind).name}</b>}{why.sum ? <Sum sum={why.sum} /> : <ResearchText2029 text={why.text} />}</span></span>;
const When = ({ one }) => { const when = revelationWhen2029(one); return <span className="rv29-when" title={when.basis || undefined}>{one.iso && one.precision === "day" ? <time dateTime={one.iso}>{when.text} <bdi>{when.civil}</bdi></time> : when.text}</span>; };
// כותרת של פוסט ישן מחברת כמה נושאים בקו: הראשון הוא השם, והשאר נשארים מתחתיו. שום מילה אינה יורדת.
// בלי כותרת, השורה הראשונה שיש בה תוכן היא השם. בס"ד ושם הכותב נשארים במקומם ואינם הופכים לשם.
const nameRow = (one) => one.words.split("\n").findIndex((row) => row.trim() && !/^ב["״]?ס["״]?ד\.?$/u.test(row.trim()) && !one.people.includes(row.trim()));
const headed = (one) => { const [name, ...rest] = (one.title || "").split(/\s\|\s/u); return { name: name || (one.words ? one.words.split("\n")[nameRow(one)] : "") || (one.why.find((why) => why.sum)?.text ?? "תיעוד"), rest: rest.join(" | ") }; };
// שם קצר לשורה: צופן עם הדילוג ומי שמצא אותו, ועדכון ישן בלי שם משלו לפי הגימטריה שאומתה בו
const rowName = (one) => { const { name } = headed(one), sum = one.why.find((why) => why.sum)?.sum; return one.type === "cipher" ? `${name}, דילוג ${one.skip}${one.people.length ? `, ${one.people[0]}` : ""}` : sum && /^עדכון/u.test(name) ? `${sum.phrase} = ${sum.value}` : name; };
const OPENS = { event: null, picture: "לתיעוד", post: "לפוסט", cipher: "לצופן", message: "להודעה", topic: "לנושא", insight: "לתובנה" };

/** פריט אחד של הציר. סגור: מה זה, מתי, ולמה הוא כאן. פתוח: המילים המלאות, כל הסיבות לפי דרגתן, ומה שכתוב במקור עצמו. */
function Station({ one, focus, open, toggle, deep, place = "", lead = false, note = null, again = [] }) { // place: "h-" כשהפריט נפתח בלב. אותו פריט יכול לעמוד גם על הציר, ולכן לכל מקום מזהה משלו
  const { name, rest } = headed(one), reasons = strongest(one), at = one.title ? -1 : nameRow(one), said = one.title ? one.words : one.words.split("\n").filter((row, i) => row.trim() && i > at && !one.people.includes(row.trim())).join("\n"), above = one.title ? "" : one.words.split("\n").slice(0, Math.max(0, at)).filter((row) => row.trim() && !one.people.includes(row.trim())).join("\n"); // בלי כותרת, השורה הראשונה היא השם, והשאר ממשיך אחריה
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
    {open && <div className="rv29-all">{one.why.map((why, i) => <Why key={i} why={why} full />)}</div>}
    <p className="rv29-doors"><button type="button" aria-expanded={open} onClick={() => toggle(one.id)}>{open ? "סגירת החיבורים" : "החיבורים שהמערכת מציעה"}</button>{one.href && <Link to={one.href}>לתובנה</Link>}</p>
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
      {one.why.map((why, i) => <Why key={i} why={why} full />)}
      {one.sums.filter((sum) => sum.value !== focus.number).length > 0 && <p className="rv29-more"><b>עוד גימטריות שנכתבו כאן</b>{one.sums.filter((sum) => sum.value !== focus.number).map((sum) => <span key={sum.phrase + sum.value}><Sum sum={sum} /></span>)}</p>}
      {one.post && quotes === null && <p className="rv29-quiet" role="status">קורא מה כתוב בפוסט…</p>}
      {quotes?.length > 0 && <blockquote><b>כתוב בפוסט</b>{quotes.map((row) => <p key={row}><ResearchText2029 text={row} /></p>)}</blockquote>}
      {deep && one.numbers.length > 0 && <p className="rv29-more"><b>כל המספרים שנרשמו</b>{one.numbers.filter((n) => n > 9).slice(0, 24).map((n) => <GemValue2029 key={n} value={n} />)}</p>}
      {deep && one.basis && <p className="rv29-quiet">{one.basis}</p>}
      {again.length > 0 && <div className="rv29-rows"><b className="rv29-again">אותו ביטוי נרשם גם כאן</b>{again.map((two) => <Row key={two.id} one={two} pick={toggle} place={`${place}again-`} />)}</div>}
      {one.sources?.length > 0 && <p className="rv29-doors">{one.sources.map((source) => <a key={source.href} href={source.href} target="_blank" rel="noreferrer">{source.name}</a>)}</p>}
    </div> : <div className="rv29-reasons">{(reasons.some((why) => why.kind !== "fact") ? reasons.filter((why) => why.kind !== "fact") : reasons.slice(0, 1)).slice(0, lead ? 2 : 1).map((why, i) => <Why key={i} why={why} />)}</div>}
    <p className="rv29-doors"><button type="button" aria-expanded={open} onClick={() => toggle(one.id)}>{open ? "סגירה" : "למה זה כאן"}</button>{one.href && OPENS[one.type] && <Link to={one.href}>{OPENS[one.type]}</Link>}</p>
  </article>;
}

const Row = ({ one, pick, text, more = 0, place = "" }) => <button type="button" className="rv29-row" id={`row-${place}${one.id}`} onClick={() => pick(one.id)}><bdi>{one.iso.slice(0, 4) || "—"}</bdi><span>{text || rowName(one)}{more > 0 && <small> ועוד {more === 1 ? "רישום" : `${more} רישומים`}</small>}</span></button>;
function Rest({ items, pick, first = 4, name = "עוד" }) {
  const [take, setTake] = useState(first), more = items.length - take;
  return <>{items.slice(0, take).map((one) => <Row key={one.id} one={one} pick={pick} />)}
    {more > 0 && <button type="button" className="rv29-next" onClick={() => setTake(items.length)}>{name} {more}</button>}</>;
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
      <ol className="rv29-before" aria-label="מה עוד נפגש כאן" tabIndex={0}>{others.map((one) => <li key={one.id}><button type="button" onClick={() => pick(one.id)}><bdi>{one.iso.slice(0, 4) || "—"}</bdi>
        {one.picture ? <img src={galThumb({ thumb_url: one.thumb, image_url: one.picture }, 320)} alt="" loading="lazy" decoding="async" /> : null}<span>{rowName(one)}</span></button></li>)}</ol>
    </section>; })}
    {rest.length > 0 && <section className="rv29-meet" aria-label="עוד על הציר"><header><h3>עוד על הציר</h3></header><div className="rv29-rows">{rest.map((one) => (one.id === at ? <React.Fragment key={one.id}>{station(one)}</React.Fragment> : <Row key={one.id} one={one} pick={pick} />))}</div></section>}
  </div>;
}

// מי מייצג שנה בקריאה הראשונה: אחד מכל סוג של ראיה, קודם מה שנרשם ביום עצמו ומה שיש לו תמונה. השאר מאחורי לחיצה, ולא נעלמים.
function leadsOf(items, take) {
  const tests = [(one) => one.type === "insight", (one) => one.type === "event", (one) => one.type === "cipher", (one) => one.why.some((why) => why.kind === "date" && why.text.startsWith("נרשם")), (one) => one.picture && one.why.some((why) => why.sum), (one) => one.type === "post" && one.why.some((why) => why.code), (one) => one.type === "message", (one) => one.type === "topic", (one) => one.type === "post", () => true, () => true, () => true, () => true];
  const picked = [];
  for (const test of tests) { if (picked.length >= take) break; const next = items.find((one) => !picked.includes(one) && test(one)); if (next) picked.push(next); }
  return items.filter((one) => picked.includes(one));
}
const Growth = ({ year, focus }) => {
  const [all, setAll] = useState(false), sums = all ? year.sums : year.sums.slice(0, 3);
  if (!year.sums.length && !year.codes.length && !year.numbers.length && !year.people.length) return null;
  return <p className="rv29-growth"><b>נכנס למחקר</b>{year.codes.map((code) => <span key={code}>הצופן {code}</span>)}{sums.map((sum) => <span key={sum.phrase}><GemExpression2029 phrase={sum.phrase} value={sum.value} method={sum.methods.length === 1 ? sum.methods[0] : null} /></span>)}
    {year.sums.length > sums.length && <button type="button" onClick={() => setAll(true)}>ועוד {year.sums.length - sums.length} ביטויים של {focus.numbers.join(" ו־")}</button>}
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
      {center && (whole ? <p className="rv29-doors"><button type="button" onClick={() => document.getElementById("rv-heart")?.scrollIntoView({ block: "start" })}>כאן עומדת התובנה שבלב הציר</button></p> : <div className="rv29-center">{station(center)}</div>)}
      {year.items.some((one) => !shown.includes(one) && one !== center) && <div className="rv29-rows"><Rest items={year.items.filter((one) => !shown.includes(one) && one !== center)} pick={pick} first={0} name={`עוד מ־${year.year}:`} /></div>}
    </section>; })}
    {undated.length > 0 && <section className="rv29-year"><h3>בלי תאריך מאומת</h3><Sides items={undated} station={station} /></section>}
  </div>;
}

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
  return <div className="rv29-meeting" id={whole ? "rv-heart" : undefined} data-whole={whole || undefined} data-narrow={branches ? "" : undefined} ref={box}>
    {threads.length > 0 && <svg className="rv29-threads" aria-hidden="true">{threads.map((one) => <path key={one.kind} data-kind={one.kind} d={one.d} />)}</svg>}
    <div className="rv29-core" data-words={focus.words ? "" : undefined}>{focus.words ? <><InsightLeaf2029 text={focus.words} numbers={focus.wordNumbers} data-size="open" /><p className="rv29-line"><span className="rv29-when">{focus.status}</span></p></> : <Heart focus={focus} />}</div>
    {risen && <div className="rv29-risen">{station(risen)}</div>}
    {branches && <div className="rv29-branches" role="group" aria-label="החומר לפי דרגת הראיה">{branches.map((ray) => <button key={ray.key} type="button" data-ray={ray.key} aria-pressed={ray === ray1} onClick={() => setChosen(ray.key)}><Mark kind={ray.key} /><span>{ray.name}</span></button>)}</div>}
    {ray1 && <section key={ray1.key} aria-label={ray1.name}><p className="rv29-quiet">{ray1.say}</p>{ray1.key === "fact" && <Calendar axis={axis} />}<Ray rows={ray1.rows} at={at} pick={pick} station={station} place={place} first={3} /></section>}
    {!branches && rays.map((ray) => <section key={ray.key} data-ray={ray.key} aria-label={ray.name}><header><Mark kind={ray.key} /><h3>{ray.name}</h3><p>{ray.say}</p></header>
      {ray.key === "fact" && <Calendar axis={axis} />}
      <Ray rows={ray.rows} at={wide ? null : at} pick={pick} station={station} place={place} first={whole ? 3 : 5} /></section>)}
  </div>;
}
function Ray({ rows, at, pick, station, place = "", first = 5 }) {
  const [take, setTake] = useState(Math.max(first, rows.filter((row) => row.own).length + (first > 3 ? 3 : 0))), holds = (row) => !row.own && (row.item.id === at || row.more?.some((one) => one.id === at)), shown = rows.slice(0, take), chosen = rows.find(holds);
  const text = ({ why, item }) => (why.sum ? `${why.sum.phrase} (${sumMethods2029(why.sum.methods)})` : item.type === "topic" && why.kind === "read" ? why.text : null);
  return <div className="rv29-rows">{(chosen && !shown.includes(chosen) ? [...shown, chosen] : shown).map((row, i) => (row.own ? <p key={i} className="rv29-own"><Why why={row.why} /></p>
    : holds(row) ? <React.Fragment key={row.item.id}>{station([row.item, ...(row.more || [])].find((one) => one.id === at))}</React.Fragment> : <Row key={row.item.id} one={row.item} pick={pick} text={text(row)} more={row.more?.length} place={place} />))}
    {rows.length > take && <button type="button" className="rv29-next" onClick={() => setTake(rows.length)}>עוד {rows.length - take}</button>}</div>;
}

const Heart = ({ focus }) => <><GemValue2029 value={focus.number} className="r29-medal rv29-stone" data-long={focus.number > 999 || undefined}><span dir="ltr">{focus.number}</span></GemValue2029>
  {focus.title && <p className="rv29-phrase"><GemExpression2029 phrase={focus.title.phrase} value={focus.number} method={focus.title.methods[0]} /><small>{sumMethods2029(focus.title.methods)}</small></p>}</>;
// מה הלוח אומר, ולא יותר: מתי היום הלועזי והיום העברי היו אותו יום על הציר, ומה המצב בשנה האחרונה שבו.
function Calendar({ axis: { focus, calendar } }) {
  const same = calendar.filter((one) => one.same).map((one) => one.year), last = calendar.at(-1);
  if (!last || !focus.day || !focus.hebrew) return null;
  const own = formatFullContentCardDate(last.civil), other = last.hebrew && formatFullContentCardDate(last.hebrew);
  return <p className="rv29-calendar">{same.length > 0 && <>מבין השנים שעל הציר, {focus.day.text} ו{focus.hebrew.text} היו אותו יום {same.map((year) => `ב־${year}`).join(" ו")}. </>}{!last.same && own && other && <>ב־{last.year} חל {focus.day.text} ב{own.hebrew}, ו{focus.hebrew.text} חל ב־<bdi>{other.gregorian}</bdi>.</>}</p>;
}

/** העדשה: שש דרכים להביט באותו חומר. בחירה מצמצמת, ולחיצה נוספת מחזירה הכול. */
function Lens({ axis, items, by, of, go }) {
  const values = useMemo(() => revelationLens2029(axis, by, items), [axis, by, items]), top = Math.max(1, ...values.map((one) => one.ids.length));
  return <div className="rv29-lens"><div role="group" aria-label="לפי מה מביטים" className="rv29-tabs">{REVELATION_LENSES_2029.map(([key, name]) => <button key={key} type="button" aria-pressed={key === by} onClick={() => go({ by: key === "time" ? null : key, of: null })}>{name}</button>)}</div>
    <div role="group" aria-label={`בחירה לפי ${REVELATION_LENSES_2029.find(([key]) => key === by)[1]}`} className="rv29-values" data-by={by}>{values.map((one) => <button key={one.key} type="button" aria-pressed={one.key === of} style={{ "--w": (one.ids.length / top).toFixed(2) }} onClick={() => go({ of: one.key === of ? null : one.key })}>{by === "time" && <i className="rv29-dot" aria-hidden="true" />}{one.label}<small>{one.ids.length}</small></button>)}
      {!values.length && <span className="rv29-quiet">אין על הציר הזה רישום כזה.</span>}</div></div>;
}

export default function Revelation2029({ start = 2212, given = null, compact = false }) {
  const [params, setParams] = useSearchParams(), asked = Number(params.get("number")), number = Number.isSafeInteger(asked) && asked > 9 ? asked : start;
  const [axis, setAxis] = useState(() => given || (held?.axis.focus.number === number && Date.now() - held.at < FRESH ? held.axis : null)), [stage, setStage] = useState("קורא את התיעודים, הנושאים וההודעות"), [failed, setFailed] = useState(false), [tries, setTries] = useState(0);
  useEffect(() => {
    if (given) { setAxis(given); return undefined; }
    if (axis?.focus.number === number && !tries) return undefined;
    const stop = new AbortController();
    setAxis(null); setFailed(false);
    readRevelation2029((path) => readAnonymousSourceRows2029(path, stop.signal), number, { stage: setStage }).then((next) => { if (stop.signal.aborted) return; if (!next.missing.length) held = { at: Date.now(), axis: next }; setAxis(next); }, () => stop.signal.aborted || setFailed(true));
    return () => stop.abort();
  }, [number, given, tries]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickOf = (key, list, other) => (list.some(([name]) => name === params.get(key)) ? params.get(key) : other);
  const way = pickOf("as", REVELATION_WAYS_2029, "whole"), whole = way === "whole", inHeart = whole && params.get("from") === "heart", by = pickOf("by", REVELATION_LENSES_2029, "time"), of = params.get("of"), at = params.get("at"), deep = params.get("deep") === "1";
  const go = (patch, replace = false) => setParams((now) => { const next = new URLSearchParams(now); for (const [key, value] of Object.entries(patch)) if (value == null) next.delete(key); else next.set(key, value); return next; }, { replace, preventScrollReset: true });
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
  const items = useMemo(() => (axis ? axis.items.filter((one) => deep || one.open) : []), [axis, deep]);
  const group = useMemo(() => (axis && of ? revelationLens2029(axis, by, items).find((one) => one.key === of) : null), [axis, by, of, items]);
  const shown = useMemo(() => (group ? items.filter((one) => group.ids.includes(one.id)) : items), [items, group]);
  const kept = at && axis && !inHeart ? axis.items.find((one) => one.id === at) : null, aside = kept && !shown.includes(kept) ? kept : null;
  // אחרי שינוי של תצוגה, עדשה או חזרה מדף אחר: הפריט הפתוח נשאר מול העיניים
  const placed = useRef(null);
  useEffect(() => {
    if (!axis || !at) return;
    const key = [way, by, of, deep, at, inHeart].join("|");
    if (placed.current === key) return;
    placed.current = key;
    requestAnimationFrame(() => { const node = document.getElementById(`rv-${inHeart ? "h-" : ""}${at}`); if (!node) return; const box = node.getBoundingClientRect(); if (box.top < 90 || box.top > window.innerHeight * .6) node.scrollIntoView({ block: "start", behavior: "instant" }); });
  }, [axis, way, by, of, deep, at, inHeart]);
  // קישור לשנה אחת (מהעולם, או כתובת ששותפה) מגיע אליה גם כשהחומר נטען אחרי הדף
  const { hash, key: visit } = useLocation(), arrived = useRef(null);
  useEffect(() => {
    if (!axis || compact || !/^#rv-year-\d{4}$/.test(hash) || arrived.current === visit) return;
    arrived.current = visit;
    requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start", behavior: "instant" }));
  }, [axis, compact, hash, visit]);

  if (failed) return <div className="r29 tr29 rv29"><p role="alert">הציר לא נטען כרגע.</p><p className="rv29-doors"><button type="button" onClick={() => setTries(tries + 1)}>ניסיון נוסף</button></p></div>;
  if (!axis) return <div className="r29 tr29 rv29" aria-busy="true"><div className="rv29-hold"><CanonicalProgress compact title={stage} /></div></div>;
  const { focus } = axis, same = (one) => { const sum = one.why.find((why) => why.sum)?.sum; return sum ? axis.items.filter((two) => two !== one && !two.spread && two.why.some((why) => why.sum?.phrase === sum.phrase)).slice(0, 12) : []; }, stationIn = (heart) => (one, more = {}) => { const open = one.id === at && heart === inHeart; return <Station one={one} place={heart ? "h-" : ""} again={open ? same(one) : []} focus={focus} open={open} toggle={heart ? toggleHeart : toggle} deep={deep} {...more} />; }, station = stationIn(false), dated = items.map((one) => one.iso.slice(0, 4)).filter(Boolean), first = dated[0], last = dated.at(-1);
  if (axis.items.length < 2) return <div className="r29 tr29 rv29"><header className="rv29-heart"><Heart focus={focus} /></header><p className="rv29-quiet">עוד אין חומר ציבורי שמספיק לציר של {number}.</p></div>;
  const sources = new Set(items.map((one) => one.source)).size, props = { axis, items: shown, at: inHeart ? null : at, pick: toggle, station };
  const address = (patch) => { const next = new URLSearchParams(); for (const [key, value] of Object.entries(patch)) next.set(key, value); return `/timeline?${next}`; };
  if (compact) return <div className="r29 tr29 rv29" data-compact><header className="rv29-heart"><Heart focus={focus} /><p className="rv29-say">{items.length} רישומים, מ־{first} ועד {last}.</p></header>
    <ol className="rv29-short">{revelationGrowth2029(axis, items).map((year) => <li key={year.year}><Link to={`${address({ number: focus.number })}#rv-year-${year.year}`}><b dir="ltr">{year.year}</b><span>{year.codes[0] ? `הצופן ${year.codes[0]}` : rowName(leadsOf(year.items, 1)[0])}</span></Link></li>)}</ol>
    <p className="rv29-doors"><Link to={address({ number: focus.number })}>לציר המלא</Link></p></div>;
  const ways = RESEARCHER_HALLS_REVIEW ? <nav className="rv29-tabs rv29-ways" aria-label="חלופות להשוואה">{REVELATION_WAYS_2029.map(([key, name]) => <button key={key} type="button" aria-pressed={key === way} onClick={() => { go({ as: key === "whole" ? null : key, from: null }); window.scrollTo({ top: 0 }); }}>{name}</button>)}</nav> : null;
  return <div className="r29 tr29 rv29" dir="rtl" data-way={way}>
    {whole ? <><Meeting axis={axis} items={items} at={inHeart ? at : null} pick={toggleHeart} station={stationIn(true)} whole /><h2 className="rv29-years">לאורך השנים</h2></> : ways}
    {!whole && way !== "meeting" && !focus.words && <header className="rv29-heart"><Heart focus={focus} /></header>}
    <p className="rv29-say">{items.length} רישומים {sources === 1 ? "ממקור אחד" : `מ־${sources} מקורות`}, מ־{first} ועד {last}.{axis.missing?.length > 0 && <> {axis.missing.join(", ")} לא נטענו כרגע.</>}</p>
    <Lens axis={axis} items={items} by={by} of={of} go={go} />
    {group && <p className="rv29-quiet" role="status">{count(shown.length, "רישום אחד", "רישומים")}: {group.label}. <button type="button" className="rv29-next" onClick={() => go({ of: null })}>להצגת הכול</button></p>}
    {aside && <div className="rv29-aside">{station(aside, { note: "הרישום שפתחת נשאר כאן. הוא אינו חלק מהבחירה הזאת." })}</div>}
    {way === "stream" ? <Stream {...props} /> : way === "meeting" ? <Meeting {...props} /> : <Axis {...props} whole={whole} />}
    <details className="rv29-key"><summary>מה אומר כל סימן</summary><dl>{REVELATION_KINDS_2029.map((kind) => <div key={kind.key}><dt><Mark kind={kind.key} />{kind.name}</dt><dd>{kind.say}</dd></div>)}</dl></details>
    <section className="rv29-deep" aria-labelledby="rv29-deep"><h3 id="rv29-deep">העמקה לבני ההיכל</h3>
      <p className="rv29-quiet">{deep ? "כל הרישומים מוצגים, גם אלה שהחישוב שבהם עוד לא אומת." : `עוד ${axis.items.length - items.length} רישומים שנושאים את המספר, ובכל רישום גם המספרים, השיטות ובסיס התאריך.`}</p>
      <p className="rv29-doors"><button type="button" aria-pressed={deep} onClick={() => go({ deep: deep ? null : 1 })}>{deep ? "חזרה לקריאה הפשוטה" : "פתיחת ההעמקה"}</button></p>
    </section>
    {axis.companions.length > 0 && !given && <section className="rv29-deep" aria-labelledby="rv29-near"><h3 id="rv29-near">צירים שכנים</h3><p className="rv29-doors">{axis.companions.map((n) => <Link key={n} to={address({ number: n })}><bdi>{n}</bdi></Link>)}</p></section>}
    {whole && ways && <><p className="rv29-quiet">להשוואה בפריוויו בלבד</p>{ways}</>}
  </div>;
}
