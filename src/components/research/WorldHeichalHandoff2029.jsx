import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useFeatureState } from "../../lib/featureState.js";

export default function WorldHeichalHandoff2029({ id, type, label, sourceRef, studyFocus = null, returnAnchor = null, labelAction = "המשך עם החומר להיכל", className = "sod29-action" }) {
  const { isAdmin, loading } = useAuth();
  const heichal = useFeatureState("lock_heichal", { requireFlag: true, active: isAdmin === true && Boolean(id) });
  const research = useResearch();
  const location = useLocation();
  const navigate = useNavigate();
  const [failed, setFailed] = React.useState(false);
  if (loading || !isAdmin || !id || heichal.loading || !heichal.allowed) return null;
  const anchor = `world-heichal-${encodeURIComponent(id)}${studyFocus ? "-study" : ""}`;
  const open = event => {
    const params = new URLSearchParams(location.search);
    if (studyFocus) params.set("studyTop", String(Math.round(event.currentTarget.getBoundingClientRect().top)));
    const search = studyFocus ? "?" + params.toString() : location.search;
    const href = `${location.pathname}${search}#${returnAnchor || anchor}`;
    const saved = research.updateResearchContext?.((current) => ({
      subject: { id, type, label, href },
      selection: {
        findingId: type === "research_object" ? id : null,
        sourceRef,
        locator: anchor,
        ...(studyFocus && {
          expression: studyFocus.expression || null,
          method: studyFocus.method || null,
          resultValue: studyFocus.value ?? null,
          focusKind: studyFocus.expression ? "expression" : "finding",
        }),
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
    else setFailed(true);
  };

  return <><button className={className} id={anchor} type="button" onClick={open}>{labelAction}</button>
    {failed && <small role="alert">ההקשר לא נשמר. המחקר נשאר פתוח בעולם.</small>}</>;
}
