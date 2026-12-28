import React, { useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { personalActionsLocked } from "../../lib/publicLaunch2029.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import ResearchActions2029 from "../experience2029/ResearchActions2029.jsx";
import { makeEntity } from "../../lib/research/entity.js";
import { worldStation } from "../../lib/research/worldReaderActions2029.js";

// Only mount inside a reader that has already admitted this public target.
// ResearchProvider is the sole owner of the cart and of journey progression.
export default function WorldResearchActions2029({ target, stationOnly = false, className = "r29-btn is-quiet" }) {
  const auth = useAuth();
  const research = useResearch();
  const [note, setNote] = useState(null);
  if (auth.loading || !auth.user?.id || personalActionsLocked(auth) || !research.researchActionsAvailable) return null;
  const station = worldStation(target);
  if (!station) return null;
  const key = JSON.stringify(station.context.selection);
  const feedback = text => setNote({ key, text });
  const entity = !stationOnly && makeEntity({ type: target.type, title: target.label, ref: target.id,
    link: station.href, metadata: { sourceRef: target.sourceRef, method: target.method, value: target.resultValue } });
  function addStation() {
    const result = research.continueResearchPath(station);
    if (result?.ok) feedback(result.changed ? "נוספה תחנה למסע הנוכחי" : "זו כבר התחנה הנוכחית");
    else feedback(result?.error === "save_required" ? "יש לשמור את המסע לפני הוספת תחנה" : "התחנה לא נוספה");
  }
  return <>
    {entity ? <ResearchActions2029 key={entity.id} personalOnly finding={entity} /> : null}
    {research.continueResearchPath ? <button type="button" data-action-id="world.addstation" className={className} onClick={addStation}>הוספת תחנה למסע</button> : null}
    {note?.key === key ? <small role="status">{note.text}</small> : null}
  </>;
}
