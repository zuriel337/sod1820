// UI state only. The registry and the settled profile own every value.
export const royalPanes = Object.freeze([
  { key: "calc", label: "המחשה" },
  { key: "learn", label: "הבנה" },
  { key: "worlds", label: "חיבורים" },
]);

export function royalView(tab) {
  return tab === "balance" ? "tiles" : ["revelation", "space", "tiles", "ledger"].includes(tab) ? tab : "classic";
}

export function matchingPanel(selection, panel) {
  return Boolean(selection && panel && !selection.previewOnly && selection.resultValue != null
    && selection.expression === panel.expression && selection.methodKey === panel.methodKey
    && selection.resultValue === panel.resultValue && royalPanes.some(item => item.key === panel.tab));
}

// No user input or research text in the locator. Only UI state travels in
// the fragment of an internal return target, never in a share or canonical URL.
export function panelLocation(location, tab) {
  if (!royalPanes.some(item => item.key === tab) || (location.hash && !location.hash.startsWith("#method-panel-"))) return location;
  return { ...location, hash: "#method-panel-" + tab };
}

export function panelAt(hash) {
  return royalPanes.find(item => "#method-panel-" + item.key === hash)?.key || null;
}

// e5012821 bioMixed, with no dependency on the preview's saved expressions.
export function numberOrPhrase(input) {
  const raw = String(input || "").trim();
  const numbers = raw.match(/\d+/g);
  if (numbers?.length !== 1 || !/[א-ת]/.test(raw) || !Number.isSafeInteger(Number(numbers[0]))) return null;
  return { number: numbers[0], phrase: raw.replace(numbers[0], "").trim().replace(/\s+/g, " ") };
}
