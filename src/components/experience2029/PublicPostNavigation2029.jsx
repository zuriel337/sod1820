import React from "react";
import { scanPostOutline } from "../../lib/research/postOutlineDom2029.js";
import SurfaceProgressSpine2029 from "./SurfaceProgressSpine2029.jsx";

export default function PublicPostNavigation2029({ source, activeId, onNavigate }) {
  const sections = source?.isConnected ? scanPostOutline(source).filter(item => {
    const target = source.ownerDocument.getElementById(item.targetId || item.id);
    return target && source.contains(target);
  }) : [];
  if (!sections.length) return <p>בפוסט הזה אין יחידות לניווט.</p>;
  return <SurfaceProgressSpine2029 items={sections} activeId={activeId} onSelect={onNavigate} ariaLabel="ניווט ביחידות הפוסט" />;
}
