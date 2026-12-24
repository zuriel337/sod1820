// Autosave of a path the reader started (12.6). It decides WHEN to save and what may be said about it. The save itself stays
// ResearchProvider.saveCurrentResearchPath -> fn_research_path_append_v1; there is no second store, queue or path here.
import { journey2029StateFromContext } from "./journey2029Telemetry.js";
import { researchPathOperationKey, researchPathStepKey } from "./researchPathRuntime.js";

export const PATH_AUTOSAVE_QUIET_MS = 4000;
const RETRY_MS = [15000, 60000, 300000];
// A new attempt cannot help until the reader or the account changes, so there is none.
const FINAL = new Set(["feature_locked", "authentication_required", "session_unavailable", "invalid_path_id", "save_required", "42501"]);

// The life journey is private and separate: one trace of it anywhere in the path (root, a step, a person it was opened with) and
// nothing is saved by itself. An explicit press on save stays what it was. "/journeys" is the public library, not this.
const LIFE_JOURNEY = /lifeJourney|life_journey|person_life|\/journey(?![\w-])/;

// Only steps the reader chose, in a path the reader started. Reading pages, or a path that ended, gives nothing to save.
export function pathAutosaveWork(context) {
  const journey = context?.journey;
  if (journey?.pendingSteps?.length && LIFE_JOURNEY.test(JSON.stringify([journey, context.dimensions?.journey2029Kind]))) return null;
  if (journey?.kind !== "research_path" || !journey.pendingSteps?.length || !journey2029StateFromContext(context)) return null;
  return JSON.stringify([journey.id || null, ...journey.pendingSteps.map(step => [step.step_index, researchPathStepKey(step)])]);
}

// One controller for one signed-in reader. read() is the current Context; save({ chosenOnly, saveKey }) is the provider's save.
export function createResearchPathAutosave({ read, save, online = () => true, onChange = () => {},
  later = (run, ms) => setTimeout(run, ms), cancel = id => clearTimeout(id), newKey = () => researchPathOperationKey("autosave") }) {
  let phase = "idle", timer = null, busy = false, closed = false, batch = null, key = null, done = null, failures = 0;
  const show = next => { if (phase !== next) { phase = next; onChange(next); } };
  const plan = ms => { cancel(timer); timer = later(run, ms); };
  const waitingWork = () => { const work = pathAutosaveWork(read()); return work === done ? null : work; };

  async function run() {
    if (closed || busy) return;
    const work = waitingWork();
    if (!work) return show(phase === "saved" ? "saved" : "idle");
    if (!online()) return show("waiting");
    // The same steps keep the same key: when an answer was lost, the server recognises the save instead of adding it twice.
    if (work !== batch) { batch = work; key = newKey(); }
    busy = true; show("saving");
    let result;
    try { result = await save({ chosenOnly: true, saveKey: key }); } catch { result = null; }
    busy = false;
    if (closed) return;
    if (result?.ok && result.path_id) {                 // only the server's receipt is "saved"
      done = work; batch = null; failures = 0;
      if (!waitingWork()) return show("saved");
      show("pending"); return plan(PATH_AUTOSAVE_QUIET_MS);
    }
    if (FINAL.has(result?.error)) return show("stopped");
    if (result?.error === "path_operation_pending") { show("pending"); return plan(PATH_AUTOSAVE_QUIET_MS); }
    show("waiting"); plan(RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)]);
  }

  return {
    get phase() { return phase; },
    // Call on every Context change. It waits for a quiet moment, and never hurries a retry or revives a stopped save.
    changed() {
      if (closed || busy || phase === "stopped" || phase === "waiting") return;
      if (waitingWork()) { show("pending"); plan(PATH_AUTOSAVE_QUIET_MS); }
      else if (phase === "pending") { cancel(timer); show("idle"); }
    },
    // The connection returned, or the reader pressed "try again".
    retry() { if (closed || busy) return undefined; cancel(timer); failures = 0; if (phase === "stopped") show("pending"); return run(); },
    close() { closed = true; cancel(timer); },
  };
}

// The provider's one call: follow the Context while the reader may save, and give back what stops it. slot.save is always the latest save.
export function startResearchPathAutosave(runtime, slot, onChange) {
  const auto = createResearchPathAutosave({ read: () => runtime.getSnapshot().context, save: options => slot.save(options),
    online: () => globalThis.navigator?.onLine !== false, onChange });
  const online = () => { if (auto.phase === "waiting") void auto.retry(); };
  slot.retry = auto.retry;
  const unfollow = runtime.subscribe(auto.changed);
  globalThis.addEventListener?.("online", online);
  auto.changed();
  return () => { unfollow(); globalThis.removeEventListener?.("online", online); auto.close(); slot.retry = null; };
}
