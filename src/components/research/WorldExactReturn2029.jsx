import React from "react";
import { Link } from "react-router-dom";

export function WorldExactReturn2029({ href }) {
  // Allow only World anchors owned by the readers that emit an exact return.
  const world = /^\/world(?:\?[^#\\]*)?#(?:world-(?:(?:review|orbit-finding|source-occurrence|post-unit)-[0-9a-f-]{36}|weekly-connection|convergence-draft-(?:1486|3060|72)(?:-evidence-[0-9a-f-]{36})?|number-material(?:-(?:(?:channel_updates|gallery_images)-)?[0-9a-f-]{36})?)|source-occurrence-[0-9a-f-]{36})$/i;
  const number = /^\/(?:2029\/)?number\/\d+(?:\?[^#\\]*)?#number-deep-view$/;
  const structured = /^\/world(?:\?[^#\\]*)?#(?:finding-[0-9a-f-]{36}-structured(?:-(?:operand-\d+|operator-\d+|part-\d+|letter-[01]|excerpt|verse|occurrences|models|numbers))?|spatial-[a-z0-9-]+-operation-\d+)$/i;
  if (!world.test(href || "") && !number.test(href || "") && !structured.test(href || "")) return null;
  return <Link className="sod29-action" to={href}>חזרה למקום הקריאה</Link>;
}
