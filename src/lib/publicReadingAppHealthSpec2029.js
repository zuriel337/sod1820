// Runtime incidents in the public build (ZURIEL 8.12.2026): the app_health entry of the one public action family list (readingActionSpec).
// Same mechanism as the nav / video / story families: it is NOT part of the code every page loads. The lazy incident module registers it when
// a failure happens, and the public request worker carries it from build time (public-reading-deploy/transport.js). The entry is already in the
// live ingest_event v_spec (supabase/proposed/ingest-event-app-health-20261126/PROPOSAL.sql, applied): tokens only, no message, no identity.
// Self-contained: serialized into the request worker by toString().
import { registerMeasurementFamilies2029 } from "./measurementFamilies2029.js";
export function readingAppHealthSpec() {
  return { app_health: { events: ["save_started", "save_confirmed", "save_failed", "auth_failed", "load_failed", "runtime_error"],
    fields: { reason: "token", stage: "token" } } };
}
export function registerAppHealthSpec2029(scope = globalThis) {
  return registerMeasurementFamilies2029(readingAppHealthSpec(), scope).length === 0;
}
