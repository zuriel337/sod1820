// 337 · תיעוד שלם בלי לחיצה: התמונה המלאה, ולצידה או מתחתיה כל מה שנרשם עליה. משמש את הספר, את הנהר ואת אוצר הגלריות.
// אותו תיעוד ואותו קובץ בכל מקום. לחיצה על התמונה רק פותחת את כלי המחקר הקיימים שלו.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { thumb } from "../../lib/img.js";
import { treasuryFace2029 } from "../../lib/research/realityTreasury2029.js";
import { TREASURY_ROLE_TEXT_2029, treasuryCircles2029 } from "../../lib/research/treasuryNumbers2029.js";
import { briefLines2029, readTreasuryRecords2029, treasuryRecord2029, treasuryRecordRow2029 } from "../../lib/research/treasuryRecord2029.js";
import { researchTextParts2029 } from "../../lib/research/researchTextNumbers2029.js";
import { momentWhen2029 } from "../../lib/research/realityMoments2029.js";
import { cipherClue2029, skipNumbers2029 } from "../../lib/research/recordCipher2029.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { NumberLink2029, NumberOrigin2029, NumberPlace2029, ResearchText2029, useOpenNumber2029 } from "./ResearchNumbers2029.jsx";
import { ordinaryClick } from "./RealityHallParts2029.jsx";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";

const InsightLayer = React.lazy(() => import("./InsightLayer2029.jsx"));
const RecordCipher = React.lazy(() => import("./RecordCipher2029.jsx"));

const NUMBERS_SHOWN = 14;

// מילה קצרה הצמודה למשוואה ("כמו", "מסתתר") ממורכזת יחד איתה. משפט רגיל נשאר מיושר לימין.
const besideSum = (lines, at) => {
  if (lines[at].text.trim().length > 18) return false;
  const near = (step) => { let i = at + step; while (lines[i] && !lines[i].text) i += step; return lines[i]?.value != null; };
  return near(-1) || near(1);
};

/** קורא במכה אחת את הרישומים של כל התיעודים שעל המסך */
export function useRecords2029(docs) {
  const [read, setRead] = useState("");
  const key = docs.map((doc) => doc.id).join();
  useEffect(() => {
    let alive = true;
    readTreasuryRecords2029(getPublicResearchClient(), docs).then(() => { if (alive) setRead(key); }, () => { if (alive) setRead(`failed:${key}`); });
    return () => { alive = false; };
  }, [key]);
  return read;
}

export function RecordPicture({ doc, family, stage, eager = false, width = 1000, linked = true, place = null }) {
  // תובנה שהיא מילים בלבד: המילים עומדות במקום התמונה, שלמות, והמספרים שבהן נפתחים
  if (!doc.url) return <NumberOrigin2029.Provider value={linked && stage.origin ? stage.origin(doc) : null}><NumberPlace2029.Provider value={place || doc.id}><InsightLeaf2029 text={doc.description} numbers={doc.values} live={linked} data-size="open" /></NumberPlace2029.Provider></NumberOrigin2029.Provider>;
  const image = <img src={thumb(doc.url, width, 78)} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />;
  if (!linked) return <span className="tr29-doc-open tp29-picture">{image}</span>;
  return (
    <Link id={`treasury-open-${doc.id}`} className="tr29-doc-open tp29-picture" to={doc.href} aria-label={["לכלי המחקר של התיעוד", treasuryFace2029(doc, family), publicMediaTitle(doc.name)].filter((part) => part != null && part !== "").join(", ")}
      onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}>{image}</Link>
  );
}

// יום האירוע, יום הפרסום או העדכון ויום ההוספה לזרם הם שלושה ימים שונים. כל אחד נקרא בשמו, באותן מילים כמו בזרם ובציר (momentWhen2029).
export const RecordWhen2029 = ({ doc, why = "" }) => {
  const when = momentWhen2029(doc), found = doc.discovered ? formatFullContentCardDate(doc.discovered) : null, day = (one) => <time dateTime={one.dateTime}>{one.hebrew} <bdi>{one.civil}</bdi></time>;
  return (
    <p className="tp29-when">
      {when.dated ? <span>{when.say} {day(when)}</span> : <span>{when.partial ? <>נרשם רק <bdi>{when.partial}</bdi></> : "יום האירוע לא נרשם"}</span>}
      {found && <span>נמצא {found.hebrew} <bdi>{found.gregorian}</bdi></span>}
      {when.added ? <span>נוסף לזרם {day(when.added)}</span> : !when.dated && when.hebrew && <span>נוסף לזרם {day(when)}</span>}
      {why && <span>{why}</span>}
    </p>
  );
};

// הביטוי שנכתב על כל מספר של התיעוד. רק כשנכתב ביטוי אחד: כשיש כמה, המספר נפתח לבדו והביטויים נלחצים בתיאור.
/** תובנה שהיא מילים, כשהיא פתוחה: התאריכים, הקרדיט, והשכבה הנפרדת שמתחת למילים. */
export function InsightFacts2029({ doc }) {
  const { credit } = treasuryRecord2029(doc, treasuryRecordRow2029(doc));
  return <><div className="tp29-record in29-facts"><RecordWhen2029 doc={doc} />{credit && <p className="tp29-when"><span>{credit.name}</span></p>}</div>
    {doc.layer?.length > 0 && <React.Suspense fallback={null}><InsightLayer layer={doc.layer} /></React.Suspense>}</>;
}

function writtenFor(record) {
  const found = new Map();
  const add = (value, phrase, method) => { const was = found.get(value); found.set(value, was && was.phrase !== phrase ? { phrase: null } : { phrase, method: method || was?.method || null }); };
  for (const line of record.lines) for (const part of researchTextParts2029(line.text, { sum: line.value != null })) if (part.expression) add(part.value, part.phrase, part.method);
  for (const row of record.rows) add(row.value, row.expression, row.method);
  return found;
}

const Row = ({ entry }) => {
  const open = useOpenNumber2029(), go = () => open({ value: entry.value, phrase: entry.expression, method: entry.method || null });
  return <p className="is-sum"><GemExpression2029 phrase={entry.expression} value={entry.value} onOpen={go} className="rn29" /> = <GemValue2029 value={entry.value} onOpen={go} className="rn29" />{entry.method && entry.method !== "רגיל" && ` · ${entry.method}`}</p>;
};

/** אותם עיגולים לשערים ולאולם, לפי מה שכבר נקרא */
export const circlesOf2029 = (doc, { family, sets } = {}) => treasuryCircles2029(doc, treasuryRecord2029(doc, treasuryRecordRow2029(doc)).numbers, { watched: sets?.length ? sets.flat() : family || [] });
const SEAT = { stored: "מרכזי", gallery: "מרכזי, לפי הגלריה", seen: "נבחר, מוזכר בתמונה" };
/** העיגולים של תיעוד: המספרים המרכזיים שלו זה לצד זה, ואחריהם הנבחרים שרשומים בו. אותה משפחה, גודל שונה, והתפקיד כתוב מתחת. */
export function RecordCircles({ circles, written = null, live = true }) {
  const { central, chosen, through, dated } = circles;
  const seat = (entry, role) => (
    <li key={entry.value} data-role={role}>
      <NumberLink2029 value={entry.value} {...written?.get(entry.value)} live={live} className="r29-medal" data-long={entry.value > 999 || undefined} data-huge={entry.value > 99999 || undefined}
        title={role === "central" ? TREASURY_ROLE_TEXT_2029.primary : undefined} />
      <small>{SEAT[entry.basis] && (role === "central" || entry.basis === "seen") ? SEAT[entry.basis] : "נבחר"}{entry.method && <> · {entry.method}</>}</small>
    </li>
  );
  return (
    <>
      {(central.length > 0 || chosen.length > 0) && <ul className="tp29-circles" aria-label="המספרים המרכזיים והנבחרים של התיעוד">{central.map((entry) => seat(entry, "central"))}{chosen.map((entry) => seat(entry, "chosen"))}</ul>}
      {(!central.length || through.length > 0 || dated.length > 0) && <p className="tp29-role">{!central.length && "לא נרשם מספר מרכזי. "}{through.length > 0 && <>{central.length + chosen.length > 0 ? "מוצג כאן גם" : "מוצג כאן"} דרך הגלריה של {through.map((value, index) => <React.Fragment key={value}>{index > 0 && " ושל "}<NumberLink2029 value={value} live={live} className="rn29"><bdi>{value}</bdi></NumberLink2029></React.Fragment>)}. </>}{dated.length > 0 && <><bdi>{dated.join(", ")}</bdi> מופיע כאן רק כתאריך.</>}</p>}
    </>
  );
}

// thread = המספרים שנמשכים מהתחנה הקודמת בנהר. origin = איך חוזרים בדיוק לתיעוד הזה אחרי חלונית המספר או דף המספר.
export function RecordText({ origin, ...rest }) {
  return <NumberOrigin2029.Provider value={origin ? origin(rest.doc) : null}><NumberPlace2029.Provider value={rest.doc.id}><Text {...rest} /></NumberPlace2029.Provider></NumberOrigin2029.Provider>;
}

const CODE = /[\s—–-]*\/codes\/[^\s)]+/gu;
// head/facts/lines/brief: זרם האירועים מציג את השם והיום בעצמו, ופותח בשורות הראשונות של אותן מילים
// context = ההקשר של התמונה בגלריה (RecordContext2029). הוא עומד מיד אחרי המילים, ואז שם הגלריה אינו חוזר בשורת המקור.
function Text({ doc, family, sets, chosen = false, thread = null, linked = true, head = true, facts = true, lines = null, brief = false, context = null }) {
  const row = treasuryRecordRow2029(doc);
  const record = useMemo(() => treasuryRecord2029(doc, row), [doc, row]);
  const [all, setAll] = useState(false);
  const circles = useMemo(() => circlesOf2029(doc, { family, sets }), [doc, record, family, sets]);
  // דילוג של צופן הוא פרט של הצופן, שעומד לידו, ולא מספר נוסף של התיעוד
  const told = `${doc.name || ""}\n${doc.description || ""}`, skips = useMemo(() => skipNumbers2029(told), [told]), numbers = circles.more.filter((entry) => !skips.includes(entry.value)), others = circles.seen, dates = record.numbers.dates;
  const shown = all || numbers.length <= NUMBERS_SHOWN + 2 ? numbers : numbers.slice(0, NUMBERS_SHOWN);
  const known = useMemo(() => new Set([record.numbers.primary, ...record.numbers.related, ...record.numbers.mentions].filter(Boolean).map((entry) => entry.value)), [record]);
  const written = useMemo(() => writtenFor(record), [record]);
  // כתובת של צופן שנרשמה בתוך המילים אינה שורת כתובת: הצופן עצמו עומד מתחת למילים, עם הדלת למופע המדויק
  const coded = useMemo(() => Boolean(cipherClue2029(told)), [told]);
  const words = (text, sum) => <ResearchText2029 text={text.replace(CODE, "")} numbers={known} sum={sum} live={linked} />;
  const list = (entries) => entries.map((value, i) => <React.Fragment key={value}>{i > 0 && ", "}<NumberLink2029 value={value} live={linked} className="rn29"><bdi>{value}</bdi></NumberLink2029></React.Fragment>);
  // אין תמונה בלי טקסט: כשלא נכתב תיאור, מוצג מה שכתוב בתמונה עצמה, ונאמר שזה מקורו. החלק שאחרי "תיאור:" הוא תיאור אוטומטי ואינו מוצג.
  const inPicture = record.lines.length ? "" : String(row?.ocr_text || "").replace(/\\n/g, "\n").split(/\n\s*(?:תיאור|נושאים):/u)[0].trim();
  const more = dates.filter(({ iso }) => iso !== doc.date.iso).slice(0, 3);
  const cut = (list) => (brief ? briefLines2029(list).lines : list), said = lines || record.lines;
  return (
    <div className="tp29-record">
      {head && <header>
        <RecordCircles circles={circles} written={written} live={linked} />
        <div>
          {record.title && <h3>{words(record.title)}</h3>}
          <RecordWhen2029 doc={doc} why={chosen ? (doc.chosenFor[0] ? `נבחר לנושא ${doc.chosenFor[0].title}` : "נבחר בדירוג") : ""} />
        </div>
      </header>}
      {thread?.length > 0 && <p className="tp29-thread">ממשיך מהתחנה הקודמת עם {list(thread)}</p>}
      {!doc.url ? null : record.lines.length ? said.length > 0 && (
        <div className="tp29-words">{cut(said).map((line, i, all) => (!line.text ? <br key={i} /> : <p key={i} className={line.value != null ? "is-sum" : besideSum(all, i) ? "is-beside" : undefined}>{words(line.text, line.value != null)}</p>))}</div>
      ) : row && (inPicture ? (
        <div className="tp29-words"><p className="tp29-none">הטקסט כפי שנקרא מהתמונה</p>{cut(inPicture.split("\n").map((text) => ({ text: text.trim() }))).map(({ text }, i) => (text ? <p key={i}>{words(text)}</p> : <br key={i} />))}</div>
      ) : <p className="tp29-none">לא נכתב תיאור לתמונה הזאת.</p>)}
      {coded && linked && <React.Suspense fallback={<p className="rc29-cipher is-waiting" role="status" data-world-return-pending>מביא את הצופן…</p>}><RecordCipher text={told} /></React.Suspense>}
      {context}
      {facts && record.rows.length > 0 && <div className="tp29-words">{record.rows.map((entry) => <Row key={entry.expression + entry.value} entry={entry} />)}</div>}
      {!row ? (facts || !record.lines.length) && <p className="tp29-none" role="status" data-world-return-pending>קורא את הגימטריות והמקור…</p> : facts && (
        <>
          {doc.layer?.length > 0 && <React.Suspense fallback={null}><InsightLayer layer={doc.layer} /></React.Suspense>}
          {numbers.length > 0 && (
            <ul className="tp29-more" aria-label="מספרים נוספים של התיעוד">
              {shown.map((entry) => <li key={entry.value}><NumberLink2029 value={entry.value} {...written.get(entry.value)} live={linked}><b dir="ltr" data-long={entry.value > 999 || undefined} data-huge={entry.value > 99999 || undefined}>{entry.value}</b>{entry.method && <small>{entry.method}</small>}</NumberLink2029></li>)}
              {shown.length < numbers.length && <li><button type="button" onClick={() => setAll(true)}>עוד {numbers.length - shown.length}</button></li>}
            </ul>
          )}
          {others.length > 0 && <p className="tp29-seen">מוזכרים בתמונה ולא נבדקו: {list(others.slice(0, 12).map((entry) => entry.value))}{others.length > 12 && ` ועוד ${others.length - 12}`}</p>}
          <dl className="tp29-origin">
            {more.length > 0 && <div><dt>תאריכים נוספים</dt><dd>{more.map(({ iso }) => { const day = formatFullContentCardDate(iso); return <time key={iso} dateTime={iso}>{day ? <>{day.hebrew} <bdi>{day.gregorian}</bdi></> : iso}</time>; })}</dd></div>}
            {(!context || record.source || doc.from) && <div><dt>מקור</dt><dd>
              {record.source && (record.sourceUrl ? <a href={record.sourceUrl} target="_blank" rel="noreferrer" tabIndex={linked ? undefined : -1}>{record.source}</a> : <span>{record.source}</span>)}
              {!context && doc.galleries.map((g) => <Link key={g.wp} to={gallerySourceHref2029(g.wp, doc.ids.length === 1 ? doc.id : null)} tabIndex={linked ? undefined : -1}>{g.name}</Link>)}
              {doc.from && (doc.from.href ? <Link to={doc.from.href} tabIndex={linked ? undefined : -1}>{doc.from.label}</Link> : <span>{doc.from.label}</span>)}
            </dd></div>}
            <div><dt>קרדיט</dt><dd>{record.credit ? <span>{record.credit.name.split(":")[0].trim()}<small>{record.credit.basis}</small></span> : <span className="tp29-none">לא נרשם קרדיט</span>}</dd></div>
          </dl>
        </>
      )}
    </div>
  );
}
