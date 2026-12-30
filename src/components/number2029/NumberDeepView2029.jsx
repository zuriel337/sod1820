import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { canonicalGraphRelationTitle } from "../../lib/presentation/canonicalPresentation.js";
import "./numberDeepView2029.css";
import WaitingLine from "../WaitingLine.jsx";

const PublicNumberEvidence = React.lazy(() => import("../research/NumberWorldMaterial2029.jsx")
  .then((module) => ({ default: module.NumberWorldEvidence2029 })));
const reviewOpen = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";

function truthLabel(cluster) {
  const text = ((cluster?.truthClass || "") + " " + (cluster?.why || "")).toLowerCase();
  if (text.includes("textual")) return "מנוע + מקור";
  if (text.includes("orthographic")) return "טרנספורמציה";
  if (text.includes("deterministic") || text.includes("arithmetic") || text.includes("system method")) return "מבנה מתמטי";
  return cluster?.kind === "primary" ? "ממצא מוביל" : "מחקר משני";
}

function ClusterCard({ cluster, onOpenHeichal, root }) {
  return (
    <article className="sod29-deep-cluster" data-cluster-key={cluster.key || ""}>
      <div className="sod29-deep-cluster-head">
        <span>{truthLabel(cluster)}</span>
        <strong>{cluster.title}</strong>
      </div>
      {cluster.facts?.length ? (
        <ul>
          {cluster.facts.slice(0, 5).map((fact) => <li key={fact}>{fact}</li>)}
        </ul>
      ) : null}
      {cluster.boundary ? <p>{cluster.boundary}</p> : cluster.why ? <p>{cluster.why}</p> : null}
      {onOpenHeichal ? <button
        type="button"
        onClick={() => onOpenHeichal({
          kind: "deep_view_cluster",
          root,
          clusterKey: cluster.key || null,
          title: cluster.title,
          facts: cluster.facts || [],
        })}
      >
        ◇ בדוק בהיכל
      </button> : null}
    </article>
  );
}

function EvidenceStrip({ evidence }) {
  if (!evidence?.available) return (
    <div className="sod29-deep-access-note">
      נתוני האמינות אינם זמינים בהרשאה הנוכחית. הדף לא ממציא ספירה חלופית.
    </div>
  );

  return (
    <div className="sod29-deep-evidence" aria-label="סיכום אמינות מחקרית">
      <article><span>נמצאו</span><strong>{evidence.raw ?? "—"}</strong><small>ביטויים גולמיים</small></article>
      <article className="is-independent"><span>עצמאיים</span><strong>{evidence.independent ?? "—"}</strong><small>יחידות ראיה אחרי נרמול</small></article>
      <article><span>תלויים</span><strong>{evidence.dependent ?? "—"}</strong><small>נשארים גלויים, בלי משקל חדש</small></article>
      <article><span>שיטות P1</span><strong>{evidence.independentP1Methods ?? "—"}</strong><small>משפחות שיטה עצמאיות</small></article>
    </div>
  );
}

export default function NumberDeepView2029({ model, value, enabled, relations = [], nodeId, isAdmin, onOpenHeichal, onRazielAction } = {}) {
  const [showSecondary, setShowSecondary] = useState(reviewOpen);
  const [showDeep, setShowDeep] = useState(reviewOpen);
  const [graphLimit, setGraphLimit] = useState(6);
  const relationRows = useMemo(() => Object.entries(model?.frozenRelationCounts || {}), [model?.frozenRelationCounts]);

  return (
    <section className="sod29-section sod29-number-deep-view" data-number-deep-view="v1" data-contract-available={model?.contractAvailable ? "true" : "false"}>
      <header className="sod29-number-deep-head">
        <div>
          <h2>מפת המחקר של {value}</h2>
          <p className="sod29-muted">זו הקרנת מחקר — לא ציון אמת.</p>
        </div>
        {model && onOpenHeichal ? <button
          type="button"
          className="sod29-action primary"
          onClick={() => onOpenHeichal({
            kind: "number_deep_view",
            root: model.root,
            sourceResearchObjectId: model.sourceResearchObjectId,
            primaryClusters: model.primary.map((cluster) => cluster.key).filter(Boolean),
          })}
        >◇ פתח בהיכל</button> : null}
      </header>

      {enabled ? <React.Suspense fallback={<WaitingLine>פותח את הממצאים הציבוריים…</WaitingLine>}>
        <PublicNumberEvidence value={value} />
      </React.Suspense> : <p role="status">הממצאים והמקורות נטענים כשמגיעים למפה.</p>}

      {enabled && relations.length ? <details open={reviewOpen || undefined}>
        <summary>קשרים מתועדים בעץ ({relations.length} נקראו בדף)</summary>
        <ul>{relations.slice(0, graphLimit).map((relation, index) => {
          const endpoint = relation.from?.nodeId === nodeId ? relation.to : relation.from;
          const title = canonicalGraphRelationTitle(relation, { anchorId: nodeId });
          return <li key={relation.id || index}>{endpoint?.href?.startsWith("/")
            ? <Link to={endpoint.href}>{title}</Link> : title}</li>;
        })}</ul>
        {relations.length > graphLimit ? <button type="button" className="sod29-action" onClick={() => setGraphLimit((count) => count + 6)}>עוד קשרים</button> : null}
      </details> : null}

      {model?.evidence?.available ? <EvidenceStrip evidence={model.evidence} /> : null}

      {model?.contractAvailable ? (
        <>
          <div className="sod29-number-deep-tier-head">
            <div><strong>המבנים המובילים במחקר</strong></div>
            <small>{model.primary.length} מבנים רלוונטיים למספר הזה</small>
          </div>

          {model.primary.length ? (
            <div className="sod29-number-deep-cluster-grid">
              {model.primary.map((cluster) => <ClusterCard key={cluster.key || cluster.title} cluster={cluster} root={model.root} onOpenHeichal={onOpenHeichal} />)}
            </div>
          ) : (
            <div className="sod29-deep-access-note">החוזה זמין, אבל אין כרגע מבנה PRIMARY שמזכיר ישירות את {model.root}. החומר נשאר זמין בעומק.</div>
          )}

          {model.secondary.length ? (
            <div className="sod29-number-deep-disclosure">
              <button type="button" aria-expanded={showSecondary} onClick={() => setShowSecondary((value) => !value)}>
                <span>קשרים משניים עם בקרות</span>
                <strong>{showSecondary ? "סגור" : "פתח " + model.secondary.length + " מבנים"}</strong>
              </button>
              {showSecondary ? (
                <div className="sod29-number-deep-cluster-grid is-secondary">
                  {model.secondary.map((cluster) => <ClusterCard key={cluster.key || cluster.title} cluster={cluster} root={model.root} onOpenHeichal={onOpenHeichal} />)}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="sod29-number-deep-disclosure">
            <button type="button" aria-expanded={showDeep} onClick={() => setShowDeep((value) => !value)}>
              <span>איך נספרו הראיות?</span>
              <strong>{showDeep ? "סגור עומק" : "פתח בקרות ותלויות"}</strong>
            </button>

            {showDeep ? (
              <div className="sod29-number-deep-raw">
                {model.dependentFamilies.length ? (
                  <section>
                    <h3>משפחות תלויות במספר הזה</h3>
                    <div className="sod29-number-deep-family-list">
                      {model.dependentFamilies.map((family, index) => (
                        <article key={family.familyKey || index}>
                          <strong>{family.phrases.join(" ↔ ")}</strong>
                          <small>
                            {family.collapsedDelta ? family.collapsedDelta + " התאמות אינן מוסיפות משקל חדש" : "תלות מבנית"}
                            {family.method ? " · " + family.method : ""}
                          </small>
                        </article>
                      ))}
                    </div>
                  </section>
                ) : null}

                {relationRows.length ? (
                  <section>
                    <h3>יחסים מכוילים</h3>
                    <div className="sod29-number-deep-relation-list">
                      {relationRows.slice(0, 6).map(([label, info]) => (
                        <div key={label}>
                          <strong>{label}</strong>
                          <span>{info?.effective_method_families ?? "—"} משפחות עצמאיות</span>
                          <small>{info?.role || "ממצא מחקר"}</small>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {model.controls.length ? (
                  <section><h3>בקרות</h3><ul>{model.controls.slice(0, 7).map((control) => <li key={control}>{control}</li>)}</ul></section>
                ) : null}

                <div className="sod29-number-deep-actions">
                  {onOpenHeichal ? <button type="button" onClick={() => onOpenHeichal({ kind: "inspect_dependency", root: model.root, sourceResearchObjectId: model.sourceResearchObjectId })}>למה זה נספר פעם אחת?</button> : null}
                  <button type="button" onClick={() => onRazielAction?.("explain_deep_view", { kind: "number_deep_view", root: model.root, evidence: model.evidence, dependentFamilies: model.dependentFamilies })}>✦ הסבר עם רזיאל</button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
      {enabled && isAdmin && (!model?.contractAvailable || !model?.evidence?.available) ? <details open={reviewOpen || undefined}>
        <summary>פערי כיסוי לביקורת מנהל</summary>
        {!model?.contractAvailable ? <p>חסר מידע בקורא הציבורי · לא התקבל מבנה עומק מתועד למספר הזה.</p> : null}
        {!model?.evidence?.available ? <p>הרשאה מכוונת · מדד התלות בין השיטות אינו זמין לקריאה מהדפדפן.</p> : null}
      </details> : null}
    </section>
  );
}
