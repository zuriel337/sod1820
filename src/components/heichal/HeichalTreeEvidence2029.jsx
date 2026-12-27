import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import WaitingLine from "../WaitingLine.jsx";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SpatialMethodStage2029 = React.lazy(() => import("../gematria2029/SpatialMethodStage2029.jsx"));
const ZviFindingOccurrences2029 = React.lazy(() => import("../research/ZviFindingOccurrences2029.jsx"));
const relationLabels = {
  mentions: "אזכור", contains: "מכיל", contained_in: "כלול בתוך", related: "קשר כללי",
  equals: "שוויון מתועד", documents: "תיעוד", converges_on: "התכנסות אל", derived_from: "נגזר מתוך",
  cross: "הצלבה", bridges_to: "גשר", has_language_bridge: "גשר שפה", cipher_link: "קישור לצופן",
};

export function heichalFindingId(context) {
  const { subject, selection } = context || {};
  if (subject?.type !== "research_object" || !uuid.test(subject.id)) return null;
  return !selection?.findingId || selection.findingId === subject.id ? subject.id : null;
}

export function heichalEntityRequest(context) {
  const { subject, selection } = context || {};
  if (!subject?.id || !subject.type || subject.type === "research_object") return null;
  const explicit = subject.id.startsWith("node:") ? subject.id.slice(5) : null;
  const selected = selection?.entityType === subject.type && selection.entityId === subject.id ? subject.id : null;
  const nodeId = [explicit, selected].find(value => uuid.test(value || ""));
  return nodeId ? { nodeId } : { type: subject.type, key: subject.id };
}

function endpointHref(endpoint) {
  if (endpoint?.type === "number" && /^\d+$/.test(endpoint.label) && Number.isSafeInteger(Number(endpoint.label))) {
    return `${NUMBER_PAGE_BASE}/${Number(endpoint.label)}`;
  }
  return endpoint?.type === "post" && /^\/post\/[^/?#\\\s]+$/.test(endpoint.href || "") ? endpoint.href : null;
}

export function HeichalGraphRelations2029({ data }) {
  const relations = data?.graph?.relations || [];
  const [limit, setLimit] = useState(12);
  if (!relations.length) return null;
  return <details id="heichal-tree-relations" className="sod29-section">
    <summary>קשרים מתועדים סביב העוגן · {relations.length} בקריאה זו</summary>
    <ul className="sod29-list">
      {relations.slice(0, limit).map(finding => {
        const relation = finding.projection?.relations?.[0];
        if (!relation) return null;
        const target = relation.fromNodeId === data.identity.nodeId ? relation.to : relation.from;
        const href = endpointHref(target);
        const label = Object.hasOwn(relationLabels, relation.relationType)
          ? relationLabels[relation.relationType] : `סוג קשר שמור: ${relation.relationType}`;
        return <li className="sod29-row" key={relation.id}>
          <div><strong>{relation.from?.label} ← {relation.to?.label}</strong>
            <small>{label}</small>
            {finding.provenance?.createdAt ? <small>נוסף לעץ · {bilingualDateLabel(finding.provenance.createdAt)}</small> : null}
            {finding.projection?.dimensions?.sourceOccurrences?.length > 1 ? <details>
              <summary>רשומות של אותו קשר</summary>
              <ul>{finding.projection.dimensions.sourceOccurrences.map(ref => <li key={ref}><code dir="ltr">{ref}</code></li>)}</ul>
            </details> : null}
          </div>
          {href ? <Link className="sod29-action" to={href}>פתח {target.label}</Link> : null}
        </li>;
      })}
    </ul>
    {limit < relations.length ? <button type="button" className="sod29-action" onClick={() => setLimit(current => current + 12)}>עוד קשרים</button> : null}
  </details>;
}

function FindingTreeRelations({ nodeId, retainZviRepeats }) {
  const [state, setState] = useState(null);
  async function open() {
    setState({ loading: true });
    try {
      const { fetchCanonicalGraphEntityFindings } = await import("../../lib/research/entityGraphFinding.js");
      const [anchor, ...relations] = await fetchCanonicalGraphEntityFindings(nodeId, { relationLimit: 24, mediaRelationLimit: 8, retainZviRepeats });
      setState({ data: anchor?.subject?.type === "number" ? { identity: { nodeId }, graph: { relations } } : null });
    } catch {
      setState({ failed: true });
    }
  }
  const allowedRelations = state?.data?.graph?.relations?.length;
  return <div>
    {!state?.data ? <button type="button" className="sod29-action" disabled={state?.loading} onClick={open}>קשרים מצומת המספר המתועד</button> : null}
    {state?.loading ? <WaitingLine>טוען קשרים מתועדים…</WaitingLine> : null}
    {state?.failed ? <p role="status">קריאת הקשרים נכשלה.</p> : null}
    {state && "data" in state && !allowedRelations ? <p role="status">הקורא הציבורי לא החזיר קשרים לצומת בחלון זה.</p> : null}
    {allowedRelations ? <HeichalGraphRelations2029 data={state.data} /> : null}
  </div>;
}

function FindingSpatialEvidence({ calculation }) {
  const { expression, method, value } = calculation;
  const [state, setState] = useState(null);
  async function open() {
    setState({ loading: true });
    try {
      const { fetchGematriaMethodTrace } = await import("../../lib/research/gematriaTrace.js");
      const finding = await fetchGematriaMethodTrace(method, expression);
      setState({ trace: finding?.projection?.dimensions?.trace || null });
    } catch {
      setState({ failed: true });
    }
  }
  return <section className="sod29-section" aria-label="המחשת החישוב">
    <p><GemExpression2029 phrase={expression} value={value} method={method}>{expression}</GemExpression2029> · {method} · <GemValue2029 value={value} phrase={expression} method={method}>{value}</GemValue2029></p>
    {!state || state.failed ? <button type="button" className="sod29-action" onClick={open}>{state?.failed ? "נסה שוב" : "פתח את המחשת החישוב"}</button> : null}
    {state?.failed ? <p role="status">פירוט החישוב לא נטען.</p> : null}
    {state && !state.failed ? <React.Suspense fallback={<WaitingLine>פותח את ההמחשה…</WaitingLine>}>
      <SpatialMethodStage2029 expression={expression} methodKey={method} expectedValue={value} trace={state.trace} loading={state.loading} depth="S2" />
    </React.Suspense> : null}
  </section>;
}

const WorldStudy = React.lazy(() => import("../research/WorldEvidence2029.jsx").then(m => ({ default: m.WorldStudy })));

export function HeichalSelectedFinding2029({ findingId, onOpen }) {
  const { context } = useResearch();
  const { isAdmin, loading } = useAuth();
  const location = useLocation();
  const selected = context?.selection;
  if (location.search === "?from=world" && selected?.locator === "world-heichal-" + findingId + "-study") {
    if (loading || !isAdmin || selected.findingId !== findingId || heichalFindingId(context) !== findingId) return null;
    return <React.Suspense fallback={<WaitingLine>קורא את הממצא…</WaitingLine>}>
      <WorldStudy findingId={findingId} selection={selected} />
    </React.Suspense>;
  }
  return <PublicSelectedFinding findingId={findingId} onOpen={onOpen} />;
}

function PublicSelectedFinding({ findingId, onOpen }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingById }) => fetchWorldPublicFindingById(findingId))
      .then(finding => { if (active) setResult({ findingId, finding }); })
      .catch(() => { if (active) setResult({ findingId, unavailable: true }); });
    return () => { active = false; };
  }, [findingId]);
  const finding = result?.findingId === findingId ? result.finding : null;
  const treeNodeId = finding?.treeMatches?.find(match => match.type === "number" && match.match === "governed_attachment" && uuid.test(match.key))?.key;
  return <section className="sod29-section" aria-label="הממצא שנבחר" data-heichal-finding={findingId}>
    <h3>הממצא שנבחר</h3>
    {result?.findingId !== findingId ? <WaitingLine>פותח את הממצא לפי המזהה שלו…</WaitingLine> : null}
    {result?.findingId === findingId && !finding ? <p role="status">{result.unavailable ? "הקריאה בקורא הציבורי נכשלה." : "הממצא לא הוחזר מהקורא הציבורי."}</p> : null}
    {finding ? <>
      <p><strong>{finding.statement}</strong></p>
      <p>{finding.statusLabel || "מצב פרסום לא צוין"} · {finding.attributionLabel || "ייחוס לא צוין"}</p>
      <p>אימות מנוע · {finding.engineVerified ? "מסומן ברשומה" : "אין סימון ברשומה"}</p>
      {finding.sourceLabel ? <p>מקור · {finding.sourceLabel}</p> : null}
      <div className="sod29-actions">
        <button type="button" className="sod29-action" onClick={() => onOpen(finding.canonicalFindingHref)}>הממצא בעולם</button>
        {Number.isSafeInteger(finding.value) && finding.value >= 0 && finding.href
          ? <button type="button" className="sod29-action" onClick={() => onOpen(finding.href)}>המספר בממצא · {finding.value}</button> : null}
        {finding.sourceHref?.startsWith("/") && !finding.sourceHref.startsWith("//")
          ? <button type="button" className="sod29-action" onClick={() => onOpen(finding.sourceHref)}>פתח את המקור</button>
          : /^https?:\/\//i.test(finding.sourceHref || "")
            ? <a className="sod29-action" href={finding.sourceHref} target="_blank" rel="noreferrer">פתח את המקור</a>
            : <span>כתובת מקור מדויקת חסרה בקורא.</span>}
      </div>
      {finding.sourceLocatorMissing ? <small>קישור לפוסט זמין. ליחידה שהוזכרה אין עוגן ציבורי מאומת בגרסה הנוכחית.</small> : null}
      {finding.sourceContributor?.href && finding.sourceContributor.label ? <p>הייחוס במקור · <Link to={finding.sourceContributor.href}>{finding.sourceContributor.label}</Link></p> : null}
      {finding.zviCluster ? <React.Suspense fallback={null}>
        <ZviFindingOccurrences2029 findingId={findingId} openDestination={onOpen} members={[{ id: findingId, sourceRef: finding.sourceRef,
          sourceHref: finding.sourceHref, findingHref: finding.canonicalFindingHref, createdAt: finding.createdAt }]} />
      </React.Suspense> : null}
      {!finding.zviCluster && finding.linkedTopicRatings?.length ? <details><summary>נושאים שנזכרו בראיות הממצא</summary><ul>
        {finding.linkedTopicRatings.filter(topic => topic.href).map(topic => <li key={topic.topicId}>
          <Link to={topic.href}>{topic.title}</Link> · {topic.connectionState === "documented_attachment" ? "חיבור מתועד" : "שיוך שממתין לאימות"}
        </li>)}
      </ul></details> : null}
      {treeNodeId ? <FindingTreeRelations nodeId={treeNodeId} retainZviRepeats={!!finding.sourceContributor} /> : null}
      {finding.recordedCalculation ? <FindingSpatialEvidence calculation={finding.recordedCalculation} /> : null}
    </> : null}
  </section>;
}
