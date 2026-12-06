import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { use2029Shell } from "./Sod2029Shell.jsx";
import { HEICHAL_REVIEW_HREF, isSavedCipherAnchorContext, savedCipherAnchorContext, savedCipherAnchors } from "../../lib/research/savedCipherContinuation.js";

export function CipherAnchors2029({ row, unifiedReview = false, captureReturn }) {
  const research = useResearch();
  const navigate = useNavigate();
  const anchors = savedCipherAnchors(row);
  if (!anchors.length) return null;
  const actions = (
    <div className="sod29-actions">{anchors.map(number => <button
      key={number} type="button" className="sod29-action" onClick={() => {
        const context = savedCipherAnchorContext(row, number, { unifiedReview, returnDimensions: captureReturn?.() });
        if (context && research.setResearchContext?.(context)) navigate("/world?focus=context");
      }}>פתח את עוגן {number} בעולם</button>)}</div>
  );
  if (unifiedReview) return <section aria-label="מספרי העוגן של הצופן">
    <p>בחרו עוגן שמור כדי להמשיך מהצופן לעולם.</p>
    {actions}
  </section>;
  return <details>
    <summary>מספרי עוגן שמורים</summary>
    {actions}
  </details>;
}

export function CipherWorldContinuation2029() {
  const { isAdmin, loading } = useAuth();
  const { context } = useResearch();
  const shell = use2029Shell();
  if (loading || !isSavedCipherAnchorContext(context)) return null;
  return <section className="sod29-section" aria-label="המשך מעוגן הצופן">
    <p>עוגן {context.subject.label} · {context.returnTo.subject.label}</p>
    <div className="sod29-actions">
      <Link className="sod29-action" to={context.subject.href}>לדף המספר</Link>
      {isAdmin && import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true" ? <Link className="sod29-action primary" to={HEICHAL_REVIEW_HREF}>המשך מהעוגן להיכל</Link> : null}
      <button className="sod29-action" type="button" onClick={shell.returnExact}>למטריצת המקור</button>
    </div>
  </section>;
}
