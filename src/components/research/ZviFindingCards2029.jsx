import React from "react";
import { Link } from "react-router-dom";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { researchPublicStatusPresentation } from "../../lib/research/researchObjectPresentation.js";
import ZviFindingOccurrences2029 from "./ZviFindingOccurrences2029.jsx";
import "./WorldZviApprovedFindings2029.css";

const Discussion = import.meta.env?.ROYAL_GROUP_REVIEW === true
  ? React.lazy(() => import("../community2029/CommunityDiscussion2029.jsx")) : null;

const HeichalFindingAction = React.lazy(() => import("../heichal/HeichalFindingAction2029.jsx"));

// The same public finding presentation serves the source, World and number
// surfaces. Callers decide eligibility; this component never creates relations.
export function groupPublicFindingWording(rows = [], groupExactWording) {
  const groups = new Map(), seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.id || seen.has(row.id)) continue;
    seen.add(row.id);
    // Same wording groups only within one governance tier: a "טרם אומת" occurrence is never
    // shown under a verified headline (or the reverse).
    const tier = researchPublicStatusPresentation(row.publicationState ?? row.status)?.tier ?? 0;
    const key = row.zviCluster ? `zvi:${row.zviCluster}` : !row.zviSource && groupExactWording && row.exactTextFingerprint
      ? `${row.exactTextFingerprint}:${tier}` : `finding:${row.id}`;
    const members = groups.get(key) || [];
    members.push(row);
    groups.set(key, members);
  }
  return [...groups.values()];
}

export default function ZviFindingCards2029({
  rows = [],
  returnTo,
  claimedNumber = null,
  showSource = true,
  sourceHrefAllowed = null,
  singleColumn = false,
  groupExactWording = false,
  renderDate,
  itemId,
  exactSourceReturn = null,
}) {
  const groups = groupPublicFindingWording(rows, groupExactWording);
  return <ul className="zvi-research__grid" style={singleColumn ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>{groups.map((members) => {
    const row = members[0];
    const publication = row.publicationState ?? row.status;
    const sourceAllowed = showSource && row.sourceHref
      && (typeof sourceHrefAllowed !== "function" || sourceHrefAllowed(row.sourceHref));
    const readingReturn = typeof returnTo === "function" ? returnTo(row) : returnTo;
    return <li className="zvi-research__card" key={row.id} id={itemId?.(row)}>
      <div className="zvi-research__card-labels">
        <span>{row.kindLabel || "ממצא מחקר"}</span>
        {researchPublicStatusPresentation(publication) ? <span className={`sod29-research-status${researchPublicStatusPresentation(publication).verified ? "" : " is-unverified"}`}
          data-public-research-status={publication}>{researchPublicStatusPresentation(publication).label}</span> : null}
        {claimedNumber != null ? <span>מספר המופיע בממצא: {claimedNumber}</span> : null}
      </div>
      <span className="zvi-research__excerpt-label">תקציר הממצא · לחצו לקריאה</span>
      <Link className="zvi-research__excerpt" to={row.findingHref} state={worldReturnLinkState(readingReturn)}>{row.title || "ממצא ציבורי"}{row.summaryTruncated ? "…" : ""}</Link>
      {renderDate?.(row.createdAt)}
      {row.contributor ? <p className="zvi-research__byline">ייחוס ברשומה: <bdi>{row.contributor}</bdi></p> : null}
      {row.roleLabel ? <p className="zvi-research__note">{row.roleLabel}</p> : null}
      {row.ocrNeedsReview ? <p className="zvi-research__note">סריקת OCR — נדרשת בדיקה מול המקור; אינו ציטוט מאומת.</p> : null}
      {sourceAllowed ? <div className="zvi-research__actions"><Link className="zvi-research__action" to={row.sourceHref} state={worldReturnLinkState(readingReturn)}>פתיחת המקור</Link></div> : null}
      {HeichalFindingAction && exactSourceReturn ? <React.Suspense fallback={null}>
        <HeichalFindingAction findingId={row.id} title={row.title} sourceRef={row.sourceRef}
          findingHref={row.findingHref} returnHref={exactSourceReturn(row.id)} />
      </React.Suspense> : null}
      {Discussion && members.length === 1 && readingReturn?.split(/[?#]/,1)[0] === "/world" &&
        <React.Suspense fallback={null}><Discussion finding={row}/></React.Suspense>}
      {row.zviCluster ? <ZviFindingOccurrences2029 findingId={row.id} members={members} returnTo={readingReturn} sourceAllowed={sourceHrefAllowed} />
        : members.length > 1 ? <details className="zvi-research__note">
        <summary>{members.length} מופעים באותו נוסח מוצג</summary>
        <ul>{members.map((occurrence, index) => {
          const allowed = showSource && occurrence.sourceHref
            && (typeof sourceHrefAllowed !== "function" || sourceHrefAllowed(occurrence.sourceHref));
          return <li key={occurrence.id}>
            <Link to={occurrence.findingHref} state={worldReturnLinkState(readingReturn)}>פריט {index + 1}</Link>
            {occurrence.contributor ? <> · <bdi>{occurrence.contributor}</bdi></> : null}
            {occurrence.createdAt ? <> · {renderDate ? renderDate(occurrence.createdAt) : bilingualDateLabel(occurrence.createdAt)}</> : null}
            {researchPublicStatusPresentation(occurrence.publicationState) ? <> · {researchPublicStatusPresentation(occurrence.publicationState).label}</> : null}
            {allowed ? <> · <Link to={occurrence.sourceHref}>פתיחת המקור</Link></> : null}
          </li>;
        })}</ul>
      </details> : null}
    </li>;
  })}</ul>;
}
