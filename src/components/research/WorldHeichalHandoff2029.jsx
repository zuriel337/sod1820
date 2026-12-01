import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
// ZURIEL 1.12.2026 (337): Heichal permissions stay as they are in Production until a separate approval. The admin Heichal
// workspace opens only in the protected World/Heichal review build, the one build that defines VITE_WORLD_DRAFTS_REVIEW "true".
const HEICHAL_ADMIN_WORKSPACE_2029 = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";

export default function WorldHeichalHandoff2029({ id, type, label, sourceRef, returnAnchor = null, labelAction = "המשך עם החומר להיכל", className = "sod29-action" }) {
  const { isAdmin, loading } = useAuth();
  const research = useResearch();
  const location = useLocation();
  const navigate = useNavigate();
  if (!HEICHAL_ADMIN_WORKSPACE_2029 || loading || !isAdmin || !id) return null;
  const anchor = `world-heichal-${encodeURIComponent(id)}`;
  const href = `${location.pathname}${location.search}#${returnAnchor || anchor}`;

  const open = () => {
    const saved = research.updateResearchContext?.((current) => ({
      subject: { id, type, label, href },
      selection: {
        findingId: type === "research_object" ? id : null,
        sourceRef,
        locator: anchor,
      },
      lens: "heichal",
      returnTo: {
        href,
        label: "חזרה למקום הקריאה בעולם",
        subject: current?.subject || null,
        selection: current?.selection || null,
        dimensions: current?.dimensions || {},
        journey: current?.journey || null,
        lens: "world",
      },
    }));
    if (saved) navigate("/heichal?from=world");
  };

  return <button className={className} id={anchor} type="button" onClick={open}>{labelAction}</button>;
}
