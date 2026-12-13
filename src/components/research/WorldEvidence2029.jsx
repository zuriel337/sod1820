import { worldPreviewMaterialExclusion } from "../../lib/research/worldPreviewMaterialScope.js";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { holdPlace, wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { calcGem } from "../../lib/gematriaCore.js";
import { stripHtml } from "../../lib/format.js";
import CanonicalVerseCards2029 from "../experience2029/CanonicalVerseCards2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import {
  readWorldStudyRows, studyCalculation, studyVerseIdentity, worldNodeLocation, worldStudyHref,
  worldItemTarget, worldRegularTrace, worldSourceExcerpt, worldVerseLocation,
} from "../../lib/research/worldLandingNavigation.js";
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
  const href = source && worldExactSourceHref(ref);
  const excerpt = worldSourceExcerpt(source?.text, calc?.expression || expression);
  const same = row.value != null && String(row.value) === String(anchor);
  return <div data-evidence="research">
    {!loading && isAdmin && ref?.startsWith("channel_updates:") && worldStudyHref(row.id) &&
      <Link className="sod29-action" to={worldStudyHref(row.id)} state={worldReturnLinkState(location.pathname + location.search)}>למחקר המלא ולמקור</Link>}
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

// The same guarded occurrence is read again on arrival in the workspace.
// No message body, member list, or calculation is accepted from the URL.
async function readStudy(id, expectedRef, signal) {
  const [access, sources, registry, arithmetic, methods] = await Promise.all([
    import("../../lib/research/researchViewMode.js"), import("../../lib/research/contributorFindingsProjection.js"),
    import("../../lib/research/worldAllResearchProjection.js"),
    import("../../lib/research/worldLegacyReplayProjection.js"), import("../../lib/gematria.js"),
  ]);
  const client = access.researchReaderForMode(access.PROJECTOR_MODE.ADMIN_ALL);
  const { row, rows, source } = await readWorldStudyRows({ client, id, expectedRef, signal,
    occurrence:sources.readChannelSourceOccurrence, excluded:worldPreviewMaterialExclusion });
  const verses = new Map();
  const members = rows.map(item => {
    const parts = [...new Set([...(item.terms || []), ...(item.relates || [])].filter(t => typeof t === "string" && t.trim()))];
    const references = new Map();
    for (const word of parts) {
      const ref = studyVerseIdentity(word, verseIdentity, calcGem, methods.hebrewNumeral);
      if (ref) {
        references.set(word,ref);
        if (!verses.has(ref.verseIdentity)) verses.set(ref.verseIdentity,ref);
      }
    }
    const terms = (item.terms || []).filter(t => typeof t === "string" && !references.has(t));
    const projection = registry.normalizeWorldAllResearchRow(item);
    const check = studyCalculation(item, { calcGem, terms, replay:arithmetic.replayWorldArithmeticExpression,
      recorded:recordedFindingCalculation(item) });
    return { item, projection, check, parts, references };
  });
  // Only the named book, chapter and verse. An equal number isn't a locator.
  for (const ref of verses.values()) {
    const { data, error } = await access.getPublicResearchClient().from("tanach_verses")
      .select("book_idx,chapter,verse,text,ragil").eq("book_idx",ref.corpusBookIndex)
      .eq("chapter",ref.chapter).eq("verse",ref.verse).abortSignal(signal).maybeSingle();
    if (!error && data?.text && verseIdentity({ bookIdx:data.book_idx,chapter:data.chapter,verse:data.verse })?.verseIdentity === ref.verseIdentity) {
      verses.set(ref.verseIdentity,{ ...ref, text:data.text, value:data.ragil });
    }
  }
  return { row, source, members, verses };
}

function StudyTerm({ word }) {
  if (/^\d+$/u.test(word)) return <GemValue2029 value={Number(word)} />;
  if (!/[א-ת]/u.test(word) || /\d/u.test(word)) return <span>{word}</span>;
  const value = calcGem(word);
  return <span><GemExpression2029 phrase={word} value={value} method="ragil" />{" "}
    <GemValue2029 phrase={word} value={value} method="ragil" /></span>;
}

function StudyJump({ id, children }) {
  return <button className="sod29-action" type="button" onClick={() => {
    const target = document.getElementById(id);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({ block:"start" });
  }}>{children}</button>;
}

function StudyMember({ member, study, selected, Handoff }) {
  const shell = use2029Shell();
  const { item, projection, check, parts, references } = member;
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
  return <article className="sod29-card" id={"study-row-"+item.id} data-study-row={item.id} tabIndex={-1}
    aria-current={selected ? "location" : undefined} style={{overflowWrap:"anywhere",lineHeight:1.65,scrollMarginTop:115}}>
    <small>{selected && "הממצא שנבחר · "}{kind} · {researchPublicStatusPresentation(item.status)?.label || item.status} · {item.privacy_scope === "public" ? "ציבורי" : "גישה מוגבלת"}</small>
    <h3>{item.statement}</h3>
    {selected && study.source && <div className="sod29-actions">
      <StudyJump id="study-source">להודעת המקור</StudyJump>
      <StudyJump id="study-members">לכל הממצאים והקשרים</StudyJump>
    </div>}
    <p>{ai ? "חילוץ AI · " + ai : "דרך החילוץ לא תועדה כאן"}{item.contributor && " · " + item.contributor}</p>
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
    {!check && <p>{item.kind === "hypothesis" ? "פרשנות שטרם הוכחה" : "אין אימות אוטומטי מלא לטענה זו"}</p>}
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
      {selected && Handoff && <button type="button" className="sod29-action" data-study-actions=""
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
    readStudy(findingId,selection ? selection.sourceRef : undefined,controller.signal).then(study => {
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
  if (!result) return <p role="status" data-world-return-pending="study">קורא את המחקר ואת הודעת המקור…</p>;
  if (!study) return <section><p role="alert">המחקר או המקור אינם זמינים בקריאה זו.</p>
    <button className="sod29-action" onClick={()=>retry(n=>n+1)}>ניסיון קריאה נוסף</button></section>;
  const { source, members, row } = study;
  const selected = members.find(m => m.item.id === findingId);
  const focus = selected.check || {value:row.value};
  if (selection && (selection.sourceRef !== row.source_ref || (selection.expression || null) !== (focus.expression || null)
      || (selection.method || null) !== (focus.method || null) || selection.resultValue !== (focus.value ?? null))) {
    return <p role="alert">פרטי הממצא השתנו. נדרשת פתיחה חוזרת מהעולם.</p>;
  }
  return <section className="sod29-section" data-world-reader-private="true" data-study={findingId}>
    <h2>המחקר המלא · {members.length} רשומות</h2>
    {selection && <p>המשך מהעולם · {selection.expression} {selection.resultValue != null && " · " + selection.resultValue}</p>}
    <StudyMember member={selected} study={study} selected Handoff={selection ? null : Handoff}/>
    {source ? <article className="sod29-card" id="study-source" data-study-source="" tabIndex={-1} style={{scrollMarginTop:115}}>
      <h3>הודעת המקור</h3>
      <div>{source.credit || source.speaker || "ללא קרדיט רשום"} · {new Date(source.created_at).toLocaleString("he-IL",{timeZone:"Asia/Jerusalem"})} · שעון ישראל</div>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{source.text || "ללא טקסט במקור"}</p>
      <small>{source.status === "private" ? "מקור פרטי" : "מעמד המקור · " + source.status}</small>
    </article> : <p>לא נמצאה הפניה מדויקת להודעת מקור. מוצג הממצא שנבחר בלבד.</p>}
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
