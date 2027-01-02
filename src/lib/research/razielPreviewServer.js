// Which server the private Raziel preview asks. Loaded only in that preview build (VITE_RAZIEL_ENTRY_PREVIEW).
// The live server is the default. "?server=candidate" selects the candidate slot for this browser tab, "?server=live" returns.
export const RAZIEL_LIVE_FUNCTION = "ai-analyze";
export const RAZIEL_CANDIDATE_FUNCTION = "model-compare-337";
const KEY = "sod_raziel_preview_server";

// The quality run chooses the server itself, so a ?server= left in the address must not override it.
export function selectRazielPreviewServer(server, { storage = globalThis.sessionStorage, location = globalThis.location, history = globalThis.history } = {}) {
  if (server === "candidate") storage.setItem(KEY, server);
  else storage.removeItem(KEY);
  const url = new URL(location.href);
  if (url.searchParams.has("server")) {
    url.searchParams.delete("server");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  }
}

export function razielPreviewServerName(location = globalThis.location, storage = globalThis.sessionStorage) {
  try {
    const asked = new URLSearchParams(location?.search || "").get("server");
    if (asked === "candidate") storage.setItem(KEY, asked);
    if (asked === "live") storage.removeItem(KEY);
    return storage.getItem(KEY) === "candidate" ? RAZIEL_CANDIDATE_FUNCTION : RAZIEL_LIVE_FUNCTION;
  } catch {
    return RAZIEL_LIVE_FUNCTION;
  }
}
