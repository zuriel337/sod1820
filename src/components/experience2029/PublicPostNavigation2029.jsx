import React from "react";
import { scanPostOutline } from "../../lib/research/postOutlineDom2029.js";
import SurfaceProgressSpine2029 from "./SurfaceProgressSpine2029.jsx";

// The published reader mounts both markers. Drafts and private previews omit the action target.
export function observePublishedSource(path, onChange, signal) {
  if (signal.aborted) return;
  const main = document.querySelector(".sod29-main-stage > main.sod29-content");
  if (!main) return;
  let lastSource;
  const readSource = () => {
    const article = main.querySelector("article.sod29-reading-post");
    const source = article?.querySelector(":scope > .sod29-reading-layout > .sod29-reading-source");
    const actions = article?.querySelector(":scope > header .sod29-post-actions-slot > [data-post-action-target]");
    const published = source?.dataset.publicPostId && actions?.dataset.postActionTarget === "posts:" + source.dataset.publicPostId ? source : null;
    if (published !== lastSource) {
      lastSource = published;
      onChange(published ? { path, source: published } : null);
    }
  };
  readSource();
  const observer = new MutationObserver(readSource);
  observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-public-post-id", "data-post-action-target"] });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    onChange(null);
  }, { once: true });
}

export default function PublicPostNavigation2029({ source, activeId, panel: Panel, panelRef, onClose }) {
  const sections = source?.isConnected ? scanPostOutline(source).filter(item => {
    const target = source.ownerDocument.getElementById(item.targetId || item.id);
    return target && source.contains(target);
  }) : [];
  return <Panel panelRef={panelRef} onClose={onClose} expansion="here" icon="✦" kicker="כאן" title="ניווט ביחידות הפוסט">
    {sections.length ? <SurfaceProgressSpine2029 items={sections} activeId={activeId} onSelect={onClose} ariaLabel="ניווט ביחידות הפוסט" />
      : <p>בפוסט הזה אין יחידות לניווט.</p>}
  </Panel>;
}
