import React from "react";
import { Link, useLocation } from "react-router-dom";
import { calcGem } from "../../lib/gematriaCore.js";
import { stripHtml } from "../../lib/format.js";
import CanonicalVerseCards2029 from "../experience2029/CanonicalVerseCards2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { worldItemTarget, worldRegularTrace, worldSourceExcerpt, worldVerseLocation } from "../../lib/research/worldLandingNavigation.js";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { projectRecordedCompound } from "../../lib/research/structuredFindingEvidence.js";
import { recordedFindingCalculation } from "../../lib/research/zviFindingEvidence.js";
import { researchPublicStatusPresentation } from "../../lib/research/researchObjectPresentation.js";
import { worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";

export const cleanTitle = text => stripHtml(String(text || "")).replace(/&quot;/g, '"').replace(/&#8211;/g, "–").trim();

export function chapterForSource(source) {
  const m = /^(.+) (\d+):(\d+)$/.exec(source?.ref || "");
  return m && worldVerseLocation(verseIdentity({ book: m[1], chapter: m[2], verse: m[3] }));
}

export function RegularEvidence({ text, recorded, verse = null, anchor = null }) {
  const trace = worldRegularTrace(text, recorded, calcGem);
  if (!trace) return <p>לא נמצאו אותיות עבריות לחישוב רגיל.</p>;
  const { words, value, expected, match } = trace;
  const marker = verse && /\s[פס]\s*$/u.test(text);
  const atAnchor = anchor != null && String(value) === String(anchor);
  const method = "ragil";
  return <div data-trace={value} style={{ lineHeight: 1.75, overflowWrap: "anywhere" }}>
    {verse ? <CanonicalVerseCards2029 compact rows={[{ ...verse, text, value,
      matchLabel: atAnchor ? "גימטריה רגילה · ערך הפסוק שווה למספר שנפתח" : "תנ״ך · גימטריה רגילה" }]} />
      : <strong><GemExpression2029 phrase={text} value={value} method={method} /> = <GemValue2029 phrase={text} value={value} method={method} /></strong>}
    <div className="sod29-muted">{!verse && "גימטריה רגילה · "}
      {words.length > 1 ? "פירוט החישוב" : "ערך האות"}{match && " · החישוב תואם לרשומה"}</div>
    <div>{words.map((part,index) => <React.Fragment key={index}>{index > 0 && " + "}
      <span style={{ display: "inline-block", maxWidth: "100%" }}><GemExpression2029 {...part} method={method} />{" "}
        <b><GemValue2029 {...part} method={method} /></b></span></React.Fragment>)}
      {" = "}<b><GemValue2029 value={value} phrase={text} method={method} /></b>
    </div>
    {marker && <small>החישוב כולל את סימן הפרשה ״{text.trim().slice(-1)}״ כפי שנשמר במקור.</small>}
    {match === false && <div role="note">במקור נשמר {expected}. בחישוב הנוסח המוצג התקבל {value}. הפער בבירור.</div>}
    {verse && anchor != null && !atAnchor && <small>העוגן שנפתח הוא {anchor}. אין התאמה מספרית בחישוב זה.</small>}
  </div>;
}

export function ResearchEvidence({ row, anchor, source }) {
  const location = useLocation();
  if (!row) return null;
  const calc = recordedFindingCalculation(row);
  const compound = !calc && projectRecordedCompound(row);
  // A saved method result is distinct from a claim about which method the
  // author used. Recompute the literal text; never search for a fitting method.
  const expression = !compound && !calc && row.terms?.length === 1 && typeof row.terms[0] === "string" && row.terms[0];
  const regular = expression && row.engine_detail?.[expression]?.["רגיל"];
  const showRegular = Number.isSafeInteger(regular) && row.value === regular && row.engine_verified === true;
  const status = researchPublicStatusPresentation(row.status)?.label || "מצב אימות לא ידוע";
  const ref = row.source_ref?.split("#")[0];
  const href = source && worldExactSourceHref(ref);
  const excerpt = worldSourceExcerpt(source?.text, calc?.expression || expression);
  const same = row.value != null && String(row.value) === String(anchor);
  return <div data-evidence="research">
    {anchor != null && <div>{same ? "ערך הממצא הרשום תואם למספר " : "ממצא שנקשר במחקר אל "}{anchor}</div>}
    {calc && (["ragil","רגיל"].includes(calc.method)
      ? <RegularEvidence text={calc.expression} recorded={calc.value} />
      : <div><GemExpression2029 phrase={calc.expression} value={calc.value} method={calc.method} /> = <GemValue2029 phrase={calc.expression} value={calc.value} method={calc.method} /> · {calc.method}</div>)}
    {compound && <div>{compound.originalFormula} · {compound.verified ? "חישוב מורכב אומת" : "חישוב מורכב בבירור"}</div>}
    {showRegular && <><small>בדיקת הביטוי השמור בשיטה הרגילה</small><RegularEvidence text={expression} recorded={regular}/></>}
    {!calc && !compound && !showRegular && row.value != null && !same && <div>ערך שנרשם במחקר · <GemValue2029 value={row.value} /></div>}
    <small>{status} · {calc || compound?.verified ? "התוצאה אומתה במנוע" : showRegular ? "בדיקת ערך נפרדת מייחוס השיטה" : row.engine_detail?.verification_state === "mismatch"
      ? "נמצאה אי התאמה בחישוב" : "אין כאן חישוב מלא מאומת"}</small>
    {source?.attribution && <div>ייחוס המקור · {source.attribution}</div>}
    {excerpt && source.text !== row.statement && <div>{excerpt.exact ? "מתוך המקור" : "תחילת הודעת המקור"} · {excerpt.quote}</div>}
    {href ? <Link className="sod29-action" state={worldReturnLinkState(location.pathname + location.search)} to={href}>להודעה שעליה נשען המחקר</Link>
      : <small>{({ channel_updates: "מקור המחקר · הודעה", posts: "מקור המחקר · פוסט", gallery_images: "מקור המחקר · תמונה" })[ref?.split(":")[0]] || "רשומת מחקר · פרטי המקור בממצא"}</small>}
  </div>;
}

export function SourceEvidence({ source }) {
  const m = source?.media;
  if (!source) return null;
  return <div data-evidence="source" style={{ overflowWrap: "anywhere" }}>
    <small>{[source.attribution,source.createdAt && new Date(source.createdAt).toLocaleDateString("he-IL"),"הודעת מקור"].filter(Boolean).join(" · ")}</small>
    {source.text && <div style={{ whiteSpace: "pre-wrap" }}>{source.text.length > 330 ? source.text.slice(0,330) + "…" : source.text}</div>}
    {m?.kind === "image" && <img src={m.href} loading="lazy" alt="תמונה בהודעה" style={{ maxWidth:"100%",maxHeight:245 }} />}
    {m?.kind === "video" && <video src={m.href} controls playsInline preload="none" style={{ width:"100%" }} />}
    {m?.kind === "audio" && <audio controls preload="none" src={m.href} style={{ maxWidth:"100%" }} />}
    {source.mediaUnavailable && <small>קובץ המדיה אינו זמין בקריאה זו.</small>}
    {!source.text && !m && source.href && <small>הודעה עם קישור למקור</small>}
  </div>;
}

export function AnchorEvidence({ item, data, label, relationName, source }) {
  const target = worldItemTarget(item, data);
  const anchor = cleanTitle(data.identity?.label);
  if (target?.verse) {
    const v = target.verse;
    return <RegularEvidence text={v.text} recorded={v.value} verse={{ ref:v.ref }} anchor={anchor} />;
  }
  const row = target?.finding && data.research?.rows?.find(r => r.id === target.finding);
  const heading = cleanTitle(label);
  const summary = cleanTitle(item.summary);
  const edge = target?.edge || (item.id?.startsWith("graph:") && data.graph?.relations?.find(r => "graph:"+r.id === item.id)?.projection?.relations?.[0]);
  return <>
    <h3 style={{display:"block"}}>{heading}</h3>
    {summary && summary !== heading && <div>{summary}</div>}
    {row ? <ResearchEvidence row={row} anchor={anchor} source={source} />
      : edge ? <div>{anchor} · {edge.relationType === "demand_signal" ? "ביקוש מתועד במערכת" : relationName(edge.relationType)} · {heading}
        <small>קשר רשום בגרף הידע</small></div>
      : target?.ref ? <><div>מקור שנקשר למחקר סביב {anchor}</div><SourceEvidence source={source} /></>
      : <div>{target?.href ? "כרטיס נושא" : "רשומה בעץ הידע"} · קשור לעוגן {anchor}</div>}
  </>;
}
