import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";

export default function WorldHeichalHandoff2029({ id, type, label, sourceRef, returnAnchor = null, labelAction = "המשך עם החומר להיכל", className = "sod29-action" }) {
  const { isAdmin, loading } = useAuth();
  const research = useResearch();
  const location = useLocation();
  const navigate = useNavigate();
  if (import.meta.env.VITE_WORLD_HEICHAL_REVIEW !== "true" || loading || !isAdmin || !id) return null;
  const anchor = `world-heichal-${encodeURIComponent(id)}`;
  const href = `${location.pathname}${location.search}#${returnAnchor || anchor}`;

  const open = () => {
    research.updateResearchContext?.((current) => ({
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
    navigate("/heichal?from=world");
  };

  return <button className={className} id={anchor} type="button" onClick={open}>{labelAction}</button>;
}
