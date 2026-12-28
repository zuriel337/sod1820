import WaitingLine from "../WaitingLine.jsx";
import { admittedOccurrence } from "../../lib/research/worldReaderActions2029.js";
import { fullContentCardDateLabel } from "../../lib/research/contentCardDate2029.js";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { useRememberedOpen } from "../../lib/returnPlace2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { holdPlace, wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";

import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { calcGem } from "../../lib/gematriaCore.js";
import CanonicalVerseCards2029 from "../experience2029/CanonicalVerseCards2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import {
  cleanTitle, worldNodeLocation, worldStudyHref,
  worldSourceDestination, worldItemTarget, worldRegularTrace, worldSourceExcerpt, worldVerseLocation,
} from "../../lib/research/worldLandingNavigation.js";
import { verseIdentity } from "../../lib/research/tanakhVerseIdentity.js";
import { projectRecordedCompound } from "../../lib/research/structuredFindingEvidence.js";
import { lensKind, readStudyLenses, readLensPage } from "../../lib/research/worldSemanticLenses2029.js";
import { applicableClaimCheck } from "../../lib/research/worldFindingClusters.js";
import { recordedFindingCalculation } from "../../lib/research/zviFindingEvidence.js";
import { researchPublicStatusPresentation } from "../../lib/research/researchObjectPresentation.js";
import { publicStorageMedia } from "../../lib/mediaEgressGuard.js";
import { publicCreditName } from "../../lib/publicIdentity.js";

const sourceClock = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", timeStyle: "medium" });
function sourceTimestamp(value) {
  const date = fullContentCardDateLabel(value);
  return date && value.length > 10 ? date + " · " + sourceClock.format(new Date(value)) : date;
}

export { cleanTitle } from "../../lib/research/worldLandingNavigation.js";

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
  const { isAdmin, loading } = useAuth();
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
  const href = worldSourceDestination(ref, source);
  const excerpt = worldSourceExcerpt(source?.text, calc?.expression || expression);
  const same = row.value != null && String(row.value) === String(anchor);
  return <div data-evidence="research">
    {!loading && isAdmin && worldStudyHref(row.id) &&
      <Link className="sod29-action" to={worldStudyHref(row.id)} state={worldReturnLinkState(location.pathname + location.search)}>למחקר המלא ובדיקת המקור</Link>}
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
    {href ? <Link className="sod29-action" state={worldReturnLinkState(location.pathname + location.search)} to={href}>{ref.startsWith("posts:") ? "לפוסט המקור" : ref.startsWith("gallery_images:") ? "לתמונת המקור" : "להודעה שעליה נשען המחקר"}</Link>
      : <small>{({ channel_updates: "מקור המחקר · הודעה", posts: "מקור המחקר · פוסט", gallery_images: "מקור המחקר · תמונה" })[ref?.split(":")[0]] || "רשומת מחקר · פרטי המקור בממצא"}</small>}
  </div>;
}

export function SourceEvidence({ source }) {
  const m = source?.media;
  const [failed,setFailed] = React.useState(null);
  if (!source) return null;
  return <div data-evidence="source" style={{ overflowWrap: "anywhere" }}>
    <small>{[source.attribution,fullContentCardDateLabel(source.createdAt),"הודעת מקור"].filter(Boolean).join(" · ")}</small>
    {source.text && <div style={{ whiteSpace: "pre-wrap" }}>{source.text.length > 330 ? source.text.slice(0,330) + "…" : source.text}</div>}
    {m?.kind === "image" && <img onError={() => setFailed(m.href)} src={m.href} loading="lazy" alt="תמונה בהודעה" style={{ maxWidth:"100%",height:245,objectFit:"contain" }} />}
    {m?.kind === "video" && <video onError={() => setFailed(m.href)} src={m.href} controls playsInline preload="none" style={{ width:"100%", aspectRatio:"16/9" }} />}
    {m?.kind === "audio" && <audio onError={() => setFailed(m.href)} controls preload="none" src={m.href} style={{ maxWidth:"100%" }} />}
    {m && failed === m.href && <small role="status">לא ניתן לטעון את קובץ המדיה כעת</small>}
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

function StudyTerm({ word }) {
  if (/^\d+$/u.test(word)) return <GemValue2029 value={Number(word)} />;
  if (!/[א-ת]/u.test(word) || /\d/u.test(word)) return <span>{word}</span>;
  const value = calcGem(word);
  return <span><GemExpression2029 phrase={word} value={value} method="ragil" />{" "}
    <GemValue2029 phrase={word} value={value} method="ragil" /></span>;
}

function StudyJump({ id, children }) {
  return <button data-action-id="world.studyjump" className="sod29-action" type="button" onClick={() => {
    const target = document.getElementById(id);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({ block:"start" });
  }}>{children}</button>;
}

function StudyMember({ member, study, selected, Handoff }) {
  const shell = use2029Shell();
  const { item, projection, parts, references } = member;
  const check = applicableClaimCheck(item,member.check);
  const attachment = projection.documentedTreeAttachment?.targetNodeId;
  const compiled = item.meta?.ext?.presentation?.compiled;
  const ai = compiled?.mode?.startsWith?.("research_extract") && compiled.model;
  const mismatch = item.engine_detail?.verification_state === "mismatch";
  const kind = ({fact:"טענה", relation:"קשר שנחקר", observation:"תצפית", hypothesis:"השערה"})[item.kind] || projection.typeLabel;
  const arithmetic = check?.arithmetic;
  const regular = ["רגיל","ragil"].includes(check?.method);
  const focus = check || { value:item.value };
  const terms = parts.filter(t => !references.has(t));
  const other = study.members.filter(m => m.item.id !== item.id && (
    item.parent_id === m.item.id || m.item.parent_id === item.id ||
    (item.relates || []).some(t => (m.item.terms || []).includes(t)) ||
    (m.item.relates || []).some(t => (item.terms || []).includes(t))
  ));
  return <article className="sod29-card" id={"study-row-"+item.id} data-world-return-anchor="" data-study-row={item.id} tabIndex={-1}
    aria-current={selected ? "location" : undefined} style={{overflowWrap:"anywhere",lineHeight:1.65,scrollMarginTop:115}}>
    <small>{selected && "הממצא שנבחר · "}{kind} · {researchPublicStatusPresentation(item.status)?.label || item.status} · {item.privacy_scope === "public" ? "ציבורי" : "גישה מוגבלת"}</small>
    <h3>{item.statement}</h3>
    {selected && study.source && <div className="sod29-actions">
      <StudyJump id="study-source">להודעת המקור</StudyJump>
      <StudyJump id="study-members">לכל הממצאים והקשרים</StudyJump>
    </div>}
    <p>{ai ? "חילוץ AI · " + ai : "דרך החילוץ לא תועדה כאן"}{publicCreditName(item.contributor) && " · " + publicCreditName(item.contributor)}</p>
    {item.evidence && <div>ראיה שנשמרה בחילוץ · <q>{item.evidence}</q></div>}
    <div>אימות שמור · {mismatch ? "אי־התאמה בבירור" : item.engine_verified ? "מסומן כמאומת" : "טרם אומת במלואו"}</div>
    {item.value != null && <div>ערך רשום · <GemValue2029 value={item.value}/></div>}
    {arithmetic && <div data-arithmetic={check.value}>בדיקה חשבונית · <bdi dir="ltr">
      {check.operands.map((v,i) => <React.Fragment key={i}>{i > 0 && " + "}<GemValue2029 value={v}/></React.Fragment>)}
      {check.doubled && <> = <GemValue2029 value={check.operands[0]}/> × <GemValue2029 value={2}/></>} = <GemValue2029 value={check.value}/>
    </bdi> · {check.matches ? "השוויון נכון" : "פער מול הטענה"}. הבדיקה אינה מאמתת את מקור המספרים.</div>}
    {check?.expression && (regular ? <><div>בדיקה חוזרת במנוע · רגיל</div>
      <RegularEvidence text={check.expression} recorded={item.value} /></> :
      <p>בדיקה שמורה במנוע · <GemExpression2029 phrase={check.expression} method={check.method} value={check.value}/> · {check.method} · <GemValue2029 value={check.value}/></p>)}
    {check?.matches === false && <p role="note">השיטה שבמקור דורשת בירור. הערך שנשמר לא שונה.</p>}
    {!check && member.check && <p>ערך המילה מוצג בנפרד. הוא אינו מאמת ספירה או פעולה שלמה.</p>}
    {!check && !member.check && <p>{item.kind === "hypothesis" ? "פרשנות שטרם הוכחה" : "אין אימות אוטומטי מלא לטענה זו"}</p>}
    {terms.length > 0 && <div>מונחים בחילוץ · ערכי מילים ברגיל לבדיקה נפרדת
      <div>{terms.map((t,i) => <React.Fragment key={t}>{i > 0 && " · "}<StudyTerm word={t}/></React.Fragment>)}</div>
    </div>}
    {[...references].map(([original,ref]) => {
      const v = study.verses.get(ref.verseIdentity);
      return <div key={original}>מראה המקום בחילוץ · {original}
        {v?.text ? <><RegularEvidence verse={{ref:v.displayRef}} text={v.text} recorded={v.value}/>
          <Link className="sod29-action" to={worldVerseLocation(v)}>לקריאת {v.displayRef} בפרק</Link></> :
          <small>הפסוק לא אומת מול המקרא</small>}</div>;
    })}
    <p>{worldNodeLocation(attachment) ? <Link to={worldNodeLocation(attachment)}>להצמדה המתועדת בעץ</Link>
      : item.promoted_node_id ? "נשמר יעד עץ, ההצמדה דורשת בדיקה" : "אין הצמדה מתועדת לעץ ברשומה"}</p>
    {other.length > 0 && <details><summary>אזכורים תואמים בתוך אותו מקור · {other.length}</summary>
      <p>לניווט לפי מונח מפורש בקשר. אלה אינם מקורות עצמאיים.</p>
      {other.map(({item:r}) => <p key={r.id}><Link to={worldStudyHref(r.id)}>{r.statement}</Link></p>)}</details>}
    <div className="sod29-actions">
      {!selected && <Link className="sod29-action" to={worldStudyHref(item.id)}>לפתיחת {item.kind === "relation" ? "הקשר" : "הממצא"} במחקר</Link>}
      {selected && Handoff && <button data-action-id="world.studytools" type="button" className="sod29-action" data-study-actions=""
        onClick={() => shell.openInspect({
          id:item.id, type:"research_object", href:worldStudyHref(item.id), locator:"study-row-" + item.id,
          label:kind + (focus.value == null ? "" : " · " + focus.value),
          expression:focus.expression, method:focus.method, resultValue:focus.value,
        })}>מיקוד, שמירה והוספה למחקר</button>}
      {selected && Handoff && <Handoff type="research_object" id={item.id} sourceRef={item.source_ref}
        label="ממצא במחקר בעולם" studyFocus={focus} labelAction="המשך מחקר בהיכל" />}
    </div>
  </article>;
}

function LensResults({ family, item, cursor }) {
  const location = useLocation();
  const [result,set] = React.useState(null);
  const [attempt,retry] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    readLensPage(family,item,{admin:true,signal:controller.signal,cursor})
      .then(page=>{ if (!controller.signal.aborted) set(page); })
      .catch(()=>{ if (!controller.signal.aborted) set({error:true}); });
    return ()=>controller.abort();
  },[attempt,item,family,cursor]);
  if (!result) return <WaitingLine data-world-return-pending="lens">קורא את הממצאים…</WaitingLine>;
  if (result.error) return <button data-action-id="world.lensretry" className="sod29-action" onClick={()=>{set(null);retry(n=>n+1);}}>הקריאה נכשלה · ניסיון נוסף</button>;
  return <>
    {result.topics?.map(topic=><p key={topic.id}>הפניה מפורשת לפוסט בכרטיס הנושא · <Link to={topic.href}
      state={worldReturnLinkState(location.pathname+location.search)}>{topic.title}</Link></p>)}
    {!result.links.length && !result.topics?.length && <p>לא נמצאו הפניות מדויקות זמינות במקבץ הזה.</p>}
    {result.links.map(link=><div key={link.id} id={"lens-"+item.id+"-"+link.id} data-world-return-anchor="">
      <p>{link.statement}</p>
      <small>{link.credit} · {researchPublicStatusPresentation(link.status)?.label || link.status} · {link.scope === "public" ? "ציבורי" : "גישה מוגבלת"}</small>
      <div>{link.kind === "number" ? "אותו ערך רשום בלבד" : link.kind === "post" ? "הפניה ישירה לפוסט המקור" :
        link.kind === "contributor" ? "הודעת מקור בספריית החוקר" : <>מונחים זהים בחילוץ · {link.matches.join(" · ")}
          {link.quoted.length > 0 ? " · גם בטקסט המקור · "+link.quoted.join(" · ") : " · נדרש בירור מול המקור"}</>}</div>
      <Link className="sod29-action" data-world-return-control={"lens-"+link.id}
        state={worldReturnLinkState(location.pathname+location.search)} to={link.href}>לממצא, למקור ולחישוב</Link>
    </div>)}
    {result.next && <WorldLens family={family} item={item} cursor={result.next}/>}
  </>;
}

export function WorldLens({family,item,cursor}) {
  const {isAdmin,user,loading} = useAuth();
  const kind = lensKind(family,item);
  const key = [user?.id,family,item.id,cursor?.batch,cursor?.offset].join("-");
  const [open,toggle] = useRememberedOpen("world-lens-"+key,false);
  if (!kind || isAdmin !== true || loading || !user?.id) return null;
  return <details data-world-lens={kind} data-world-reader-private="true" open={open} onToggle={toggle}>
    <summary>{cursor ? "למקבץ הבא" : ({topic:"ממצאים לפי ביטויי הנושא",post:"מחקרים שמפנים לפוסט הזה",
      contributor:"ממצאים מהודעות החוקר",station:"אזכורי שם הספירה בחילוץ",number:"ממצאים לפי הערך הרשום"})[kind]}</summary>
    {!cursor && (kind === "station" || kind === "topic") && <p>התאמת מונחים לעיון. המשמעות והשיוך טעונים בדיקה.</p>}
    {open && <LensResults key={key} family={family} item={item} cursor={cursor}/>}
  </details>;
}

function StudyContexts({row,source}) {
  const location = useLocation();
  const [result,set] = React.useState(null);
  const [attempt,retry] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    readStudyLenses(row,source,{admin:true,signal:controller.signal})
      .then(links=>{ if (!controller.signal.aborted) set({links}); })
      .catch(()=>{ if (!controller.signal.aborted) set({error:true}); });
    return ()=>controller.abort();
  },[row,source,attempt]);
  if (!result) return <WaitingLine data-world-return-pending="contexts">בודק הקשרים בעץ…</WaitingLine>;
  if (result.error) return <button data-action-id="world.contextretry" className="sod29-action" onClick={()=>{set(null);retry(n=>n+1);}}>קריאת ההקשרים נכשלה · ניסיון נוסף</button>;
  if (!result.links.length) return <p>לא נמצא ביטוי זהה בעדשות שנבדקו. קשרי המספר מוצגים בנפרד.</p>;
  return <section data-study-contexts="">
    <h3>אותו ממצא בהקשרים נוספים</h3>
    {[...new Set(result.links.flatMap(link=>link.matches.map(m=>m.line)).filter(Boolean))].map(line=>
      <p key={line} style={{overflowWrap:"anywhere"}}>מתוך הודעת המקור · {line}</p>)}
    {result.links.map(link=><div key={link.id} id={"study-lens-"+link.id} data-world-return-anchor="">
      <strong>{link.kind === "station" ? "שם ספירה" : link.kind === "post" ? "פוסט מצוטט בנושא" : "נושא"} · {link.title}</strong>
      {link.matches.map(m=><div key={m.term}>״{m.term}״ · {m.inSource ? "מופיע בחילוץ ובטקסט המקור" : "מופיע בחילוץ · נדרשת בדיקת המקור"}</div>)}
      {link.accompanying?.length > 0 && <div>ביטויים נוספים מהכרטיס באותה הודעה · {link.accompanying.join(" · ")}</div>}
      <Link className="sod29-action" data-world-return-control={"context-"+link.id}
        state={worldReturnLinkState(location.pathname+location.search)} to={link.href}>{link.kind === "station" ? "לקשרי הספירה" : "לקריאת הנושא"}</Link>
    </div>)}
    <small>הקשרים לעיון בלבד. התאמה בשם או בביטוי אינה מאמתת פרשנות, שיוך קבוע או התכנסות של ראיות עצמאיות.</small>
  </section>;
}

function ClaimSource({ entry, current, comparison = false }) {
  const { row, source, duplicateOf, reason, sameIdentity } = entry;
  const [open, toggle] = useRememberedOpen("claim-source-" + current + "-" + row.id, false);
  const status = researchPublicStatusPresentation(row.status)?.label || row.status;
  const time = sourceTimestamp(source.created_at);
  const media = publicStorageMedia(source.image_url) || publicStorageMedia(source.thumb_url);
  return <li id={"claim-source-"+row.id} data-world-return-anchor="" data-claim-item={row.id}>
    <details open={open} onToggle={toggle}>
      <summary>{publicCreditName(source.credit || source.speaker) || "ללא קרדיט במקור"} · {time} · פתיחת הודעת המקור</summary>
      <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{source.text || "אין טקסט בהודעה"}</div>
      {(source.image_url || source.thumb_url) && <SourceEvidence source={{media,mediaUnavailable:!media}}/>}
      <small>נוסח הרשומה · {row.statement} · {publicCreditName(row.contributor) || "ממצא המערכת"} · {status}</small>
    </details>
    {comparison && <p>{row.statement} · {reason === "method" ? "שיטת חישוב אחרת" :
      reason === "extension" ? "הרחבה לפי הפניית המקור" : "הבדל בין הרשומות דורש בירור"}
      {sameIdentity && " · זהות המקור והטענה חוזרת"}</p>}
    {entry.repeatedBody && <small>נוסח ההודעה חוזר במקור אחר · אין להסיק עצמאות ראייתית</small>}
    {duplicateOf && <small>רישום חוזר של אותה זהות · אינו ראיה נוספת</small>}
    {row.id === current ? <small>הממצא שנפתח</small> :
      <Link className="sod29-action" to={worldStudyHref(row.id)}
        data-world-return-control={"claim-"+row.id}>לממצא, לחישוב ולקשרים בהודעה זו</Link>}
  </li>;
}

function ClaimOccurrences({ row, attachment, userId }) {
  const { search } = useLocation();
  const [open,toggle] = useRememberedOpen("world-claim-"+row.id,new URLSearchParams(search).get("occurrences") === "1");
  const [result,setResult] = React.useState(null);
  const [attempt,retry] = React.useState(0);
  React.useEffect(() => {
    if (!open) { setResult(null); return; }
    const controller = new AbortController();
    import("../../lib/research/worldClaimOccurrences2029.js")
      .then(({readWorldClaimOccurrences}) => readWorldClaimOccurrences(row, { admin:Boolean(userId),signal:controller.signal }))
      .then(view => { if (!controller.signal.aborted) setResult({view}); })
      .catch(() => { if (!controller.signal.aborted) setResult({failed:true}); });
    return () => controller.abort();
  },[row,userId,open,attempt]);
  const view = result?.view;
  return <details open={open} onToggle={toggle} className="sod29-card" data-claim-review="">
    <summary>הממצא ומקורותיו · השוואת הופעות וקשרים</summary>
    {open && (!result ? <WaitingLine data-world-return-pending="claim">בודק את זהות המקורות…</WaitingLine> :
      !view ? <button data-action-id="world.claimretry" className="sod29-action" onClick={() => {setResult(null);retry(n=>n+1);}}>
        לא ניתן לאמת את רשימת המקורות · ניסיון נוסף</button> :
      <div data-claim-group={view.canonicalId}>
        <h3>{view.occurrences.find(v => v.row.id === view.canonicalId).row.statement}</h3>
        <p>{view.occurrences.length} רשומות · {view.sourceCount} הודעות מקור באותו שיוך ובהרשאה זו · {view.textCount} נוסחי טקסט שונים</p>
        <small>הקיבוץ משווה את נוסח הטענה, פרטי החישוב שתועדו ומצב האימות. הודעות שונות עשויות לצטט אותה ראיה.</small>
        <ol>{view.occurrences.map(entry => <ClaimSource key={entry.row.id} entry={entry} current={row.id}/>)}</ol>
        {worldNodeLocation(attachment) && <Link className="sod29-action" to={worldNodeLocation(attachment)}>לקשרים של הצומת המתועד בעולם</Link>}
        {view.comparisons.length > 0 && <>
          <h4>נשמרו בנפרד להשוואה</h4>
          <ol>{view.comparisons.map(entry => <ClaimSource key={entry.row.id} entry={entry} current={row.id} comparison/>)}</ol>
        </>}
      </div>)}
  </details>;
}

export function WorldStudy({ findingId, selection = null, Handoff = null }) {
  const { isAdmin, user, loading } = useAuth();
  const location = useLocation();
  const [state,set] = React.useState(null);
  const [attempt,retry] = React.useState(0);
  const allowed = !loading && isAdmin === true && Boolean(user?.id) && Boolean(worldStudyHref(findingId));
  const key = JSON.stringify([user?.id,findingId,selection?.sourceRef,attempt]);
  const result = allowed && state?.key === key ? state : null;
  React.useEffect(() => {
    if (!allowed) { set(null); return; }
    const controller = new AbortController();
    import("../../lib/research/worldAccessReader2029.js")
      .then(({ readStudy }) => readStudy(findingId,selection ? selection.sourceRef : undefined,controller.signal))
      .then(study => {
        if (!controller.signal.aborted) set({key,study});
      }).catch(() => { if (!controller.signal.aborted) set({key,failed:true}); });
    return () => controller.abort();
  }, [allowed,key]);
  const study = result?.study;
  const handoff = "world-heichal-" + findingId + "-study";
  React.useEffect(() => {
    if (!study || selection || wasReturnedEntry()) return;
    const back = location.hash === "#" + handoff;
    const id = back ? handoff : "study-row-" + findingId;
    const top = Number(new URLSearchParams(location.search).get("studyTop"));
    const savedTop = top > 0 && top < window.innerHeight ? top : window.innerHeight / 2;
    return holdPlace(NaN,{anchor:{id,path:[],base:back ? savedTop : 120},
      settled:() => Boolean(document.getElementById(id)),quiet:2600});
  },[study,location.key,selection]);
  if (!allowed) return null;
  if (!result) return <WaitingLine data-world-return-pending="study">קורא את המחקר ואת הודעת המקור…</WaitingLine>;
  if (!study) return <section><p role="alert">המחקר או המקור אינם זמינים בקריאה זו.</p>
    <button data-action-id="world.studyretry" className="sod29-action" onClick={()=>retry(n=>n+1)}>ניסיון קריאה נוסף</button></section>;
  const { source, members, row } = study;
  const selected = members.find(m => m.item.id === findingId);
  const focus = applicableClaimCheck(row,selected.check) || {value:row.value};
  if (selection && (selection.sourceRef !== row.source_ref || (selection.expression || null) !== (focus.expression || null)
      || (selection.method || null) !== (focus.method || null) || selection.resultValue !== (focus.value ?? null))) {
    return <p role="alert">פרטי הממצא השתנו. נדרשת פתיחה חוזרת מהעולם.</p>;
  }
  return <section className="sod29-section" data-world-reader-private="true" data-study={findingId}>
    <h2>המחקר המלא · {members.length} רשומות</h2>
    {selection && <p>המשך מהעולם · {selection.expression} {selection.resultValue != null && " · " + selection.resultValue}</p>}
    <StudyMember member={selected} study={study} selected Handoff={selection ? null : Handoff}/>
    {!selection && <StudyContexts key={key} row={row} source={source}/>}
    {!selection && source?.contributor_id && row.contributor && <ClaimOccurrences key={key} row={row} userId={user.id}
      attachment={selected.projection.documentedTreeAttachment?.targetNodeId}/>}
    {source ? <article className="sod29-card" id="study-source" data-study-source="" tabIndex={-1} style={{scrollMarginTop:115}}>
      <h3>הודעת המקור</h3>
      {!selection && <StudyPublicSource key={key} row={row} source={source} />}
      <div>{publicCreditName(source.credit || source.speaker) || "ללא קרדיט רשום"} · {sourceTimestamp(source.created_at)} · שעון ישראל</div>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{source.text || "ללא טקסט במקור"}</p>
      <small>{source.status === "private" ? "מקור פרטי" : "מעמד המקור · " + source.status}</small>
      {(source.image_url || source.thumb_url) && <SourceEvidence source={{
        media:publicStorageMedia(source.image_url) || publicStorageMedia(source.thumb_url),
        mediaUnavailable:!(publicStorageMedia(source.image_url) || publicStorageMedia(source.thumb_url)),
      }}/>}
    </article> : study.destination
      ? <Link className="sod29-action" to={study.destination}>{row.source_ref.startsWith("posts:") ? "לפוסט המקור" : "לתמונת המקור"}</Link>
      : <p>אין הפניה מדויקת למקור זמין בקריאה זו. מוצג הממצא שנבחר בלבד.</p>}
    {source && <nav id="study-members" tabIndex={-1} style={{scrollMarginTop:115}} aria-label="ניווט בחילוץ">
      <h3>החילוץ המלא מאותו מקור</h3>
      <StudyJump id={"study-row-"+findingId}>חזרה לממצא שנבחר</StudyJump>
      <details><summary>מעבר ישיר בין הרשומות · {members.length}</summary>
        {members.map(({item}) => <p key={item.id}><StudyJump id={"study-row-"+item.id}>{item.statement}</StudyJump></p>)}
      </details>
    </nav>}
    <div className="sod29-list">{members.filter(m => m !== selected).map(m =>
      <StudyMember key={m.item.id} member={m} study={study} selected={false}/>)}</div>
  </section>;
}

function StudyPublicSource({ row, source }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = React.useState("");
  const request = React.useRef(0);
  React.useEffect(() => {
    setStatus("");
    return () => { request.current++; };
  }, [location.key]);
  if (!["live", "intake"].includes(source.status) ||
      (source.expires_at && !(Date.parse(source.expires_at) > Date.now()))) return null;
  async function open() {
    const token = ++request.current;
    setStatus("pending");
    try {
      const { readWorldChannelOccurrence } = await import("../../lib/research/worldChannelOccurrence2029.js");
      const href = await admittedOccurrence(row.source_ref, source, readWorldChannelOccurrence);
      if (token !== request.current) return;
      if (!href) return setStatus("אין גרסה זמינה בקריאה הציבורית");
      navigate(href, { state: worldReturnLinkState(location.pathname + location.search + location.hash) });
    } catch {
      if (token === request.current) setStatus("בדיקת המקור נכשלה. אפשר לנסות שוב");
    }
  }
  return <div className="sod29-actions">
    <button type="button" className="r29-btn is-quiet" data-action-id="world.admittedsource" onClick={open} disabled={status === "pending"}>
      {status === "pending" ? <WaitingLine as="span">בודק גישה…</WaitingLine> : "בדיקה ופתיחה של נוסח המקור הציבורי"}</button>
    {status && status !== "pending" ? <span role="status">{status}</span> : null}
  </div>;
}
