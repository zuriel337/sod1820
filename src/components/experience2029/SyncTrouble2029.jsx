import React, { useState } from "react";
import { FrameState } from "./SystemFrame2029.jsx";
import { conflictReapplySafe, indicatorFailureNotice } from "../../lib/research/personalSaveIndicator.js";

// The treasury when the account did not confirm it. A conflict is resolved here by one explicit press, the same way the save button does it: the waiting items are added
// on top of the account's newer version, and the disputed copy is kept. A plain failure is tried again. Nothing is shown as an empty list, and nothing is deleted.
export default function SyncTrouble2029({ research }) {
  const [busy, setBusy] = useState(false), [refused, setRefused] = useState(false);
  const conflict = research.syncStatus === "conflict";
  const safe = (() => { try { return conflictReapplySafe(research.exportPendingResearch?.()); } catch { return false; } })();
  const notice = conflict ? indicatorFailureNotice({ syncStatus: "conflict", conflictReapplyOffered: safe }).text
    : "זה לא אומר שאין שמורים. לא התקבל אישור מהשרת ולא הוחלף מידע בחשבון; המידע המקומי נשמר.";
  const run = act => { setBusy(true); setRefused(false); Promise.resolve(act()).then(ok => { setBusy(false); setRefused(!ok); }, () => { setBusy(false); setRefused(true); }); };
  const action = conflict
    ? safe ? <button type="button" className="sod29-action" data-save-action="resolve" disabled={busy} onClick={() => run(() => research.resolveResearchSyncConflict?.({ confirm: true, action: "reapply" }))}>סנכרון מחדש ושמירה</button> : null
    : <button type="button" className="sod29-action" disabled={busy} onClick={() => run(() => research.retryResearchSync?.())}>ניסיון סנכרון נוסף</button>;
  return <FrameState kind="error" title={conflict ? "המכשיר והחשבון אינם באותה גרסה" : "לא ניתן לקרוא את השמורים מהחשבון כרגע"} action={action}>
    {notice}{busy ? <span role="status"> מסנכרן…</span> : refused ? <span role="status"> הסנכרון לא הושלם. אפשר לנסות שוב.</span> : null}
  </FrameState>;
}
