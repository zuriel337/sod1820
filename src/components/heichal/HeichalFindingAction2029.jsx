import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { HEICHAL_REVIEW_HREF } from "../../lib/research/savedCipherContinuation.js";

export default function HeichalFindingAction2029({ findingId, title, sourceRef, findingHref, returnHref, returnLens = "world" }) {
  const { isAdmin, loading } = useAuth();
  const research = useResearch();
  const navigate = useNavigate();
  if (loading || !isAdmin || !findingId || !findingHref || !returnHref) return null;

  function continueResearch() {
    const subject = { type: "research_object", id: findingId, label: title, href: findingHref };
    const selection = { findingId, sourceRef, locator: returnHref };
    const previous = research.context;
    const returnTo = { href: returnHref, label: "חזרה למקום הקריאה", subject: previous?.subject,
      selection: previous?.selection || selection, lens: previous?.lens || returnLens,
      dimensions: previous?.dimensions, journey: previous?.journey };
    if (research.setResearchContext({ subject, selection, returnTo, lens: "heichal", journey: previous?.journey })) {
      navigate(HEICHAL_REVIEW_HREF);
    }
  }

  return <button type="button" className="sod29-action" onClick={continueResearch}>המשך בהיכל</button>;
}
