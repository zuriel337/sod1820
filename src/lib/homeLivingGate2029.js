// "הבית החי" gate (ZURIEL 4.12.2026, round 5). The living layout is OFF in every production build: nothing here changes a production flag or a route.
//  - a build that sets VITE_HOME_LIVING_2029=true (a Preview build the owner chooses to create) shows it by default, and `?home=classic` shows the current Home for comparison;
//  - a development build (vite dev) shows it only for `?home=living`;
//  - every other build ignores the parameter entirely.
export function homeLivingRequested({ search = "", build = false, dev = false } = {}) {
  const choice = new URLSearchParams(search).get("home");
  if (build) return choice !== "classic";
  return dev && choice === "living";
}
