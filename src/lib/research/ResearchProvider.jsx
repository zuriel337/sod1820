import React, { createContext, useContext, useState, useLayoutEffect, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { PUBLIC_READING_RELEASE, publicReadingActionsLocked } from "../publicReadingRelease2029.js";
import { personalActionsLocked } from "../publicLaunch2029.js";
const getCloudResearch = (...args) => import("../auth.js").then(m => m.getCloudResearch(...args));
const applyCloudResearchOps = (...args) => import("../auth.js").then(m => m.applyCloudResearchOps(...args));
import { signalAiBehavior, supabase } from "../supabase.js";
import { useElsResearchOperation } from "./useElsResearchOperation.js";
import { emit, EVENTS } from "./eventBus.js";
import { normalizeResearchContext, mergeResearchContext, isResearchWorkspace2029, isPersonalResearchCloudRoute2029 } from "./researchContext.js";
import { retainTopicSourceReturn, restoreJourneySourceViewport } from "./journeySourceReturn.js";
import {
  contextFromResearchPathSnapshot,
  contextFromResearchPathStep,
  continueResearchPathContext,
  forkResearchPathSnapshot,
  getLatestResearchPath,
  isResearchPathId,
  researchPathOperationKey,
  researchPathStepKey,
  resumeHrefFromResearchPath,
  saveResearchPathSnapshot,
} from "./researchPathRuntime.js";
import { emitJourney2029 } from "./journey2029Telemetry.js";
import { entityRef, makeResearchOp, principalToken } from "./researchSyncState.js";
import { createResearchSyncRuntime } from "./researchSyncRuntime.js";
import { parseNumberExpressionFocus, isNumberPagePath, numberPageUsesPublicBase } from "./numberPageAddress.js";


const MODE_ROLLOUT_KEY = "sod_mode_rollout_v1";
const LEGACY_UNSCOPED_KEY = "sod_research_v1";
const Ctx = createContext(null);
export const useResearch = () => useContext(Ctx) || {};
function browserStorage(name) { try { return globalThis[name]; } catch { return null; } }
const publishContext = (context) => emit(EVENTS.RESEARCH_CONTEXT_CHANGE, context);
const invokeElsResearch = (body, signal) => supabase.functions.invoke("els-search-bridge", { body, signal });

function numberRouteSelection(pathname, search = "") {
  const match = String(pathname || "").match(/^\/(2029\/)?number\/([^/?#]+)/);
  if (!match) return null;
  // The public release serves the native Number page at /number; the compatibility /2029/number is the same page.
  const native2029 = Boolean(match[1]) || numberPageUsesPublicBase();
  let key = match[2];
  try { key = decodeURIComponent(key); } catch { /* keep raw key */ }
  key = String(key || "").trim();
  if (!key) return null;
  const numeric = /^\d+$/.test(key) && Number.isSafeInteger(Number(key));
  const id = numeric ? String(Number(key)) : key;
  const focus = native2029 && numeric
    ? parseNumberExpressionFocus(search)
    : { expression: null, method: null, crossingPartner: null, explicit: false };
  return {
    subject: {
      id,
      type: numeric ? "number" : "phrase",
      label: id,
      href: `${match[1] ? "/2029" : ""}/number/${encodeURIComponent(id)}${native2029 ? search || "" : ""}`,
    },
    selection: {
      entityId: id,
      entityType: numeric ? "number" : "phrase",
      expression: focus.expression,
      method: focus.method,
      resultValue: numeric ? Number(id) : null,
      focusKind: focus.crossingPartner ? "crossing" : focus.expression ? "expression" : null,
      crossingPartner: focus.crossingPartner,
    },
    focusExplicit: focus.explicit,
  };
}

export default function ResearchProvider({ children }) {
  const auth = useAuth();
  const { user, loading, isAdmin } = auth;
  // A new account gets a new component BEFORE children render. No A-state/B-identity frame.
  // Same-account token refresh is not a new principal and keeps the research session intact.
  const principal = loading ? "auth:pending" : principalToken(user?.id);
  return (
    <PrincipalResearchProvider key={principal} userId={loading ? null : user?.id || null} disabled={!!loading} personalLocked={personalActionsLocked(auth)} isAdmin={!loading && isAdmin === true}>
      {children}
    </PrincipalResearchProvider>
  );
}

function PrincipalResearchProvider({ children, userId, disabled, personalLocked, isAdmin }) {
  const { pathname, search, hash } = useLocation();
  const workspaceActive = isResearchWorkspace2029(pathname, {
    // Research operations still require verified admin admission below. The
    // workspace page itself mounts only behind the canonical route flag.
    heichalResearch: !PUBLIC_READING_RELEASE || (isAdmin && Boolean(userId)),
  });
  const workspace = useRef(workspaceActive);
  workspace.current = workspaceActive;
  const [personalDemand, setPersonalDemand] = useState(false);
  const personalAllowed = useRef(false);
  personalAllowed.current = !disabled && !personalLocked;
  // Reading the authenticated "my research" page must activate the existing
  // private saved-library reader, even though the page is NOT a research-engine
  // workspace. Engine access remains governed by workspaceActive/featureAccess.
  const personalLibraryPage = isPersonalResearchCloudRoute2029(pathname);
  const actionsLocked = disabled || personalLocked || (!workspaceActive && !personalDemand && !personalLibraryPage);
  const featureAccess = useRef(false);
  featureAccess.current = workspaceActive && !disabled && !publicReadingActionsLocked(isAdmin && Boolean(userId));
  const access = useRef({ allowed: !actionsLocked, epoch: 0 });
  // Same-principal revalidation must revoke stale callbacks immediately without
  // remounting the workspace or throwing away exact-return context.
  if (access.current.allowed !== !actionsLocked) {
    access.current = { allowed: !actionsLocked, epoch: access.current.epoch + 1 };
  }
  const guardedElsInvoke = useMemo(() => async (body, signal) => {
    if (!access.current.allowed || !featureAccess.current) return { data: null, error: new Error("feature_locked") };
    return invokeElsResearch(body, signal);
  }, []);
  const elsResearchOperation = useElsResearchOperation({ disabled: actionsLocked || !featureAccess.current, invoke: guardedElsInvoke });
  const [runtime] = useState(() => createResearchSyncRuntime({
    userId, disabled, cloudEnabled: !actionsLocked, resumePendingOnStart: !PUBLIC_READING_RELEASE,
    storage: browserStorage("localStorage"), session: browserStorage("sessionStorage"),
    readCloud: async (uid) => {
      const epoch = access.current.epoch;
      if (!access.current.allowed) throw new Error("feature_locked");
      const result = await getCloudResearch(uid);
      if (!access.current.allowed || access.current.epoch !== epoch) throw new Error("session_unavailable");
      return result;
    },
    writeCloud: async (...args) => {
      const epoch = access.current.epoch;
      if (!access.current.allowed) throw new Error("feature_locked");
      const result = await applyCloudResearchOps(...args);
      if (!access.current.allowed || access.current.epoch !== epoch) throw new Error("session_unavailable");
      return result;
    }, onContext: publishContext,
  }));
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot, runtime.getSnapshot);
  useEffect(() => {
    if (state.context?.journey?.kind !== "research_path" || !/^\/topic\//.test(pathname)
      || state.context?.selection?.locator !== hash) return;
    return restoreJourneySourceViewport(hash);
  }, [pathname, hash, state.context?.journey?.kind, state.context?.selection?.locator]);
  const pathSession = useRef({ active: false, busy: false, retry: null, version: 0 });
  useLayoutEffect(() => {
    pathSession.current.active = !disabled;
    runtime.start();
    return () => { pathSession.current.active = false; runtime.stop(); };
  }, [runtime, disabled]);
  useLayoutEffect(() => { runtime.setCloudAccess(!actionsLocked); }, [runtime, actionsLocked]);
  // A page that goes away releases its journal lease, so a reload of this tab continues the same journal in place instead of copying it.
  // Only a tab that may hold pending work registers it (a locked or disabled reading session registers nothing).
  useEffect(() => {
    if (disabled || actionsLocked) return undefined;
    const release = () => runtime.release?.();
    window.addEventListener("pagehide", release);
    return () => window.removeEventListener("pagehide", release);
  }, [runtime, disabled, actionsLocked]);
  useEffect(() => {
    if (PUBLIC_READING_RELEASE || actionsLocked) return undefined;
    const reconnect = () => { void runtime.retry(); };
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [runtime, actionsLocked]);

  // One-time discovery-mode rollout nudge for a returning local (pre-sync) user. Applied at most
  // once per browser, and never for a fresh/guest install that never had local research state.
  useEffect(() => {
    if (disabled || !workspaceActive) return;
    try {
      const storage = browserStorage("localStorage");
      if (!storage || storage.getItem(MODE_ROLLOUT_KEY) === "1") return;
      const returning = storage.getItem(LEGACY_UNSCOPED_KEY) != null;
      storage.setItem(MODE_ROLLOUT_KEY, "1");
      if (returning) runtime.setMode("discovery");
    } catch { /* noop */ }
  }, [disabled, runtime, workspaceActive]);

  const [pathResume, setPathResume] = useState({ loading: false, latest: null, error: null });

  const actions = useMemo(() => {
    const now = () => runtime.getSnapshot();
    const op = makeResearchOp;
    const history = (entity) => op("history_add", { entity: { ...entity, t: Date.now() } });
    const commitAction = (ops) => access.current.allowed && runtime.commit(ops);
    const admitPersonalAction = () => {
      if (!personalAllowed.current) return false;
      // Explicit personal save/retry, not a page-view: use the same principal-bound
      // journal and receipts. Never create a second personal store.
      if (!access.current.allowed) access.current = { allowed: true, epoch: access.current.epoch + 1 };
      setPersonalDemand(true);
      runtime.setCloudAccess(true);
      return true;
    };
    function remove(bucket, key, id) {
      const e = now()[key].find((x) => x.id === id);
      return e ? commitAction([op("item_delete", { bucket, entity_type: e.type, entity_ref: entityRef(e) })]) : false;
    }
    function setContext(value, merge = false) {
      const current = now().context;
      const resolved = typeof value === "function" ? value(current) : value;
      let context = merge ? mergeResearchContext(current, resolved) : resolved == null ? null : mergeResearchContext(null, resolved);
      context = retainTopicSourceReturn(current, context);
      const continuing = current?.dimensions?.journey2029Active === true && current?.journey?.kind === "research_path";
      const legacyPreset = context?.journey?.kind === "golden"
        && context.journey.id === current?.dimensions?.journeySemanticId;
      if (context && continuing && (!Object.hasOwn(resolved || {}, "journey") || legacyPreset)) {
        context = normalizeResearchContext({ ...context,
          journey: { ...current.journey, ...(legacyPreset ? { position: context.journey.position, findingId: context.journey.findingId } : {}) },
          dimensions: { ...context.dimensions, ...Object.fromEntries(Object.entries(current.dimensions).filter(([key]) => key.startsWith("journey2029"))) },
        });
      }
      // Exact-return snapshots carry identity, not nested pending history. Keep
      // the current Path draft when returning within that same Path.
      if (context?.journey?.kind === "research_path" && current?.journey?.kind === "research_path"
        && context.journey.id === current.journey.id && !Object.hasOwn(resolved?.journey || {}, "pendingSteps")) {
        context = normalizeResearchContext({ ...context, journey: { ...current.journey, ...context.journey } });
      }
      return runtime.commit([op("context_set", { context })]);
    }
    return {
      addToResearch(entity) {
        // Explicit like saveItem: a signed-in member adds from any page (53c696ac, decision 2).
        if (!entity?.id || !entity?.type || !admitPersonalAction()) return false;
        const ok = commitAction([op("item_upsert", { bucket: "cart", entity }), history(entity)]);
        if (ok) { emit(EVENTS.RESEARCH_ADD, entity); if (!PUBLIC_READING_RELEASE) signalAiBehavior("research"); }
        return ok;
      },
      removeFromResearch: (id) => remove("cart", "cart", id),
      clearResearch() {
        const ok = commitAction([op("item_clear_bucket", { bucket: "cart" })]);
        if (ok) emit(EVENTS.RESEARCH_CLEAR);
        return ok;
      },
      saveItem(entity) {
        if (!entity?.id || !entity?.type || !admitPersonalAction()) return false;
        const ok = commitAction([op("item_upsert", { bucket: "library", entity }), history(entity)]);
        if (ok) { const expectedPath = globalThis.location?.pathname; void import("../siteActivity2029.js").then(m=>m.recordSiteActivity("save", { expectedUserId: userId, expectedPath })).catch(()=>{}); emit(EVENTS.ITEM_SAVE, entity); }
        return ok;
      },
      removeSaved: (id) => remove("library", "saved", id),
      togglePin(entity) {
        if (!entity?.id || !entity?.type || !admitPersonalAction()) return false;
        const on = now().pinned.some((e) => e.id === entity.id);
        const ok = on ? remove("pinned", "pinned", entity.id) : commitAction([op("item_upsert", { bucket: "pinned", entity })]);
        if (ok) emit(on ? EVENTS.PIN_REMOVE : EVENTS.PIN_ADD, entity);
        return ok;
      },
      isPinned: (id) => now().pinned.some((e) => e.id === id),
      logHistory: (entity) => (workspace.current && entity?.id ? commitAction([history(entity)]) : false),
      clearHistory: () => commitAction([op("history_clear")]),
      addCollection(name, meta = {}) {
        if (!admitPersonalAction()) return null;
        const id = `c${crypto.randomUUID()}`;
        const collection = {
          id, name: (name || "אוסף").trim(), topic: meta.topic || null, world: meta.world || null,
          number: meta.number == null ? null : Number(meta.number), year: meta.year == null ? null : Number(meta.year),
        };
        return commitAction([op("collection_add", { collection })]) ? id : null;
      },
      updateCollection: (id, patch) => commitAction([op("collection_update", { id, patch })]),
      removeCollection: (id) => commitAction([op("collection_remove", { id })]),
      assignCollection(itemId, collId) {
        if (!admitPersonalAction()) return false;
        const e = now().saved.find((x) => x.id === itemId);
        return e ? commitAction([op("collection_assign", { entity_type: e.type, entity_ref: entityRef(e), coll_id: collId || null })]) : false;
      },
      addJourney(j) {
        if (j?.root == null) return false;
        const journey = { id: `j${j.root}`, root: j.root, path: j.path || [], world: j.world || null, msg: j.msg || null, t: Date.now() };
        const ok = commitAction([op("journey_add", { journey })]);
        return ok;
      },
      removeJourney: (id) => commitAction([op("journey_remove", { id })]),
      clearJourneys: () => commitAction([op("journey_clear")]),
      continueResearchPath(options = {}) {
        const selected = options.context ? mergeResearchContext(now().context, options.context) : now().context;
        const result = continueResearchPathContext(selected, options);
        if (!result.ok) return result;
        if (!setContext(result.context)) return { ok: false, error: "session_unavailable" };
        if (!PUBLIC_READING_RELEASE && (result.started || result.changed)) emitJourney2029(result.started ? "start" : "step", {
          context: result.context, sourceSurface: options.surface, pathId: result.context.journey?.id,
        });
        return result;
      },
      setResearchContext: (value) => setContext(value),
      updateResearchContext: (patch) => setContext(patch, true),
      clearResearchContext: () => setContext(null),
      setMode: runtime.setMode,
      enterDiscovery: () => runtime.setMode("discovery"),
      toggleMode: () => runtime.setMode(now().mode === "discovery" ? "reader" : "discovery"),
      retryResearchSync: (...args) => admitPersonalAction() ? runtime.retry(...args) : false,
      // Recovery of device-only items: list (read-only) / confirm (explicit sync). Never automatic.
      localOnlyResearch: runtime.localOnly,
      resolveResearchSyncConflict: (...args) => access.current.allowed ? runtime.resolveConflict(...args) : false,
      exportPendingResearch: runtime.exportPending,
      listResearchRecoveryJournals: runtime.listRecoveryJournals,
      recoverResearchJournal: (...args) => access.current.allowed ? runtime.recoverJournal(...args) : false,
      exportLegacyResearch: runtime.exportLegacy,
    };
  }, [runtime]);

  // Path resumability is a separate explicit continuity projection over the same runtime Context.
  // Loading the latest saved Path NEVER activates it; only resumeResearchPath() may replace it.
  useEffect(() => {
    let alive = true;
    const version = pathSession.current.version;
    const epoch = access.current.epoch;
    if (!userId || actionsLocked || !featureAccess.current) {
      setPathResume({ loading: false, latest: null, error: null });
      return () => { alive = false; };
    }
    setPathResume((prev) => ({ ...prev, loading: true, error: null }));
    getLatestResearchPath().then((snapshot) => {
      if (!alive || !access.current.allowed || epoch !== access.current.epoch || version !== pathSession.current.version) return;
      if (snapshot?.ok) setPathResume({ loading: false, latest: snapshot, error: null });
      else setPathResume({ loading: false, latest: null, error: snapshot?.error || null });
    }).catch((error) => {
      if (alive && access.current.allowed && epoch === access.current.epoch && version === pathSession.current.version) setPathResume({ loading: false, latest: null, error: error?.message || "research_path_unavailable" });
    });
    return () => { alive = false; };
  }, [userId, actionsLocked, isAdmin, workspaceActive]);

  // chosenOnly + saveKey: the autosave below. It saves the chosen steps only, quietly, and keeps its own key for a retry.
  const saveCurrentResearchPath = useMemo(() => async ({ href = null, label = null, surface = null, chosenOnly = false, saveKey: batchKey = null } = {}) => {
    if (!pathSession.current.active) return { ok: false, error: "session_unavailable" };
    if (!access.current.allowed) return { ok: false, error: "feature_locked" };
    if (!featureAccess.current) return { ok: false, error: "feature_locked" };
    const accessEpoch = access.current.epoch;
    const sessionCurrent = () => pathSession.current.active && access.current.allowed && access.current.epoch === accessEpoch;
    if (!userId) return { ok: false, error: "authentication_required" };
    if (pathSession.current.busy) return { ok: false, error: "path_operation_pending" };
    const current = normalizeResearchContext(runtime.getSnapshot().context);
    if (!current?.subject) return { ok: false, error: "no_research_context" };

    const activePathId = current.journey?.kind === "research_path" && isResearchPathId(current.journey?.id)
      ? current.journey.id
      : null;
    const expectedRevisionNo = activePathId && Number.isInteger(current.journey?.revisionNo)
      ? current.journey.revisionNo
      : null;

    pathSession.current.busy = true;
    pathSession.current.version += 1;
    if (!chosenOnly) setPathResume((prev) => ({ ...prev, loading: true, error: null }));
    const signature = JSON.stringify([current, href, label, surface]);
    const saveKey = batchKey || (pathSession.current.retry?.signature === signature
      ? pathSession.current.retry.key : researchPathOperationKey("save"));
    if (!batchKey) pathSession.current.retry = { signature, key: saveKey };
    let result;
    try {
      result = await saveResearchPathSnapshot({
        context: current, href, label, surface, chosenOnly, pathId: activePathId, expectedRevisionNo, saveKey,
      });

      // One bounded recovery pass: a second tab/device may have appended after
      // this Context was loaded. Refresh the latest revision and retry with the
      // SAME operation key so a network-uncertain first write remains idempotent.
      if (sessionCurrent() && activePathId && result?.error === "revision_conflict") {
        const latest = await getLatestResearchPath(activePathId);
        if (sessionCurrent() && latest?.ok && Number.isInteger(latest.revision_no)) {
          result = await saveResearchPathSnapshot({
            context: current, href, label, surface, chosenOnly, pathId: activePathId, expectedRevisionNo: latest.revision_no, saveKey,
          });
        }
      }
    } catch (error) {
      result = { ok: false, error: error?.message || "save_failed" };
    }
    pathSession.current.busy = false;
    if (!sessionCurrent()) return { ok: false, error: "session_unavailable" };

    if (!result?.ok) {
      if (!chosenOnly) setPathResume((prev) => ({ ...prev, loading: false, error: result?.error || "save_failed" }));
      return result;
    }

    const position = Math.max(0, (Array.isArray(result.steps) ? result.steps.length : 1) - 1);
    pathSession.current.retry = null;
    const latestContext = normalizeResearchContext(runtime.getSnapshot().context);
    if (latestContext?.subject && latestContext.journey?.id === current.journey?.id) {
      const captured = current.journey?.pendingSteps || [];
      const pending = latestContext.journey?.pendingSteps || [];
      const acknowledged = captured.every((step, index) => researchPathStepKey(step) === researchPathStepKey(pending[index]));
      const remaining = acknowledged ? pending.slice(captured.length) : pending;
      actions.updateResearchContext({
        journey: { ...latestContext.journey, root: current.journey?.root || current.subject,
          id: result.path_id, kind: "research_path", position: position + remaining.length,
          revisionId: result.revision_id, revisionNo: result.revision_no,
          pendingSteps: remaining, lastSavedStep: result.steps?.at(-1) || null },
      });
    }
    setPathResume({ loading: false, latest: result, error: null });
    if (!PUBLIC_READING_RELEASE) {
      emitJourney2029("save", { context: current, sourceSurface: surface, pathId: result.path_id });
    }
    return result;
  }, [userId, runtime, actions]);

  // 12.6: a path the reader started saves itself. The controller loads with the first chosen step, never with the shell.
  const latestSave = useRef(null);
  latestSave.current = saveCurrentResearchPath;
  const autosave = useRef(null);
  const [pathSave, setPathSave] = useState("idle");
  const chosenSteps = state.context?.journey?.kind === "research_path" ? state.context.journey.pendingSteps : null;
  const [autosaveOpen, setAutosaveOpen] = useState(false);
  const mayAutosave = Boolean(userId) && !actionsLocked && featureAccess.current;
  useEffect(() => { if (mayAutosave && chosenSteps?.length) setAutosaveOpen(true); }, [mayAutosave, chosenSteps]);
  useEffect(() => {
    if (!autosaveOpen || !mayAutosave) return undefined;
    let live = true;
    const online = () => { if (autosave.current?.phase === "waiting") void autosave.current.retry(); };
    import("./researchPathAutosave2029.js").then(({ createResearchPathAutosave }) => {
      if (!live) return;
      autosave.current = createResearchPathAutosave({ read: () => runtime.getSnapshot().context,
        save: (options) => latestSave.current(options), online: () => globalThis.navigator?.onLine !== false, onChange: setPathSave });
      autosave.current.changed();
    }, () => { /* The explicit save stays available. */ });
    window.addEventListener("online", online);
    return () => { live = false; window.removeEventListener("online", online); autosave.current?.close(); autosave.current = null; };
  }, [autosaveOpen, mayAutosave, runtime]);
  useEffect(() => { autosave.current?.changed(); }, [chosenSteps, state.context?.dimensions?.journey2029Active]);
  const retryPathSave = useMemo(() => () => autosave.current?.retry(), []);

  const resumeResearchPath = useMemo(() => async (pathId = null) => {
    if (!pathSession.current.active) return { ok: false, error: "session_unavailable" };
    if (!access.current.allowed) return { ok: false, error: "feature_locked" };
    if (!featureAccess.current) return { ok: false, error: "feature_locked" };
    const accessEpoch = access.current.epoch;
    const sessionCurrent = () => pathSession.current.active && access.current.allowed && access.current.epoch === accessEpoch;
    if (!userId) return { ok: false, error: "authentication_required" };
    if (pathSession.current.busy) return { ok: false, error: "path_operation_pending" };
    pathSession.current.busy = true;
    pathSession.current.version += 1;
    setPathResume((prev) => ({ ...prev, loading: true, error: null }));
    let snapshot;
    try {
      snapshot = await getLatestResearchPath(pathId || pathResume.latest?.path_id || null);
    } catch (error) {
      snapshot = { ok: false, error: error?.message || "resume_failed" };
    }
    pathSession.current.busy = false;
    if (!sessionCurrent()) return { ok: false, error: "session_unavailable" };
    if (!snapshot?.ok) {
      setPathResume((prev) => ({ ...prev, loading: false, error: snapshot?.error || "not_found" }));
      return snapshot;
    }
    const next = contextFromResearchPathSnapshot(snapshot, runtime.getSnapshot().context);
    if (!next?.subject || !resumeHrefFromResearchPath(snapshot)) {
      const failure = { ok: false, error: "resume_context_unavailable", path_id: snapshot.path_id };
      setPathResume({ loading: false, latest: snapshot, error: failure.error });
      return failure;
    }

    // Explicit user action only: now restore the stored navigation state. Access
    // was intentionally stripped from the durable snapshot and must be resolved
    // again by the destination surface/current session.
    actions.setResearchContext(next);
    setPathResume({ loading: false, latest: snapshot, error: null });
    if (!PUBLIC_READING_RELEASE) {
      emitJourney2029("resume", { context: next, pathId: snapshot.path_id });
    }
    return { ...snapshot, href: resumeHrefFromResearchPath(snapshot), context: next };
  }, [userId, pathResume.latest?.path_id, actions]);

  const forkResearchPath = useMemo(() => async ({
    context: requestedContext = null,
    href = null,
    label = null,
    surface = null,
    branchPointStepIndex = null,
  } = {}) => {
    if (!pathSession.current.active) return { ok: false, error: "session_unavailable" };
    if (!access.current.allowed) return { ok: false, error: "feature_locked" };
    if (!featureAccess.current) return { ok: false, error: "feature_locked" };
    const accessEpoch = access.current.epoch;
    const sessionCurrent = () => pathSession.current.active && access.current.allowed && access.current.epoch === accessEpoch;
    if (!userId) return { ok: false, error: "authentication_required" };
    if (pathSession.current.busy) return { ok: false, error: "path_operation_pending" };
    const current = normalizeResearchContext(requestedContext || runtime.getSnapshot().context);
    const parentPathId = current?.journey?.kind === "research_path" && isResearchPathId(current?.journey?.id)
      ? current.journey.id
      : null;
    const parentRevisionId = isResearchPathId(current?.journey?.revisionId)
      ? current.journey.revisionId
      : null;
    if (!parentPathId || !parentRevisionId) {
      return { ok: false, error: "research_path_resume_required" };
    }

    const branchPoint = Number.isInteger(branchPointStepIndex)
      ? branchPointStepIndex
      : Number.isInteger(current?.journey?.position) ? current.journey.position : 0;

    pathSession.current.busy = true;
    pathSession.current.version += 1;
    setPathResume((prev) => ({ ...prev, loading: true, error: null }));
    let result;
    try {
      result = await forkResearchPathSnapshot({
        parentPathId,
        parentRevisionId,
        branchPointStepIndex: branchPoint,
        context: current,
        href,
        label,
        surface,
        forkKey: researchPathOperationKey("fork"),
      });
    } catch (error) {
      result = { ok: false, error: error?.message || "fork_failed" };
    }
    pathSession.current.busy = false;
    if (!sessionCurrent()) return { ok: false, error: "session_unavailable" };

    if (!result?.ok) {
      setPathResume((prev) => ({ ...prev, loading: false, error: result?.error || "fork_failed" }));
      return result;
    }

    const position = Math.max(0, (Array.isArray(result.steps) ? result.steps.length : 1) - 1);
    actions.updateResearchContext({
      journey: { root: current.journey?.root || current.subject, id: result.path_id, kind: "research_path", position, revisionId: result.revision_id, revisionNo: result.revision_no,
        pendingSteps: [], lastSavedStep: result.steps?.at(-1) || null },
    });
    setPathResume({ loading: false, latest: result, error: null });
    if (!PUBLIC_READING_RELEASE) {
      emitJourney2029("fork", { context: current, sourceSurface: surface, pathId: result.path_id });
    }
    return result;
  }, [userId, runtime, actions]);

  useEffect(() => {
    const route = numberRouteSelection(pathname, search);
    if (!route) return;
    const current = normalizeResearchContext(runtime.getSnapshot().context);
    const sameSelection = current?.selection?.entityId === route.selection.entityId
      && current?.selection?.entityType === route.selection.entityType
      && (current?.selection?.expression || null) === (route.selection.expression || null)
      && (current?.selection?.method || null) === (route.selection.method || null)
      && (current?.selection?.crossingPartner || null) === (route.selection.crossingPartner || null)
      && current?.lens === "number";
    const native2029 = typeof __SOD_2029_BUILD__ !== "undefined" && __SOD_2029_BUILD__;
    if (current?.subject && sameSelection && (!native2029 || current.dimensions?.surfaceContextHref === pathname + search)) return;
    const focusDimensions = { expressionFocusExplicit: Boolean(route.focusExplicit),
      ...(native2029 ? { surfaceContextHref: pathname + search, surfaceFindings: [],
        surfaceFocus: null, readingFocus: null, readingFocusSurfaceHref: null,
        surfaceSections: [], bottomTrail: [], activeSectionId: null, surfaceMapLabel: null } : {}),
    };
    // A 2029 Workspace departure may carry only returnTo. Preserve it when
    // establishing the first Number subject; Legacy route behavior is unchanged.
    const next = current?.subject || isNumberPagePath(pathname)
      ? mergeResearchContext(current, { subject: route.subject, selection: route.selection, lens: "number", dimensions: focusDimensions })
      : mergeResearchContext(null, { subject: route.subject, selection: route.selection, lens: "number", dimensions: focusDimensions });
    actions.setResearchContext(next);
  }, [pathname, search, runtime, actions]);

  const lastElsHistorySig = useRef(null);
  useEffect(() => {
    if (actionsLocked || !workspaceActive) return undefined;
    const onElsState = (event) => {
      if (!access.current.allowed || event.origin !== window.location.origin) return;
      // Reject detached/old-principal frames, even when origin and claimed source text match.
      const currentFrame = [...document.querySelectorAll("iframe")].some((frame) => {
        try {
          const url = new URL(frame.src, location.href);
          return url.origin === location.origin && frame.contentWindow === event.source;
        } catch { return false; }
      });
      if (!currentFrame) return;
      const d = event.data;
      if (!d || d.source !== "tzofen" || d.type !== "state") return;
      elsResearchOperation.observeElsState(d);
      if (d.status !== "ok") return;
      const term = String(d?.axis?.term || d?.axis?.t || d?.term || d?.query || d?.raw || "").trim();
      if (!term) return;
      const scope = d?.provenance?.scope || d?.scope || "torah";
      const skipRaw = d?.axis?.skip ?? null;
      const skip = skipRaw != null && skipRaw !== "" && Number.isInteger(Number(skipRaw)) ? Number(skipRaw) : null;
      const hitId = d?.axis?.hitId ?? d?.occurrence?.index ?? 0;
      const startRaw = d?.axis?.start ?? d?.occurrence?.start ?? null;
      const start = startRaw != null && startRaw !== "" && Number.isInteger(Number(startRaw)) ? Number(startRaw) : null;
      const dirRaw = d?.axis?.dir
        ?? d?.occurrence?.dir
        ?? (d?.axis?.direction === "back" ? -1 : d?.axis?.direction === "fwd" ? 1 : null);
      const dirNumber = dirRaw != null && dirRaw !== "" ? Number(dirRaw) : null;
      const dir = [-1, 1].includes(dirNumber) ? dirNumber : null;
      const occurrenceId = String(d?.axis?.occurrence_id || d?.axis?.occurrenceId || d?.occurrence?.occurrence_id || "").trim() || null;
      const corpusVersion = String(d?.provenance?.corpusVersion || d?.corpusVersion || "").trim() || null;
      const searchKind = d?.provenance?.searchKind || d?.kind || "regular";
      const sig = `${scope}|${term}|${searchKind}|${hitId}|${skip ?? ""}|${start ?? ""}|${dir ?? ""}|${occurrenceId ?? ""}`;
      if (lastElsHistorySig.current === sig) return;
      lastElsHistorySig.current = sig;

      const locator = `els:${scope}:${term}:${searchKind}:${hitId}:${skip ?? ""}`;
      // Context preserves replay intent only. These coordinates are NOT treated as verified truth;
      // /els must replay them through the canonical server verify boundary before rendering.
      const elsSelection = {
        entityType: "els", locator, term, corpus: scope, corpusVersion, occurrenceId, start, skip, dir,
      };
      const current = normalizeResearchContext(runtime.getSnapshot().context);
      const sameSelection = current?.selection?.entityType === "els"
        && current?.selection?.locator === locator
        && current?.selection?.term === term
        && current?.selection?.corpus === scope
        && (current?.selection?.start ?? null) === start
        && (current?.selection?.skip ?? null) === skip
        && (current?.selection?.dir ?? null) === dir
        && (current?.selection?.occurrenceId ?? null) === occurrenceId
        && current?.lens === "els";
      if (!(current?.subject && sameSelection)) {
        const directSubject = { id: term, type: "phrase", label: term, href: `/research?tool=els&q=${encodeURIComponent(term)}` };
        const next = current?.subject
          ? mergeResearchContext(current, { selection: elsSelection, lens: "els" })
          : mergeResearchContext(null, { subject: directSubject, selection: elsSelection, lens: "els" });
        actions.setResearchContext(next);
      }

      actions.logHistory({
        id: `els:${encodeURIComponent(scope)}:${encodeURIComponent(term)}:${encodeURIComponent(searchKind)}:${hitId}:${skip}`,
        type: "els", title: `ELS · ${term}`, label: term, term, scope, skip, searchKind,
        href: `/lab/els?q=${encodeURIComponent(term)}`,
        metadata: {
          engine: "tzofen", corpus: scope, hitId, skip, searchKind,
          findingCount: Array.isArray(d.findings) ? d.findings.length : 0, matrixVersion: d?.matrix?.v || null,
        },
      });
    };
    window.addEventListener("message", onElsState);
    return () => window.removeEventListener("message", onElsState);
  }, [runtime, actions, actionsLocked, workspaceActive, elsResearchOperation.observeElsState]);

  const researchPathSteps = useMemo(() => {
    const journey = state.context?.journey;
    const saved = journey?.id && journey.id === pathResume.latest?.path_id ? pathResume.latest.steps || []
      : journey?.lastSavedStep ? [journey.lastSavedStep] : [];
    return [...saved, ...(journey?.pendingSteps || [])];
  }, [state.context?.journey, pathResume.latest]);
  const openResearchPathStep = useMemo(() => (index) => {
    const current = runtime.getSnapshot().context;
    const step = researchPathSteps[index];
    const next = contextFromResearchPathStep(step, current, {
      position: step?.step_index ?? index,
      returnTo: current?.subject?.href ? { ...current, href: current.subject.href, label: current.subject.label } : null,
    });
    if (!next) return { ok: false, error: "source_unavailable" };
    if (!actions.setResearchContext(next)) return { ok: false, error: "session_unavailable" };
    return { ok: true, context: next, href: next.subject.href };
  }, [runtime, actions, researchPathSteps]);
  // Replaces the per-page Fusion and v14 maps. Opaque visual details live
  // only for this principal and history entry. No persistence, path or truth.
  const viewReturn = useMemo(() => {
    if (import.meta.env?.VITE_ROYAL_FOUNDATION_PREVIEW !== "true") return undefined;
    const points = new Map();
    return {
      read(surface, entry) { return points.get(surface + ":" + entry); },
      // The same bounded, principal-scoped cache holds return provenance.
      // Keep one upstream reference per departure, never a second path.
      departing(entry, href, previous, locationKey) {
        if (!entry || !href || disabled) return;
        this.remember("via",entry,{href, previous: previous?.href !== href ? previous : null,
          locationKey});
      },
      remember(surface, entry, point) {
        if (disabled || !entry || !point) return;
        const key = surface + ":" + entry;
        points.delete(key);
        points.set(key, point);
        // Dismissing suggestions lasts for this principal, even after navigation.
        if (points.size > 12) {
          const first = points.keys();
          const oldest = first.next().value;
          points.delete(oldest==="here:hint" ? first.next().value : oldest);
        }
      },
    };
  }, [disabled]);
  const value = useMemo(() => ({ ...state, viewReturn, researchWorkspaceActive: workspaceActive, researchActionsAvailable: workspaceActive && !actionsLocked, elsResearchOperation, pathResume, researchPathSteps, openResearchPathStep, saveCurrentResearchPath, pathSave, retryPathSave, resumeResearchPath, forkResearchPath, ...actions }),
    [state, viewReturn, workspaceActive, actionsLocked, elsResearchOperation, pathResume, researchPathSteps, openResearchPathStep, saveCurrentResearchPath, pathSave, retryPathSave, resumeResearchPath, forkResearchPath, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
