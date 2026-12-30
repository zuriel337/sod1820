import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App2029 from "./App2029.jsx";
import { initRuntimeErrorCapture } from "./lib/tracking.js";
import { installAppRecovery2029 } from "./lib/appRecovery2029.js";
import "./lib/homeAtmospherePreload2029.js";
import "./lib/installOffer2029.js";

// Bounded visual review on the existing app; production and legacy stay outside it.
if (import.meta.env.VITE_INTEGRATED_PREVIEW === "true") {
  import("./components/experience2029/previewVisualReview2029.jsx")
    .then(({ mountPreviewVisualReview2029 }) => mountPreviewVisualReview2029());
}

// A community calculator link can carry what was typed: it moves into this history entry before anything else reads the address.
if (/^\/community\/calculator\/?$/.test(window.location.pathname) && window.location.search) {
  const { pathname, search, hash } = window.location;
  const kept = new URLSearchParams([...new URLSearchParams(search)].filter(([key]) => /^(?:utm_\w+|fbclid|gclid|source)$/.test(key))).toString();
  window.history.replaceState({ ...window.history.state, communityLink: search }, "", pathname + (kept ? "?" + kept : "") + hash);
}

initRuntimeErrorCapture();
// A lazy chunk that disappears after a new deployment reloads once (guarded per entry build) instead of blanking the app.
// The entry's own URL identifies the build; the worker/bootstrap handshake is not involved.
installAppRecovery2029({ entryKey: import.meta.url });

const root = createRoot(document.getElementById("root"));
// The first two faces already preload from the document. The remaining faces
// load when CSS uses them, with the same font-display and metric fallbacks.
try { performance.mark("sod2029:render-requested"); } catch { /* optional local measurement */ }
function renderApp(app) {
  root.render(<StrictMode>{app}</StrictMode>);
}

// Keep the preview and its readers outside the production entry graph.
if (process.env.NODE_ENV === "development") {
  Promise.all([
    import("./components/experience2029/SpatialPreviewContext2029.js"),
    import("./lib/research/worldSpatialAddress2029.js"),
    import("./lib/publicReadingRelease2029.js"),
  ]).then(([{ SpatialPreviewContext }, { localSpatialPreview }, { PUBLIC_READING_RELEASE }]) => {
    if (PUBLIC_READING_RELEASE || !localSpatialPreview(window.location.hostname)) return renderApp(<App2029 />);
    const SpatialPreview = lazy(() => import("./pages/SpatialGematria2029Page.jsx"));
    renderApp(<SpatialPreviewContext.Provider value={SpatialPreview}><App2029 /></SpatialPreviewContext.Provider>);
  }, () => renderApp(<App2029 />));
} else {
  renderApp(<App2029 />);
}
