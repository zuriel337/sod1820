import React from "react";
import { Link } from "react-router-dom";

export function WorldExactReturn2029({ href }) {
  // Allow only World anchors owned by the readers that emit an exact return.
  if (!/^\/world(?:\?[^#\\]*)?#world-(?:review-[0-9a-f-]{36}|weekly-connection|convergence-draft-(?:1486|3060|72))$/i.test(href || "")) return null;
  return <Link className="sod29-action" to={href}>חזרה למקום הקריאה</Link>;
}
