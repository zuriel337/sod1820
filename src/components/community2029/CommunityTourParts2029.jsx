// Shared pieces of the acceptance tour (337, 24.12.2026). PREVIEW ONLY: props in, markup out — no fetch, no store, no write.
// One anatomy for a finding in every alternative: who (canonical name + medallion), from where (source family), when (intake and, apart, the
// original discovery date), what, which numbers (plain links: the site's number window opens them), what was verified, and the five stages.
import React from "react";
import { Link } from "react-router-dom";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { NumberLink } from "./CommunityFindings2029.jsx";
import { familyOf } from "../../lib/community/communityTour2029.js";
import { GATEWAY_STAGES, STAGE_STATE_LABELS } from "../../lib/community/communityGateway2029.js";
import { timeLabel } from "../../lib/community/communityRoyal2029.js";
import "./communityTour2029.css";

const DATE = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", year: "numeric" });
export const dateText = iso => (Number.isFinite(Date.parse(iso)) ? DATE.format(new Date(iso)) : null);
export const initialOf = name => [...String(name || "").replace(/[^\p{L}]/gu, "")][0] || "·";
export const nf = n => Number(n).toLocaleString("he-IL");

export function Medal({ name, hue, size = 44, glow = false }) {
  return <span className={"r29-medal ct-medal" + (glow ? " is-glow" : "")} data-r29-kind={hue} style={{ "--r29-medal": size + "px" }} aria-hidden="true">{initialOf(name)}</span>;
}

export function FamilyMark({ family, short = false }) {
  const f = familyOf(family);
  return <span className="ct-family" data-r29-kind={f.hue}><Icon name={f.icon} size={14} />{short ? f.short : f.label}</span>;
}

// Five stages, five separate pieces of evidence. `lit` (an array of stage ids) overrides the item's own records for the teaching examples.
export function Ladder({ item, lit, labels = true }) {
  const state = id => (lit ? (lit.includes(id) ? "done" : "none") : item.stages[id].state);
  return <ol className={"ct-ladder" + (labels ? "" : " is-bare")} aria-label="חמשת שלבי הממצא">
    {GATEWAY_STAGES.map(s => <li key={s.id} data-state={state(s.id)} title={s.asks}>
      <i aria-hidden="true" /><span>{s.label}</span><b className="ct-vh">{STAGE_STATE_LABELS[state(s.id)]}</b>
    </li>)}
  </ol>;
}

export function Coins({ numbers, label = "מספרים בממצא · לחיצה פותחת את חלונית המספר" }) {
  if (!numbers?.length) return null;
  return <p className="ct-coins" aria-label={label}>{numbers.map(n => <NumberLink key={n} value={n} />)}</p>;
}

export function Dates({ item }) {
  const at = item.stages.intake.at || item.arrivalAt;
  return <p className="ct-dates">
    <span>נקלט <time dateTime={at}>{dateText(at)} · {timeLabel(at)}</time></span>
    <span>גילוי (מקורי) <em>לא נרשם במקור</em></span>
  </p>;
}

export function Verification({ item }) {
  const calc = item.stages.calc.state === "done";
  return <p className="ct-verify" data-state={calc ? "done" : "none"}>
    {calc ? <><Icon name="check" size={14} /> החישוב אומת במנוע הרשום</> : item.numbers.length ? <>המספרים הם טקסט הכותב · לא חושבו כאן</> : <>ללא ערך מספרי</>}
    {item.published && <span className="ct-published"> · פורסם במאגר הציבורי</span>}
  </p>;
}

// The whole finding. `level` only changes how much is shown, never what is true.
export function FindingBody({ item, level = "full", headingLevel = 3 }) {
  const H = "h" + headingLevel, f = familyOf(item.family);
  return <div className="ct-finding" data-level={level} data-family={item.family} data-r29-kind={f.hue}>
    <header className="ct-who">
      <Medal name={item.credit} hue={f.hue} size={level === "mini" ? 34 : 42} />
      <b className="ct-credit">{item.credit}</b>
      {!item.identity.canonical && <span className="ct-asis" title="השם מופיע כפי שהוא במקור; אין לו שורה ב־contributors">שם כפי שבמקור</span>}
      <FamilyMark family={item.family} short />
    </header>
    <H className="ct-headline">{item.title}</H>
    {level !== "mini" && <p className="ct-excerpt">{item.text}</p>}
    <Coins numbers={item.numbers} />
    {level === "full" && <>
      <Dates item={item} />
      <Verification item={item} />
      <p className="ct-source">{item.source}{item.basis ? " · " + item.basis : ""}{item.replies ? ` · ${item.replies} תגובות` : ""}</p>
      <Ladder item={item} />
    </>}
  </div>;
}

export function Chip({ pressed, onClick, children, hue, count }) {
  return <button type="button" className="r29-chip ct-chip" data-r29-kind={hue} aria-pressed={pressed} onClick={onClick}>{children}{count != null && <small>{count}</small>}</button>;
}

export function ExactLink({ href, children }) {
  return <Link className="ct-exact" to={href}>{children}</Link>;
}
