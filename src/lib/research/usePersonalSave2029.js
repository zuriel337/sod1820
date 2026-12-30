import { useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import { useResearch } from "./ResearchProvider.jsx";
import { use2029Shell } from "../../components/experience2029/Sod2029Shell.jsx";
import { personalActionsLocked } from "../publicLaunch2029.js";
import { entityIdentity, principalStateKey } from "./researchSyncState.js";
import { entityForList, sameItem } from "./itemIdentity2029.js";
import { SYNC_FAILURE_STATUSES, decideSaveClick, isCloudConfirmed, saveLabelState } from "./personalSaveDecision.js";
import { ACCOUNT_OFFER_AFTER, softOfferAllowed } from "./softOffer2029.js";
import { conflictReapplySafe, guestKeepNotice, indicatorFailureNotice, itemReceipt, saveIndicatorPhase, sendWaiting } from "./personalSaveIndicator.js";

// The ONE save indicator of the site (state machine idle -> saving -> confirmed | failed with a retry), over the ONE research runtime.
// "נשמר" is only ever the server's receipt: a local commit, a queued batch or a request in flight is "saving". Nothing is ever deleted here:
// the only local clearing is the existing explicit reclaim (confirm:true) of abandoned passive journals, and the disputed copy of a conflict is preserved by the runtime.

// Read-only diagnosis of the browser store, appended to a failure so a report names the real cause.
const storageProbe = () => { try { let n = 0; const top = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || "", l = k.length + (localStorage.getItem(k) || "").length; n += l; top.push([k.split(":")[0].slice(0, 24), l]); } top.sort((a, b) => b[1] - a[1]); let w = "ok"; try { localStorage.setItem("__sod_probe", "x".repeat(2048)); localStorage.removeItem("__sod_probe"); } catch (e) { w = String(e?.name || "err"); } return " [אחסון: " + Math.round(n / 1024) + "KB, כתיבה: " + w + (w === "QuotaExceededError" ? " · האחסון מלא: היכנסו ל\"המחקר שלי\" ולחצו \"פנה מקום\"" : "") + ", גדולים: " + top.slice(0, 3).map(t => t[0] + "=" + Math.round(t[1] / 1024) + "KB").join(" ") + "]"; } catch (e) { return " [אחסון: " + String(e?.name || "חסום") + "]"; } };

// A guest's kept items live in the recovery record of the 'guest' principal (researchLocalOnly.js, loaded on demand). Without that record nothing is loaded.
const guestHasKept = () => { try { return localStorage.getItem(`${principalStateKey("guest")}:localonly`) != null; } catch { return false; } };

export function usePersonalSave2029(entity, { locked } = {}) {
  const auth = useAuth(), research = useResearch(), shell = use2029Shell();
  const [ui, setUi] = useState({ attempt: "idle", notice: "", reclaim: 0, fix: false });
  const latest = useRef(research); latest.current = research;
  const inFlight = useRef(false);
  const identity = entityIdentity(entity);
  // The runtime's words as they apply to THIS item: another item that waits or failed does not take a confirmed save back, and does not confirm this one.
  const receipt = itemReceipt(identity ? research : null, "library", row => sameItem(row, entity)), { held: saved, status: syncStatus, pending: syncPending } = receipt;
  const phase = saveIndicatorPhase({ saved, syncStatus, syncPending, syncAwaitingAction: research.syncAwaitingAction, attempt: ui.attempt });
  const patch = next => setUi(prev => ({ ...prev, ...next }));
  const guest = !auth.loading && !auth.user?.id;
  const [guestKept, setGuestKept] = useState(false);
  const [accountOffer, setAccountOffer] = useState(0);   // how many items this device keeps, when the offer of an account is due
  useEffect(() => {
    let alive = true;
    setGuestKept(false); setAccountOffer(0);
    if (guest && identity && guestHasKept()) Promise.resolve(research.localOnlyResearch?.("kept"))
      .then(rows => { if (alive) setGuestKept(Boolean(rows?.some(row => row.bucket === "library" && sameItem(row.entity, entity)))); }, () => {});
    return () => { alive = false; };
  }, [guest, identity, entity?.metadata?.findingId]);
  const pendingSafe = () => { try { return conflictReapplySafe(latest.current.exportPendingResearch?.()); } catch { return false; } };

  // The failure notice reads the state AFTER the failed attempt (a closure's render values are from before it) and names the REAL cause.
  const failNow = () => {
    const r = latest.current, offered = r.syncStatus === "conflict" && pendingSafe();
    const base = { syncStatus: r.syncStatus, storageIssue: r.storageIssue, syncPending: r.syncPending, conflictReapplyOffered: offered };
    const n = indicatorFailureNotice(base);
    inFlight.current = false;
    patch({ attempt: "failed", notice: n.text + (r.storageIssue ? storageProbe() : ""), reclaim: 0, fix: n.action === "resolve" });
    if (r.storageIssue !== "quota") return;
    // A full store: ask the EXISTING reclaim (read-only dry run) whether abandoned passive journals can be freed; offer exactly that one action here.
    Promise.resolve(r.localOnlyResearch?.("reclaim")).then(dry => { const count = dry?.count || 0; if (count) patch({ notice: indicatorFailureNotice({ ...base, reclaimablePassiveJournals: count }).text, reclaim: count }); }, () => {});
  };

  // Read after the runtime has published the failed attempt (a synchronous read would see the state from before it).
  const fail = () => { inFlight.current = false; setTimeout(failNow, 0); };

  // Only a CHANGE of the runtime's state settles an attempt (the promises settle the rest), so a failure status left over from before the click cannot end it early.
  useEffect(() => {
    if (ui.attempt !== "saving") return;
    if (saved && isCloudConfirmed({ syncStatus, syncPending })) { inFlight.current = false; setUi({ attempt: "idle", notice: "נשמר באזור האישי בחשבון ✓", reclaim: 0, fix: false }); }
    else if (SYNC_FAILURE_STATUSES.includes(syncStatus)) fail();
  }, [saved, syncStatus, syncPending]);
  useEffect(() => { inFlight.current = false; setUi({ attempt: "idle", notice: "", reclaim: 0, fix: false }); }, [auth.user?.id, entity?.id]);

  const retryThenWait = (started, text) => {
    patch({ attempt: "saving", notice: text, reclaim: 0, fix: false });
    Promise.resolve(started).then(ok => { if (!ok) fail(); }, () => fail());
  };
  const reclaimAndRetry = () => {
    patch({ reclaim: 0, notice: "מפנה יומני צפייה ישנים…" });
    Promise.resolve(research.localOnlyResearch?.("reclaim", { confirm: true })).then(r => {
      if (!r?.count || r.error) { patch({ notice: "הפינוי לא הושלם: " + (r?.count || 0) + " יומנים פונו. לא נמחק שום פריט ששמרת." }); return; }
      inFlight.current = true;
      retryThenWait(research.retryResearchSync?.(), "פונו " + r.count + " יומני צפייה ישנים. מנסה לשמור…");
    }, () => patch({ notice: "הפינוי לא הושלם. לא נמחק שום דבר." }));
  };
  // An explicit click: the runtime keeps the disputed batch in its own conflict copy first, then re-sends the same intentions on top of the server's revision.
  const resolveAndRetry = () => {
    if (!pendingSafe()) { fail(); return; }
    inFlight.current = true;
    retryThenWait(research.resolveResearchSyncConflict?.({ confirm: true, action: "reapply" }), "מצרף את הפריט לגרסה העדכנית בחשבון…");
  };
  // A guest: the click is kept on this device. Nothing opens after the first item; the second one brings the small offer of an account (ZURIEL 204f0209).
  // The sign-in itself opens only by the guest's own click: on that offer, on a kept item, or when this browser could not keep the item.
  const keepAsGuest = () => {
    if (inFlight.current || !identity) return;
    if (guestKept) { shell.openWorkspace?.(); return; }
    inFlight.current = true;
    Promise.resolve(research.localOnlyResearch?.("keep", { entity })).then(result => {
      inFlight.current = false;
      setGuestKept(result?.ok === true);
      patch({ attempt: "idle", notice: guestKeepNotice(result) });
      if (!result?.ok) shell.openWorkspace?.();
      else if (result.count >= ACCOUNT_OFFER_AFTER && softOfferAllowed("account")) import("./offerDecision2029.js").then(d => d.claimOffer("account", { immediate: true })).then(ok => { if (ok) setAccountOffer(result.count); }, () => {});
    }, () => { inFlight.current = false; patch({ attempt: "idle", notice: guestKeepNotice() }); shell.openWorkspace?.(); });
  };
  const keep = r => r.saveItem?.(entityForList(r.saved, entity));
  const save = () => {
    if (guest) { keepAsGuest(); return; }
    if (locked ?? personalActionsLocked(auth)) { shell.openWorkspace?.(); patch({ notice: "יש להתחבר לחשבון קיים, ואז ללחוץ שוב על שמירה." }); return; }
    if (inFlight.current || !entity?.id) return;
    const r = research;
    if (syncStatus === "conflict") {
      if (!saved && !keep(r)) { fail(); return; }
      resolveAndRetry(); return;
    }
    const action = decideSaveClick({ saved, syncStatus, syncPending });
    if (action === "confirm") { patch({ attempt: "idle", notice: "הפריט כבר שמור בחשבון ✓" }); return; }
    if (action === "wait") { patch({ notice: "הסנכרון לחשבון בעיצומו…" }); return; }
    if (action === "blocked") { patch({ attempt: "failed", notice: indicatorFailureNotice({ syncStatus: r.syncStatus, storageIssue: r.storageIssue, syncPending: r.syncPending }).text }); return; }
    inFlight.current = true;
    if (action === "retry" || action === "resave") {
      patch({ attempt: "saving", notice: "מנסה לסנכרן את הפריט השמור…", reclaim: 0, fix: false });
      const done = ok => {
        if (ok) { patch({ notice: "ממתין לאישור שמירה מהשרת…" }); return; }
        const x = latest.current;
        if (x.storageIssue) { fail(); return; }
        inFlight.current = false;
        patch({ attempt: "failed", notice: "הפריט נשמר במכשיר בלבד ולא סונכרן: אין חיבור לשרת או שהשרת לא אישר. אפשר לנסות שוב. (קוד: " + x.syncStatus + "/" + x.syncPending + ")" });
      };
      try { Promise.resolve(action === "retry" ? r.retryResearchSync?.() : keep(r)).then(ok => done(Boolean(ok)), () => done(false)); } catch { done(false); }
      return;
    }
    patch({ attempt: "saving", notice: "ממתין לאישור שמירה מהשרת…", reclaim: 0, fix: false });
    const ok = keep(r);
    if (!ok) fail();
    else if (r.syncStatus === "error") sendWaiting(r);   // the queue stopped at an earlier failure; this press sends it, a second one is not needed
  };
  return { saved, phase, guest, guestKept: guest && guestKept, accountOffer: guest ? accountOffer : 0, closeOffer: () => setAccountOffer(0), labelState: saveLabelState({ saved, syncStatus, syncPending }), notice: ui.notice, reclaim: ui.reclaim, fix: ui.fix,
    busy: phase === "saving", save, reclaimAndRetry, resolveAndRetry };
}
