// The few pieces every hall direction shares: the name, a number that opens the one Number window, a whole picture beside its own words, one day's material. No card, no frame.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { GemExpression2029, GemValue2029 } from "../../experience2029/GemOperand2029.jsx";
import { bilingualDateLabel } from "../../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../../lib/research/numberPageAddress.js";
import { kindLabel } from "./hallModel2029.js";

export const Go = ({ href, children, ...rest }) => href?.startsWith("/") && !href.includes("#") ? <Link to={href} {...rest}>{children}</Link> : <a href={href} {...rest}>{children}</a>;
export const Value = ({ row, value = row?.value, className = "" }) => <GemValue2029 className={`rh-num ${className}`} value={value} phrase={row?.phrase || null} method={row?.method || null} />;
export const Phrase = ({ row, className = "" }) => <GemExpression2029 className={`rh-phrase ${className}`} phrase={row.phrase} value={row.value} method={row.method || null} />;
export function When({ at, as: Tag = "p", className = "" }) {
  const [hebrew, civil] = (bilingualDateLabel(at) || "").split(" · ");
  return hebrew ? <Tag className={`rh-when ${className}`}><time dateTime={at}>{hebrew}{civil ? <small>{civil}</small> : null}</time></Tag> : null;
}
export function Title({ model, line = true }) {
  return <div className="rh-title"><h1 id="public-contributor-title">{model.name}</h1>{line && model.role ? <p>{model.role}</p> : null}</div>;
}
export const wholeNumber = (value) => value.toLocaleString("he-IL");
export const countWords = (count, one, many) => count === 1 ? one : `${wholeNumber(count)} ${many}`;

export function Picture({ item, eager = false, words = true }) {
  const text = words ? item.words : "";
  return <figure className="rh-picture" data-words={text ? "yes" : undefined}>
    <a href={item.href || item.mediaUrl} aria-label={`פתיחת ${kindLabel(item)}${text ? `: ${text.slice(0, 80)}` : ""}`}>
      <img src={item.picture} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onLoad={(event) => { event.currentTarget.dataset.here = "yes"; }} /></a>
    {text ? <figcaption>{text}</figcaption> : null}
  </figure>;
}
export function Text({ item }) {
  const heading = item.kind === "message" || item.communityBody ? "" : item.headline, body = item.words && item.words !== heading ? item.words : "";
  return <div className="rh-text">
    {heading ? <h3><Go href={item.href}>{heading}</Go></h3> : null}
    {body ? <p>{body}</p> : null}
    {!heading && item.href ? <Go className="rh-go" href={item.href}>לקריאה המלאה</Go> : null}
  </div>;
}
export const Equals = ({ row }) => <li className="rh-equals"><Phrase row={row} /><i aria-hidden="true">=</i><Value row={row} /></li>;

/** Everything one day holds: whole pictures, words, topics and gematria. The rest of the day opens in place. When the reader follows one number (`about`), what writes it comes first. */
export function DayWorks({ day, discoveries, about = null, eager = false, shown = 3, headingLevel: Heading = "h2" }) {
  const [open, setOpen] = useState(false);
  const tells = (value) => about && value === about.value ? 0 : 1, holds = (item) => about?.mentions.includes(item) ? 0 : 1;
  const rows = discoveries.filter((row) => row.createdAt?.slice(0, 10) === day.date).sort((a, b) => tells(a.value) - tells(b.value)), works = day.items.filter((item) => item.kind !== "gematria");
  const speaking = [...works.filter((item) => item.picture && item.words), ...works.filter((item) => !item.picture && (item.words || item.headline)), ...works.filter((item) => item.picture && !item.words)].sort((a, b) => holds(a) - holds(b));
  const silent = works.length - speaking.length, rest = Math.max(0, speaking.length - shown) + Math.max(0, rows.length - 6), all = open ? speaking : speaking.slice(0, shown);
  const sums = rows.length ? <ul className="rh-equations">{(open ? rows : rows.slice(0, 6)).map((row) => <Equals key={row.id} row={row} />)}</ul> : null, sumsFirst = about && holds(all[0]) === 1 && rows[0]?.value === about.value;
  return <div className="rh-day" data-count={all.length}>
    <Heading className="rh-day-when"><When at={day.date} as="span" /></Heading>
    {sumsFirst ? sums : null}
    {all.length ? <div className="rh-works">{all.map((item, index) => item.picture ? <Picture key={item.id} item={item} eager={eager && index === 0} /> : <Text key={item.id} item={item} />)}</div> : null}
    {sumsFirst ? null : sums}
    {rest || open ? <button data-action-id="hall.expand" type="button" className="r29-btn is-quiet rh-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "פחות" : `עוד ${wholeNumber(rest)} מאותו יום`}</button> : null}
    {silent && !all.length && !rows.length ? <p className="rh-quiet">{countWords(silent, "פריט אחד", "פריטים")} מהיום הזה, ברשימת כל החומרים.</p> : null}
  </div>;
}
/** One number with what is written about it: its phrases, its topic and the messages that write it. */
export function NumberStory({ entry, phrases = 7, eager = false }) {
  const picture = entry.mentions.find((item) => item.picture);
  return <div className="rh-story">
    <p className="rh-story-value"><Value row={entry.rows[0]} /></p>
    <ul className="rh-story-phrases">{entry.rows.slice(0, phrases).map((row) => <li key={row.id}><Phrase row={row} /></li>)}</ul>
    <p className="rh-story-links">{entry.topic ? <Go href={entry.topic.href}>הטופיק: {entry.topic.name}</Go> : null}
      <Link to={`${NUMBER_PAGE_BASE}/${entry.value}`}>דף המספר {entry.value}</Link></p>
    {picture ? <Picture item={picture} eager={eager} /> : entry.mentions[0] ? <Text item={entry.mentions[0]} /> : null}
  </div>;
}
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
