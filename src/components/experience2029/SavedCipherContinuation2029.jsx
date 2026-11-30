import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { HEICHAL_REVIEW_HREF, isSavedCipherAnchorContext, savedCipherAnchorContext, savedCipherAnchors } from "../../lib/research/savedCipherContinuation.js";

export function CipherAnchors2029({ row }) {
  const research = useResearch();
  const navigate = useNavigate();
  const anchors = savedCipherAnchors(row);
  if (!anchors.length) return null;
  return <details>
    <summary>מספרי עוגן שמורים</summary>
    <div className="sod29-actions">{anchors.map(number => <button
      key={number} type="button" className="sod29-action" onClick={() => {
        const context = savedCipherAnchorContext(row, number);
        if (context && research.setResearchContext?.(context)) navigate("/world?focus=context");
      }}>פתח את עוגן {number} בעולם</button>)}</div>
  </details>;
}

export function CipherWorldContinuation2029() {
  const { isAdmin, loading } = useAuth();
  const { context } = useResearch();
  if (loading || !isAdmin || !isSavedCipherAnchorContext(context)) return null;
  return <section className="sod29-section" aria-label="המשך מעוגן הצופן">
    <p>עוגן {context.subject.label} · {context.returnTo.subject.label}</p>
    <div className="sod29-actions">
      <Link className="sod29-action" to={context.subject.href}>לדף המספר</Link>
      <Link className="sod29-action primary" to={HEICHAL_REVIEW_HREF}>המשך מהעוגן להיכל</Link>
      <Link className="sod29-action" to={context.returnTo.href}>למטריצת המקור</Link>
    </div>
  </section>;
}
