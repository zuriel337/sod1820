// 337 · תיעוד שלם בלי לחיצה: התמונה המלאה, ולצידה או מתחתיה כל מה שנרשם עליה. משמש את הספר, את הנהר ואת אוצר הגלריות.
// אותו תיעוד ואותו קובץ בכל מקום. לחיצה על התמונה רק פותחת את כלי המחקר הקיימים שלו.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { thumb } from "../../lib/img.js";
import { treasuryFace2029, treasuryFaces2029 } from "../../lib/research/realityTreasury2029.js";
import { readTreasuryRecords2029, sumParts2029, treasuryRecord2029, treasuryRecordRow2029 } from "../../lib/research/treasuryRecord2029.js";
import { GemEquation2029, GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { ordinaryClick } from "./RealityHallParts2029.jsx";

const NUMBERS_SHOWN = 14;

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

export function RecordPicture({ doc, family, stage, eager = false, width = 1000, linked = true }) {
  const image = <img src={thumb(doc.url, width, 78)} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />;
  if (!linked) return <span className="tr29-doc-open tp29-picture">{image}</span>;
  return (
    <Link id={`treasury-open-${doc.id}`} className="tr29-doc-open tp29-picture" to={doc.href} aria-label={["לכלי המחקר של התיעוד", treasuryFace2029(doc, family), publicMediaTitle(doc.name)].filter((part) => part != null && part !== "").join(", ")}
      onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}>{image}</Link>
  );
}

const When = ({ doc, why }) => {
  const full = formatFullContentCardDate(doc.date.iso), added = doc.arrived ? formatFullContentCardDate(doc.arrived) : null;
  return (
    <p className="tp29-when">
      {full ? <time dateTime={doc.date.iso} title={doc.date.basis || undefined}>{full.hebrew} <bdi>{full.gregorian}</bdi>{doc.date.inImage && ", מתוך התמונה"}</time> : <span>{doc.date.label ? <bdi>{doc.date.label}</bdi> : "לא נרשם תאריך"}</span>}
      {added && added.gregorian !== full?.gregorian && <span>נוסף לזרם {added.hebrew} <bdi>{added.gregorian}</bdi></span>}
      {why && <span>{why}</span>}
    </p>
  );
};

// שורה כמו "דוד = 14": הביטוי והמספר נפתחים בחלונית המספר הקיימת, כל אחד לחוד, והכתוב נשאר כלשונו
function Sum({ line }) {
  const parts = sumParts2029(line), only = parts.findLast((part) => part.phrase)?.phrase;
  return <p className="is-sum">{parts.map((part, i) => (part.phrase ? <GemExpression2029 key={i} phrase={part.phrase} value={line.value}>{part.text}</GemExpression2029>
    : part.value != null ? <GemValue2029 key={i} value={part.value} phrase={part.value === line.value ? only : null}>{part.text}</GemValue2029> : <React.Fragment key={i}>{part.text}</React.Fragment>))}</p>;
}

// thread = המספרים שנמשכים מהתחנה הקודמת בנהר
export function RecordText({ doc, family, sets, chosen = false, thread = null, linked = true }) {
  const row = treasuryRecordRow2029(doc);
  const record = useMemo(() => treasuryRecord2029(doc, row), [doc, row]);
  const [all, setAll] = useState(false);
  const faces = sets?.length > 1 ? treasuryFaces2029(doc, sets) : [];
  const seats = faces.length ? faces.map((face) => face.value) : [treasuryFace2029(doc, family) ?? record.numbers.related[0]?.value].filter((value) => value != null);
  const { primary, related, mentions, dates } = record.numbers;
  const numbers = [primary, ...related].filter((entry) => entry && !(seats.includes(entry.value) && !entry.method));
  const shown = all || numbers.length <= NUMBERS_SHOWN + 2 ? numbers : numbers.slice(0, NUMBERS_SHOWN);
  const others = mentions.filter((entry) => !seats.includes(entry.value));
  const more = dates.filter(({ iso }) => iso !== doc.date.iso).slice(0, 3);
  return (
    <div className="tp29-record">
      <header>
        {seats.slice(0, 3).map((value) => <Link key={value} className="r29-medal" data-long={value > 999 || undefined} data-huge={value > 99999 || undefined} to={`/number/${value}`} tabIndex={linked ? undefined : -1} aria-label={`לדף המספר ${value}`}><span dir="ltr">{value}</span></Link>)}
        <div>
          {record.title && <h3>{record.title}</h3>}
          <When doc={doc} why={chosen ? (doc.chosenFor[0] ? `נבחר לנושא ${doc.chosenFor[0].title}` : "נבחר בדירוג") : ""} />
        </div>
      </header>
      {thread?.length > 0 && <p className="tp29-thread">ממשיך מהתחנה הקודמת עם {thread.map((n, i) => <React.Fragment key={n}>{i > 0 && ", "}<bdi>{n}</bdi></React.Fragment>)}</p>}
      {record.lines.length ? (
        <div className="tp29-words">{record.lines.map((line, i) => (!line.text ? <br key={i} /> : line.value == null ? <p key={i}>{line.text}</p> : linked ? <Sum key={i} line={line} /> : <p key={i} className="is-sum">{line.text}</p>))}</div>
      ) : row && <p className="tp29-none">לא נכתב תיאור לתמונה הזאת.</p>}
      {record.rows.length > 0 && <div className="tp29-words">{record.rows.map((entry) => <p key={entry.expression + entry.value} className="is-sum"><GemEquation2029 phrase={entry.expression} value={entry.value} method={entry.method || null} />{entry.method && entry.method !== "רגיל" && ` · ${entry.method}`}</p>)}</div>}
      {!row ? <p className="tp29-none" role="status">קורא את הגימטריות והמקור…</p> : (
        <>
          {numbers.length > 0 && (
            <ul className="tp29-sums" aria-label="גימטריות ומספרים של התיעוד">
              {shown.map((entry) => <li key={entry.value}><Link to={`/number/${entry.value}`} tabIndex={linked ? undefined : -1}><b dir="ltr">{entry.value}</b>{entry.method && <small>{entry.method}</small>}</Link></li>)}
              {shown.length < numbers.length && <li><button type="button" onClick={() => setAll(true)}>עוד {numbers.length - shown.length}</button></li>}
            </ul>
          )}
          {others.length > 0 && <p className="tp29-seen">מוזכרים בתמונה ולא נבדקו: {others.slice(0, 12).map((entry, i) => <React.Fragment key={entry.value}>{i > 0 && ", "}<bdi>{entry.value}</bdi></React.Fragment>)}{others.length > 12 && ` ועוד ${others.length - 12}`}</p>}
          <dl className="tp29-origin">
            {more.length > 0 && <div><dt>תאריכים נוספים</dt><dd>{more.map(({ iso }) => { const day = formatFullContentCardDate(iso); return <time key={iso} dateTime={iso}>{day ? <>{day.hebrew} <bdi>{day.gregorian}</bdi></> : iso}</time>; })}</dd></div>}
            <div><dt>מקור</dt><dd>
              {record.source && (record.sourceUrl ? <a href={record.sourceUrl} target="_blank" rel="noreferrer" tabIndex={linked ? undefined : -1}>{record.source}</a> : <span>{record.source}</span>)}
              {doc.galleries.map((g) => <Link key={g.wp} to={gallerySourceHref2029(g.wp, doc.ids.length === 1 ? doc.id : null)} tabIndex={linked ? undefined : -1}>{g.name}</Link>)}
            </dd></div>
            <div><dt>קרדיט</dt><dd>{record.credit ? <span>{record.credit.name}<small>{record.credit.basis}</small></span> : <span className="tp29-none">לא נרשם קרדיט</span>}</dd></div>
          </dl>
        </>
      )}
    </div>
  );
}
