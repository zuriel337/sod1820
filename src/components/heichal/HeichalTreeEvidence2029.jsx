import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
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
          </div>
          {href ? <Link className="sod29-action" to={href}>פתח {target.label}</Link> : null}
        </li>;
      })}
    </ul>
    {limit < relations.length ? <button type="button" className="sod29-action" onClick={() => setLimit(current => current + 12)}>עוד קשרים</button> : null}
  </details>;
}

export function HeichalSelectedFinding2029({ findingId, onOpen }) {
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
  return <section className="sod29-section" aria-label="הממצא שנבחר" data-heichal-finding={findingId}>
    <h3>הממצא שנבחר</h3>
    {result?.findingId !== findingId ? <p role="status">פותח את הממצא לפי המזהה שלו…</p> : null}
    {result?.findingId === findingId && !finding ? <p role="status">{result.unavailable ? "הקריאה בקורא הציבורי נכשלה." : "הממצא לא הוחזר מהקורא הציבורי."}</p> : null}
    {finding ? <>
      <p><strong>{finding.statement}</strong></p>
      <p>{finding.statusLabel || "מצב פרסום לא צוין"} · {finding.attributionLabel || "ייחוס לא צוין"}</p>
      <p>אימות מנוע · {finding.engineVerified ? "מסומן ברשומה" : "אין סימון ברשומה"}</p>
      {finding.sourceLabel ? <p>מקור · {finding.sourceLabel}</p> : null}
      <div className="sod29-actions">
        <button type="button" className="sod29-action" onClick={() => onOpen(finding.canonicalFindingHref)}>הממצא בעולם</button>
        {finding.sourceHref?.startsWith("/") && !finding.sourceHref.startsWith("//")
          ? <button type="button" className="sod29-action" onClick={() => onOpen(finding.sourceHref)}>פתח את המקור</button>
          : /^https?:\/\//i.test(finding.sourceHref || "")
            ? <a className="sod29-action" href={finding.sourceHref} target="_blank" rel="noreferrer">פתח את המקור</a>
            : <span>כתובת מקור מדויקת חסרה בקורא.</span>}
      </div>
    </> : null}
  </section>;
}
