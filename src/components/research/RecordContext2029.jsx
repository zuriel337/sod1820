// 337 · ההקשר ההיסטורי של תמונה: עם מי נוספה, איפה היא עומדת בגלריה, ואיזו גלריה באה לפניה ואחריה.
// הקבוצה נקראת מהערת העדכון שנכתבה בגלריה. כשלא נרשם עם מי נוספה, נאמר שלא נרשם, ומוצגות השכנות שלה לפי הסדר.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { thumb } from "../../lib/img.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { recordContext2029 } from "../../lib/research/galleryHistory2029.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { momentWords2029 } from "../../lib/research/realityMoments2029.js";
import { ordinaryClick } from "./RealityHallParts2029.jsx";
import "./recordContext2029.css";

const SHOWN = 6;
const Day = ({ iso }) => { const full = formatFullContentCardDate(iso); return full ? <time dateTime={iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time> : null; };
const nameOf = (doc) => { const said = momentWords2029(doc); return (said.title || said.lines.find((line) => line.text)?.text || "").replace(/^\d{1,2}[./]\d{1,2}[./]\d{2,4}\s*(?:\d{1,2}:\d{2})?\s*/u, "").replace(/#{2,}\s*/gu, "").trim(); }; // היום כבר כתוב מעל הקבוצה

/** תמונה מההקשר: שלמה, עם המילים שלה כשנכתבו. לחיצה פותחת אותה כמו כל תיעוד. */
function Beside({ doc, here, stage, live, tag = "" }) {
  const name = here ? "התמונה הזאת" : nameOf(doc), body = <>{doc.url && <i><img src={thumb(doc.url, 260, 70)} alt="" loading="lazy" decoding="async" /></i>}{(tag || name) && <span>{tag && <small>{tag}</small>}{name}</span>}</>;
  if (here || !live) return <li><span className="rc29-pic" aria-current={here || undefined}>{body}</span></li>;
  return <li><a className="rc29-pic" href={doc.href} aria-label={name ? undefined : [tag, "תמונה נוספת מאותה גלריה"].filter(Boolean).join(", ")} onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}>{body}</a></li>;
}

/** near = להציג את השכנות בגלריה גם כשלא נרשמה קבוצה. שם הגלריה, המקום בה והרצף מופיעים תמיד. */
export default function RecordContext2029({ doc, docs, stage, near = false, live = true }) {
  const at = useMemo(() => recordContext2029(doc, docs, stage?.occurrenceId), [doc, docs, stage?.occurrenceId]), [all, setAll] = useState(false);
  if (!at) return null;
  const { note, group, series } = at, together = group.length > 1, listed = together ? group : near ? [...at.beside.older].reverse().concat(doc, [...at.beside.newer].reverse()) : [];
  // בקבוצה גדולה מוצגות קודם זו שקוראים והקרובות לה
  const place = Math.max(0, listed.indexOf(doc)), from = all ? 0 : Math.max(0, Math.min(place - 2, listed.length - SHOWN)), shown = all ? listed : listed.slice(from, from + SHOWN);
  // "בגלרית דוד 24" ולא "בגלריה גלרית דוד 24"
  const own = /^גלרי/u.test(at.name), gallery = <Link to={gallerySourceHref2029(at.wp, at.id)} tabIndex={live ? undefined : -1}>{at.name}</Link>;
  // רק כשנכתבה כמות נאמר "נוספו יחד". אותו יום עדכון בלי כמות נאמר כמו שהוא, ומסר נקרא מסר
  const what = note?.what || "תמונות", heading = at.how === "day" ? `${group.length} ${what} עם אותו יום עדכון` : at.how === "part" ? `${group.length} מתוך ${note.count} ${what} שנוספו יחד` : `${group.length} ${what} שנוספו יחד`;
  const step = (one, say) => one && <span>{say} <Link to={gallerySourceHref2029(one.wp)} tabIndex={live ? undefined : -1}>{one.name}</Link></span>;
  return (
    <section className="rc29" aria-label="ההקשר של התמונה בגלריה">
      {together && <h4>{heading}{note.iso && <>, <Day iso={note.iso} /></>}</h4>}
      {!together && near && listed.length > 1 && <h4>התמונות הסמוכות בגלריה</h4>}
      {shown.length > 1 && <ul className="rc29-strip" data-many={shown.length > 3 || undefined} data-near={together ? undefined : ""}>{shown.map((one) => <Beside key={one.id} doc={one} here={one === doc} stage={stage} live={live}
        tag={together || one === doc ? "" : listed.indexOf(one) < place ? "נוספה לפניה" : "נוספה אחריה"} />)}</ul>}
      {shown.length < listed.length && <button data-action-id="record.batch" type="button" className="r29-btn is-quiet rc29-door" onClick={() => setAll(true)}>{at.how === "day" ? `כל ${listed.length} ה${what} מאותו יום` : `כל ${listed.length} ה${what} של הקבוצה`}</button>}
      <p>{at.number ? <>תמונה <bdi>{at.number}</bdi> מתוך <bdi>{at.total}</bdi> {own ? <>ב{gallery}</> : <>בגלריה {gallery}</>}</> : own ? <>מ{gallery}</> : <>מהגלריה {gallery}</>}
        {at.also.length > 0 && <>, וגם ב{at.also.map((one, i) => <React.Fragment key={one.id}>{i > 0 && " וב"}<Link to={gallerySourceHref2029(one.wp, one.id)} tabIndex={live ? undefined : -1}>{one.name}{one.number ? " · תמונה " + one.number : one.wp === at.wp ? " · הופעה נוספת " + (i + 1) : ""}</Link></React.Fragment>)}</>}</p>
      {series && (series.before || series.after) && <p className="rc29-series">{step(series.before, series.index - series.before?.index > 1 ? "הקודמת שפתוחה באתר:" : "לפניה")}{step(series.after, series.after?.index - series.index > 1 ? "הבאה שפתוחה באתר:" : "אחריה")}</p>}
      {(near || together) && <p className="rc29-said">{note ? <>כפי שנרשם בגלריה: <q>{note.text}</q>{!note.count && (together ? " לא נרשם כמה נוספו באותו יום." : " לא נרשם כמה תמונות נוספו איתה.")}</> : at.number ? "לא נרשם עם אילו תמונות נוספה. הסדר הוא סדר הגלריה." : "הסדר בגלריה הזאת לא נשמר."}</p>}
    </section>
  );
}
