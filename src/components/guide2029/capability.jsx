// Availability for guidance is read through the same canonical resolver the route guard uses (site_flags_lock_law):
// guidance never keeps a second truth about what is open.
import { createContext, useContext } from "react";
import { resolveFeatureState, useFeatureState } from "../../lib/featureState.js";
import { TARGETS } from "../../lib/guide2029/identities.js";

// Only the preview's resilience lab provides this. In the product the live flags and the registry are used as they are.
export const GuideSimulation = createContext(null);

const OPEN = Object.freeze({ blocked: false, loading: false, message: "" });
const REQUIRED = new Set(["lock_number", "lock_books", "lock_heichal"]); // the flags their routes require explicitly

export function useGuideCapability(flag) {
  const simulation = useContext(GuideSimulation);
  const state = useFeatureState(flag || "lock_world", { requireFlag: REQUIRED.has(flag), readPublic: flag === "lock_heichal", active: Boolean(flag) });
  if (!flag) return OPEN;
  if (simulation?.closed?.has(flag)) return { blocked: true, loading: false, simulated: true, message: resolveFeatureState({ enabled: true, mode: "all" }).message };
  return { blocked: !state.loading && state.blocked, loading: state.loading, message: state.message };
}

export function useGuideTargets() {
  return useContext(GuideSimulation)?.targets || TARGETS;
}
