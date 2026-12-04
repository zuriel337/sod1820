// "הבית החי" gate (ZURIEL 4.12.2026). The living Home is the Home of 2029: with HOME_LIVING_DEFAULT on it is what every visitor gets, and merging
// this commit is what activates it (ZURIEL's decision of 4.12.2026: the new Home live for the public). Reverting this one constant restores the previous Home without touching any other file.
//  - a development or preview build (dev server, or VITE_HOME_LIVING_2029=true) also honours `?home=classic` (the previous Home, for comparison) and `?home=living`;
//  - a production build ignores the parameter entirely: no public address switches the layout.
export const HOME_LIVING_DEFAULT = true;
export function homeLivingRequested({ search = "", build = false, dev = false } = {}) {
  if (dev || build) {
    const choice = new URLSearchParams(search).get("home");
    if (choice === "classic") return false;
    if (choice === "living") return true;
  }
  return HOME_LIVING_DEFAULT;
}
