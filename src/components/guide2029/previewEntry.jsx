// PREVIEW ONLY: the real 2029 app with the guidance layer beside it. Built by scripts/guide-preview.vite.config.mjs.
import "../../main2029.jsx";
import React from "react";
import { createRoot } from "react-dom/client";
import GuideLayer2029 from "./GuideLayer2029.jsx";
import PreviewCompare2029 from "./previewCompare2029.jsx";
import PreviewResilienceDoor, { ResilienceLab, useResilienceLab } from "./previewResilience2029.jsx";
import { GuideSimulation } from "./capability.jsx";
import { AuthProvider } from "../../lib/AuthContext.jsx";
import { goTo, readPlace } from "../../lib/guide2029/nav.js";

// Static preview only: the app's plain internal anchors would leave the hosted page, so they move inside it instead.
if (globalThis.__SOD_GUIDE_HASH__) {
  window.addEventListener("click", event => {
    const a = event.target.closest?.("a[href^='/']");
    if (!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || a.target === "_blank") return;
    event.preventDefault();
    goTo(a.getAttribute("href"));
    window.scrollTo(0, 0);
  });
}

const DOORS = [
  { id: "lab", name: "עמידות לשינויים", about: "לביקורת בלבד", Body: PreviewResilienceDoor },
  { id: "old", name: "מול הדף הישן", about: "לביקורת בלבד", Body: PreviewCompare2029 },
];
const LAB_PARAM = new URLSearchParams(readPlace().search).get("raziel-lab");

// In the product the layer renders inside the app's own providers; the preview mounts it beside the app.
function PreviewGuide() {
  const lab = useResilienceLab(LAB_PARAM);
  return <GuideSimulation.Provider value={lab.sim}>
    <GuideLayer2029 extraDoors={DOORS} muted={Boolean(lab.scenario)} />
    <ResilienceLab lab={lab} />
  </GuideSimulation.Provider>;
}

const host = document.createElement("div");
host.id = "sod-guide-layer";
document.body.appendChild(host);
createRoot(host).render(<AuthProvider><PreviewGuide /></AuthProvider>);
