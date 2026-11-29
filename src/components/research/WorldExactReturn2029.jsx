import React from "react";
import { Link } from "react-router-dom";

export function WorldExactReturn2029({ href }) {
  // An exact corpus return stays on the same-origin World reader.
  if (!/^\/world\?[^#\\]*#world-review-[0-9a-f-]{36}$/i.test(href || "")) return null;
  return <Link className="sod29-action" to={href}>חזרה למקום הקריאה</Link>;
}
