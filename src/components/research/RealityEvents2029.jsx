// 337 · זרם המציאות כזרם של אירועים: מה קרה, התמונה השלמה והמילים כפי שנכתבו, ומה נפגש סביבם.
// החדש ביותר עומד בראש, במלואו. מתחתיו האירועים יורדים על חוט אור אחד, מהחדש לישן. אותם תיעודים, אותו סדר ואותן כתובות כמו בספר ובאוצר.
// מה שנכתב על האירוע ומה שהמערכת מצאה סביבו עומדים בנפרד, ולכל מפגש כתוב באיזו דרגה הוא.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { thumb } from "../../lib/img.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { momentCarriers2029, momentCenter2029, momentGatherings2029, momentMeetings2029, momentWhen2029, momentWords2029, realityMoments2029 } from "../../lib/research/realityMoments2029.js";
import { treasuryFace2029 } from "../../lib/research/realityTreasury2029.js";
import { arrowsInOrder2029, briefLines2029 } from "../../lib/research/treasuryRecord2029.js";
import { recordContext2029 } from "../../lib/research/galleryHistory2029.js";
import { NumberLink2029, NumberOrigin2029, NumberPlace2029, ResearchText2029 } from "./ResearchNumbers2029.jsx";
import { ordinaryClick } from "./RealityHallParts2029.jsx";
import { RecordPicture, RecordText, useRecords2029 } from "./RealityRecord2029.jsx";
import RecordContext2029 from "./RecordContext2029.jsx";
import { Mark } from "./RevelationMark2029.jsx";
import "./realityEvents2029.css";

const STEP = 10, SAME_DAY = 3;
const TO_TOP = Object.freeze({ treasury: "top" });
// חזרה אחורה מתיעוד, ממספר או מנושא מוצאת את אותו אורך של זרם ואת אותם אירועים פתוחים
const kept = { key: "", from: 0, take: STEP, left: null };
const opened = new Set();
const long = (n) => String(n).length > 3 || undefined;
const titleOf = (doc) => momentWords2029(doc).title || momentWords2029(doc).lines[0]?.text || "";

const When = ({ doc, portion }) => {
  const when = momentWhen2029(doc), week = when.dated && portion ? portion(doc.date.iso) : null;
  return <p className="re29-when">
    {when.hebrew ? <><time dateTime={when.dateTime}><b>{when.hebrew}</b> <bdi>{when.civil}</bdi></time><span>{when.say}</span></> : <span>{when.partial ? <bdi>{when.partial}</bdi> : "תאריך לא נרשם"}</span>}
    {!when.dated && when.hebrew && <span>{when.partial ? <>נרשם רק <bdi>{when.partial}</bdi></> : "יום האירוע לא נרשם"}</span>}
    {week && <span>פרשת {week.name}</span>}
    {when.added && <span>נוסף לזרם <bdi>{when.added.civil}</bdi></span>}
  </p>;
};

/** תיעוד אחר, קטן: התמונה עם המילים שלה. לחיצה פותחת אותו כמו כל תיעוד. */
const Other = ({ doc, stage, year = false, id = false }) => <a id={id ? `treasury-open-${doc.id}` : undefined} className="re29-other" href={doc.href} onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}>
  {doc.url && <img src={thumb(doc.url, 220, 70)} alt="" loading="lazy" decoding="async" />}
  <span>{year && <bdi>{doc.date.iso.slice(0, 4)}</bdi>}<span>{titleOf(doc) || (momentCenter2029(doc)[0] ? `תיעוד על ${momentCenter2029(doc)[0]}` : "תיעוד בתמונה")}</span></span>
</a>;

/** מה נפגש סביב האירוע. שכבה של המערכת, נפרדת מהמילים. */
function Meetings({ doc, rest, state, stage, portion, carriers, hrefFor, full }) {
  const rows = useMemo(() => {
    const found = momentMeetings2029(doc, state.docs, { portion }), sums = found.filter((one) => one.kind === "sum"), out = [];
    // מי שנוספה יחד עם התמונה כבר עומדת לידה, ואינה מוצגת שוב כמפגש
    const day = (found.find((one) => one.key === "day")?.docs || []).filter((one) => !rest || rest(one));
    if (sums.length) {
      const first = sums.filter((one) => momentCenter2029(doc).includes(one.value)), shown = (first.length ? first : sums).slice(0, full ? 2 : 1), rest = sums.reduce((n, one) => n + one.sums.length, 0) - shown.reduce((n, one) => n + one.sums.length, 0);
      out.push({ kind: "sum", key: "sums", name: "המנוע אימת", body: <>{shown.map((one) => <span key={one.value} className="re29-sum">{one.sums.map((sum) => sum.phrase).join(" = ")} = <bdi>{one.value}</bdi></span>)}{rest > 0 && <small>ועוד {rest} גימטריות שנכתבו כאן</small>}</> });
    }
    for (const one of found.filter((row) => row.rows)) out.push({ kind: "date", key: one.key, name: one.key === "hebrew" ? `גם ב${momentWhen2029(doc).hebrew.split(" ").slice(0, 2).join(" ").replace(/^/, "־")} בשנה אחרת, עם ${one.rows[0].numbers[0]} במרכז` : `גם ב־${Number(doc.date.iso.slice(8))}.${Number(doc.date.iso.slice(5, 7))} בשנה אחרת, עם ${one.rows[0].numbers[0]} במרכז`, body: one.rows.slice(0, full ? 2 : 1).map((row) => <Other key={row.doc.id} doc={row.doc} stage={stage} year />) });
    if (day.length && doc.arrived) out.push({ kind: "fact", key: "day", name: "באותו יום", body: day.slice(0, full ? 2 : 1).map((other) => <Other key={other.id} doc={other} stage={stage} />) });
    const topics = found.filter((one) => one.topic);
    if (topics.length) out.push({ kind: "link", key: "topics", name: "נבחר לנושא", body: topics.slice(0, 2).map(({ topic }) => <Link key={topic.slug} to={`/topic/${topic.slug}`}>{arrowsInOrder2029(topic.title)}</Link>) });
    const number = momentCenter2029(doc).find((n) => n > 9), times = number ? carriers(number) : 0;
    if (times > 1) out.push({ kind: "link", key: "number", name: "אותו מספר", body: <Link to={hrefFor({ nums: number }, true)} state={TO_TOP}>{times} תיעודים עם <bdi>{number}</bdi></Link> });
    return full ? out.slice(0, 5) : out.filter((one) => one.key !== "sums").slice(0, 2);
  }, [doc, state.docs, portion, full, rest]);
  if (!rows.length) return null;
  return <aside className="re29-meet" data-full={full || undefined} aria-label="מה נפגש סביב האירוע, לפי המערכת">
    {full && <h4>מה נפגש סביב האירוע</h4>}
    <ul>{rows.map((row) => <li key={row.key} data-kind={row.kind}><Mark kind={row.kind} /><b>{row.name}</b><div>{row.body}</div></li>)}</ul>
  </aside>;
}

function Event({ moment, asked, family, sets, state, lens, stage, hrefFor, portion, carriers, heart = false, eager = false }) {
  const doc = moment.docs.find((one) => stage.keeps(one)) || moment.docs[0];
  // התמונות שנוספו יחד עם זו עומדות יחד, ליד המילים. מה שנשאר הוא תיעודים אחרים מאותו יום.
  const apart = useMemo(() => { const group = recordContext2029(doc, state.docs)?.group || []; return (one) => one !== doc && !group.includes(one); }, [doc, state.docs]);
  const rest = useMemo(() => moment.docs.filter(apart), [moment, apart]);
  const [open, setOpen] = useState(() => heart || opened.has(doc.id)), [all, setAll] = useState(false);
  const { title, lines } = useMemo(() => momentWords2029(doc), [doc]);
  const known = useMemo(() => new Set([...doc.primaries, ...doc.values]), [doc]);
  const toggle = () => { if (open) opened.delete(doc.id); else opened.add(doc.id); setOpen(!open); };
  const short = lines.every((line) => line.text.length <= 300); // המילים ממורכזות סביב החוט; רק פסקה ארוכה מאוד נשארת מיושרת לקריאה
  // המספר שביקשו עומד על החוט גם כשהוא רשום באירוע ואינו המרכז שלו: כך רואים למה האירוע כאן
  const numbers = [...new Set([...asked.filter((n) => known.has(n)), ...momentCenter2029(doc)])].slice(0, 2), Title = heart ? "h3" : "h4";
  return (
    <article className="re29-event" data-event={doc.id} data-heart={heart || undefined} data-words={doc.url ? undefined : ""} data-short={short || undefined} aria-label={title || undefined}>
      <NumberOrigin2029.Provider value={stage.origin(doc)}><NumberPlace2029.Provider value={doc.id}>
        <header>
          <When doc={doc} portion={portion} />
          {title && <Title><ResearchText2029 text={title} numbers={known} /></Title>}
        </header>
        <p className="re29-node">{numbers.length ? numbers.map((n) => <NumberLink2029 key={n} value={n} className="r29-medal" data-long={long(n)} data-huge={n > 99999 || undefined} />) : <i aria-hidden="true" />}</p>
      </NumberPlace2029.Provider></NumberOrigin2029.Provider>
      <RecordPicture doc={doc} family={family} stage={stage} eager={eager} />
      <div className="re29-say">
        <RecordText doc={doc} family={family} sets={sets} chosen={lens === "chosen"} origin={stage.origin} head={false} facts={open} brief={!open} lines={lines} context={<RecordContext2029 doc={doc} docs={state.docs} stage={stage} />} />
        {!heart && <button data-action-id="event.expand" type="button" className="r29-btn is-quiet re29-more" aria-expanded={open} onClick={toggle}>{open ? "צמצום" : briefLines2029(lines).more ? "המשך הקריאה, המספרים והמקור" : "המספרים והמקור"}</button>}
        {!heart && <Meetings doc={doc} rest={apart} state={state} stage={stage} portion={portion} carriers={carriers} hrefFor={hrefFor} />}
      </div>
      {heart && <Meetings doc={doc} rest={apart} state={state} stage={stage} portion={portion} carriers={carriers} hrefFor={hrefFor} full />}
      {rest.length > 0 && <div className="re29-day"><b>{rest.length === 1 ? "עוד תיעוד אחד מאותו יום" : `עוד ${rest.length} תיעודים מאותו יום`}</b>
        <div>{(all ? rest : rest.slice(0, SAME_DAY)).map((one) => <Other key={one.id} doc={one} stage={stage} id />)}</div>
        {!all && rest.length > SAME_DAY && <button data-action-id="event.day" type="button" className="r29-btn is-quiet re29-more" onClick={() => setAll(true)}>כל {rest.length} התיעודים מאותו יום</button>}
      </div>}
    </article>
  );
}

/** המספרים שחוזרים עכשיו: בכמה ימים שונים, ומאז מתי. ספירה בלבד. */
const Gathering = ({ list, hrefFor }) => <section className="re29-now" aria-labelledby="re29-now">
  <h3 id="re29-now">מה מתאסף עכשיו</h3>
  <ul>{list.map((one) => <li key={one.value}><Link to={hrefFor({ nums: one.value }, true)} state={TO_TOP}>
    <span className="r29-medal" data-long={long(one.value)}><span dir="ltr">{one.value}</span></span>
    <small>{one.days.length} ימי אירוע מאז {formatFullContentCardDate(one.days[0]).hebrew}</small></Link></li>)}</ul>
</section>;

/** השנים כשמיים: כוכב לכל שנה, וגודלו לפי מספר התיעודים שלה */
const Years = ({ years, year, hrefFor }) => {
  const most = Math.max(...years.map((one) => one.docs.length));
  return <nav className="re29-years" aria-label="לפי שנים">{years.map((one) => { const key = one.year || "none", on = year === key; return <Link key={key} to={hrefFor({ year: on ? null : key, at: null })} state={TO_TOP} aria-current={on || undefined} style={{ "--w": Math.sqrt(one.docs.length / most) }}>
    <i aria-hidden="true" /><span>{one.year || "בלי תאריך"}</span><small>{one.docs.length}</small></Link>; })}</nav>;
};

export default function RealityEvents2029({ items, family, sets, state, filters, picked, lens, stage, years, asked, hrefFor }) {
  const key = JSON.stringify([filters, items.length]);
  const [, redraw] = useState(0), [portion, setPortion] = useState(null);
  const moments = useMemo(() => realityMoments2029(items), [items]);
  // תיעוד שהגיעו אליו בכתובת ואינו בין האחרונים: הוא עומד במרכז, והזרם ממשיך ממנו. אין טעינה של מאות אירועים בדרך אליו.
  const target = useMemo(() => moments.findIndex((one) => one.docs.some((doc) => stage.keeps(doc))), [moments]);
  if (kept.key !== key || (target >= 0 && kept.left !== stage.landed && (target < kept.from || target >= kept.from + kept.take))) Object.assign(kept, { key, from: target >= STEP ? target : 0, take: STEP });
  const { from, take } = kept, move = (next) => { Object.assign(kept, next); redraw((n) => n + 1); };
  const shown = useMemo(() => moments.slice(from, from + take), [moments, from, take]);
  useRecords2029(useMemo(() => shown.map((one) => one.docs.find((doc) => stage.keeps(doc)) || one.docs[0]), [shown]));
  const carriers = useMemo(() => momentCarriers2029(state.docs), [state.docs]);
  const gathering = useMemo(() => (picked ? [] : momentGatherings2029(state.docs)), [picked, state]);
  useEffect(() => { let alive = true; import("../../lib/research/realityParasha2029.js").then((m) => { if (alive) setPortion(() => m.parasha2029); }, () => {}); return () => { alive = false; }; }, []);
  const shared = { asked, family, sets, state, lens, stage, hrefFor, portion, carriers };
  const [heart, ...stream] = shown;
  let last = null;
  return (
    <div className="re29">
      {!picked && <p className="re29-intro">מה קרה, מה ראו בו, ומה נפגש סביבו.</p>}
      {from > 0 && <p className="tp29-end"><button data-action-id="event.latest" type="button" className="r29-btn" onClick={() => move({ from: 0, take: STEP, left: stage.landed })}>לזרם מהאירוע האחרון</button></p>}
      <Event key={heart.key} moment={heart} {...shared} heart eager />
      {gathering.length > 0 && <Gathering list={gathering} hrefFor={hrefFor} />}
      {years.length > 1 && <section className="re29-now" aria-labelledby="re29-years"><h3 id="re29-years">לאורך השנים</h3><Years years={years} year={filters.year} hrefFor={hrefFor} /></section>}
      <div className="re29-stream">
        {stream.map((moment) => {
          const year = moment.arrived || filters.year ? null : moment.year || "בלי תאריך", mark = year && year !== last ? year : null;
          if (year) last = year;
          return <React.Fragment key={moment.key}>{mark && <h3 className="re29-year"><span className="r29-medal" data-long>{mark.length > 4 ? <span>{mark}</span> : <span dir="ltr">{mark}</span>}</span></h3>}<Event moment={moment} {...shared} /></React.Fragment>;
        })}
      </div>
      {from + take < moments.length && <p className="tp29-end"><button data-action-id="event.more" type="button" className="r29-btn" onClick={() => move({ take: take + STEP })}>עוד אירועים</button></p>}
    </div>
  );
}
