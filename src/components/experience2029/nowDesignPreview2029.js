// PREVIEW ONLY (ZURIEL 337, 25.12.2026): which of the three designs of "עכשיו" is shown. It leaves with the two designs that are not chosen; no release carries it.
export const NOW_DESIGNS = Object.freeze([["1", "thread", "חוט"], ["2", "dome", "כיפה"], ["3", "river", "נהר"]]);
const KEY = "sod2029:now-design-337";
export function nowDesign337() {
  try {
    const asked = new URLSearchParams(window.location.search).get("now337");
    if (NOW_DESIGNS.some(([n]) => n === asked)) sessionStorage.setItem(KEY, asked);
    return (NOW_DESIGNS.find(([n]) => n === sessionStorage.getItem(KEY)) || NOW_DESIGNS[0])[1];
  } catch { return NOW_DESIGNS[0][1]; }
}
export const chooseNowDesign337 = id => { try { sessionStorage.setItem(KEY, NOW_DESIGNS.find(d => d[1] === id)[0]); } catch { /* for this window only */ } };
