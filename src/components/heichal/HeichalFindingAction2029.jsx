import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
// ZURIEL 1.12.2026 (337): Heichal permissions stay as they are in Production until a separate approval. The admin Heichal
// workspace opens only in the protected World/Heichal review build, the one build that defines VITE_WORLD_DRAFTS_REVIEW "true".
const HEICHAL_ADMIN_WORKSPACE_2029 = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";

export default function HeichalFindingAction2029({ findingId, title, sourceRef, findingHref, returnHref, returnLens = "world" }) {
  const { isAdmin, loading } = useAuth();
  const research = useResearch();
  const navigate = useNavigate();
  if (!HEICHAL_ADMIN_WORKSPACE_2029 || loading || !isAdmin || !findingId || !findingHref || !returnHref) return null;

  function continueResearch() {
    const subject = { type: "research_object", id: findingId, label: title, href: findingHref };
    const selection = { findingId, sourceRef, locator: returnHref };
    const previous = research.context;
    const returnTo = { href: returnHref, label: "חזרה למקום הקריאה", subject: previous?.subject,
      selection: previous?.selection || selection, lens: previous?.lens || returnLens,
      dimensions: previous?.dimensions, journey: previous?.journey };
    if (research.setResearchContext({ subject, selection, returnTo, lens: "heichal", journey: previous?.journey })) {
      navigate("/heichal?from=world");
    }
  }

  return <button type="button" className="sod29-action" onClick={continueResearch}>המשך בהיכל</button>;
}
