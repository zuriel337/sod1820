import { WorldBranchTrail } from "./WorldBranchTrail2029.jsx";
import WaitingLine from "../WaitingLine.jsx";
import { returningFromFinding } from "../../lib/research/worldCapabilityNavigation2029.js";
import { messageTarget, findingTarget } from "../../lib/research/worldReaderActions2029.js";
import WorldResearchActions2029 from "./WorldResearchActions2029.jsx";
import React, { useEffect, useRef, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { canPopWorldReturn, wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { readWorldChannelOccurrence } from "../../lib/research/worldChannelOccurrence2029.js";
import { channelUpdateOccurrenceId, contributorSourceLocator, sourceOccurrenceElementId, worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { approvedReturnHref } from "../contributor2029/contributorLinkPolicy2029.js";
import { GroupMessageText, GroupSourceBadge, GroupSourceCreator, GroupSourceMedia } from "./GroupSourceMeta2029.jsx";
import WorldZviSourceFindings2029 from "./WorldZviSourceFindings2029.jsx";

const HeichalFindingAction = React.lazy(() => import("../heichal/HeichalFindingAction2029.jsx"));

function focusReading(node) {
  if (!node || wasReturnedEntry()) return;
  const frame = requestAnimationFrame(() => {
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "start" });
  });
  return () => cancelAnimationFrame(frame);
}

function FocusedFinding({ findingId, sourceRef, returnHref, focusOnLoad }) {
  const [state, setState] = useState(null);
  const anchor = useRef(null);
  useEffect(() => {
    let active = true;
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingById }) => fetchWorldPublicFindingById(findingId))
      .then(finding => {
        const sourceId = channelUpdateOccurrenceId(sourceRef);
        if (active) setState({ finding: sourceId && channelUpdateOccurrenceId(finding?.sourceRef) === sourceId ? finding : null });
      })
      .catch(() => { if (active) setState({ failed: true }); });
    return () => { active = false; };
  }, [findingId, sourceRef]);
  useEffect(() => { if (state && focusOnLoad) return focusReading(anchor.current); }, [state, focusOnLoad]);

  const finding = state?.finding;
  return <section id={`source-finding-${findingId}`} data-world-return-pending={!state || undefined}
    data-world-return-anchor ref={anchor} tabIndex={-1} style={{ scrollMarginTop: 96 }} className="sod29-section">
    {finding ? <>
      <h3>{finding.statement}</h3><p>{finding.statusLabel} · {finding.attributionLabel || "ייחוס לא צוין"}</p>
      <div className="sod29-actions">
        <Link className="sod29-action" to={finding.canonicalFindingHref} state={worldReturnLinkState(returnHref)}>לממצא המלא</Link>
        <WorldResearchActions2029 target={findingTarget(finding)} />
        {HeichalFindingAction ? <React.Suspense fallback={null}><HeichalFindingAction findingId={findingId}
          title={finding.statement} findingHref={finding.canonicalFindingHref} sourceRef={sourceRef} returnHref={returnHref} /></React.Suspense> : null}
      </div>
    </> : !state ? <WaitingLine>פותח את הממצא המשויך…</WaitingLine>
      : <p role="status">{state.failed ? "קריאת הממצא נכשלה." : "הממצא אינו זמין עם מקור זה בקורא הציבורי."}</p>}
  </section>;
}

export default function WorldChannelOccurrence2029({ sourceRef, at, focusedFinding, via }) {
  const location = useLocation();
  const navigate = useNavigate();
  const anchor = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const key = JSON.stringify([sourceRef, at, attempt]);
  useEffect(() => {
    let active = true;
    readWorldChannelOccurrence(sourceRef, { at })
      .then(item => { if (active) setState({ key, item }); })
      .catch(() => { if (active) setState({ key, failed: true }); });
    return () => { active = false; };
  }, [key, sourceRef, at]);

  const resolved = state?.key === key;
  const item = resolved ? state.item : null;
  const returnHref = worldChannelOccurrenceHref(sourceRef, { at, via, focusedFinding });
  const validFinding = returnHref?.endsWith(`#source-finding-${focusedFinding}`) ? focusedFinding : null;


  const group = item?.readingKind === "group";
  const zvi = via === "zvi" || item?.creatorSlug === "tzvi-opoc";
  const libraryHref = contributorSourceLocator(sourceRef, { slug: "tzvi-opoc" }).href;
  const readingReturn = approvedReturnHref(location.state?.returnTo,
    typeof window === "undefined" ? "https://sod1820.co.il" : window.location.origin);
  // A direct finding deep link opens its evidence. When coming *from*
  // that same finding the destination is the message above the evidence.
  const focusFooter = Boolean(validFinding && location.hash !== "#" + sourceOccurrenceElementId(sourceRef)
    && !returningFromFinding(readingReturn, validFinding));
  useEffect(() => {
    if (resolved && !focusFooter) return focusReading(anchor.current);
  }, [resolved, focusFooter, key]);

  const videoReturn = /^\/video\/[0-9a-f]{32}$/i.test(location.state?.videoReturn || "") ? location.state.videoReturn : null;
  return <article className="sod29-section" id={sourceOccurrenceElementId(sourceRef) || undefined} style={{ scrollMarginTop: 96 }} ref={anchor} tabIndex={-1}
    data-world-return-pending={!resolved || undefined} data-world-return-anchor data-exact-source={sourceRef}
    data-world-reader-source={item ? sourceRef : undefined} data-world-reader-href={item ? worldChannelOccurrenceHref(sourceRef, { at }) : undefined}>
    <WorldBranchTrail branch="sources" />
    <div className="sod29-section-head"><div><h2>הודעת המקור</h2>{item ? <GroupSourceBadge item={item} /> : null}</div>
      <div className="sod29-actions">
        {readingReturn && readingReturn !== returnHref ? <Link className="sod29-action" to={readingReturn} onClick={(event) => {
          if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
            || !canPopWorldReturn(readingReturn, location.state)) return;
          event.preventDefault();
          navigate(-1);
        }}>חזרה למקום הקריאה</Link> : null}
        {zvi ? <Link className="sod29-action" to={group ? `/world?view=sources&source=tzvi-opoc${at ? `&at=${encodeURIComponent(at)}&sourceRef=${encodeURIComponent(sourceRef)}` : ""}#world-zvi-source-timeline` : libraryHref}>לספריית צבי</Link> : null}
        {via === "home" ? <Link className="sod29-action" to="/2029#home-sources">למקורות בדף הבית</Link> : null}
        {videoReturn ? <Link className="sod29-action" to={videoReturn}><NavigationIcon2029 name="back" size={18} /> חזרה לסרטון</Link> : null}
      </div>
    </div>
    {!resolved ? <WaitingLine>טוען את הודעת המקור…</WaitingLine> : null}
    {resolved && !item ? <p role="status">{state.failed ? "קריאת המקור נכשלה." : "הודעה זו אינה זמינה במסלול הקריאה הציבורי."}
      {state.failed ? <button data-action-id="world.occurrenceretry" type="button" className="sod29-action" onClick={() => setAttempt(current => current + 1)}>נסה שוב</button> : null}</p> : null}
    {item ? <>
      <p className="ws29-credit">{item.at ? <time dateTime={item.at}>נקלט · {bilingualDateLabel(item.at)}</time> : "מועד קליטה לא צוין"}</p>
      {group ? <p><GroupSourceCreator item={item} prefix="מאת: " /> · נוסח ציבורי מושחר · טרם נבדק</p>
        : item.creator || item.attributionPending ? <p>{item.creator ? `קרדיט בהודעה · ${item.creator}` : "קרדיט לא צוין"}
          {item.attributionPending ? " · זהות המחבר טרם אומתה מול המקור" : ""}</p> : null}
      <GroupSourceMedia key={sourceRef} item={item} />
      {item.fullText ? <p className="ws29-original" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}><GroupMessageText text={item.fullText} /></p> : null}
      <div className="sod29-actions">
        <WorldResearchActions2029 target={messageTarget(sourceRef, item)} />
        {item.relatedHref ? <Link className="sod29-action" to={item.relatedHref}>הפרסום המקושר להודעה</Link> : null}
      </div>
      {validFinding ? <FocusedFinding key={validFinding} focusOnLoad={focusFooter} findingId={validFinding} sourceRef={sourceRef} returnHref={returnHref} /> : null}
      <WorldZviSourceFindings2029 sourceRef={sourceRef} returnTo={returnHref} scope="all"
        exactSourceReturn={id => worldChannelOccurrenceHref(sourceRef, { at, via, focusedFinding: id })} />
    </> : null}
  </article>;
}
