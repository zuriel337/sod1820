// Location adapter for the guidance layer. The layer lives beside the router (it does not edit App2029),
// so it reads the address itself and moves through the History API, which BrowserRouter/HashRouter listen to.
const HASH = () => globalThis.__SOD_GUIDE_HASH__ === true; // set only by the static preview build

export function readPlace() {
  if (HASH()) {
    const raw = window.location.hash.replace(/^#/, "") || "/";
    const url = new URL(raw, "https://sod1820.co.il");
    return { pathname: url.pathname, search: url.search, hash: url.hash };
  }
  const { pathname, search, hash } = window.location;
  return { pathname, search, hash };
}

export function placeKey() {
  const p = readPlace();
  return p.pathname + p.search + p.hash;
}

export function goTo(href, { replace = false } = {}) {
  if (HASH()) {
    const next = "#" + href;
    if (replace) window.history.replaceState(window.history.state, "", next);
    else window.history.pushState({ usr: null, key: String(Date.now()) }, "", next);
  } else {
    window.history[replace ? "replaceState" : "pushState"]({ usr: null, key: String(Date.now()), idx: (window.history.state?.idx || 0) + 1 }, "", href);
  }
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
}

const listeners = new Set();
let patched = false;
export function onPlaceChange(fn) {
  if (!patched) {
    patched = true;
    const notify = () => queueMicrotask(() => listeners.forEach(f => f()));
    for (const name of ["pushState", "replaceState"]) {
      const native = window.history[name].bind(window.history);
      window.history[name] = (...args) => { native(...args); notify(); };
    }
    window.addEventListener("popstate", notify);
    window.addEventListener("hashchange", notify);
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function withParam(href, key, value) {
  const url = new URL(href, "https://sod1820.co.il");
  if (value == null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  return url.pathname + url.search + url.hash;
}
