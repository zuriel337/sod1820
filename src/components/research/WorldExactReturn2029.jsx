import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { canPopWorldReturn } from "../../lib/historyEntryMemory2029.js";

export function WorldExactReturn2029({ href }) {
  const location = useLocation();
  const navigate = useNavigate();
  // Allow only World anchors owned by the readers that emit an exact return.
  const world = /^\/world(?:\?[^#\\]*)?#(?:world-(?:(?:review|orbit-finding|source-occurrence|post-unit)-[0-9a-f-]{36}|weekly-connection|convergence-draft-(?:1486|3060|72)(?:-evidence-[0-9a-f-]{36})?|number-material(?:-(?:(?:channel_updates|gallery_images)-)?[0-9a-f-]{36})?)|source-occurrence-[0-9a-f-]{36})$/i;
  const number = /^\/(?:2029\/)?number\/\d+(?:\?[^#\\]*)?#number-deep-view$/;
  const finding = /^\/world\?finding=[0-9a-f-]{36}(?:#finding-[0-9a-f-]{36})?$/i;
  const source = /^\/world\?[^#\\]*#source-finding-[0-9a-f-]{36}$/i;
  const structured = /^\/world\?[^#\\]*#(?:finding-[0-9a-f-]{36}-structured(?:-(?:operand-\d+|operator-\d+|part-\d+|letter-[01]|excerpt|verse|occurrences|models|numbers))?|spatial-[a-z0-9-]+-operation-\d+)$/i;
  if (![world, number, finding, source, structured].some((pattern) => pattern.test(href || ""))) return null;
  return <Link className="sod29-action" to={href} onClick={(event) => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      || !canPopWorldReturn(href, location.state)) return;
    event.preventDefault();
    navigate(-1);
  }}>חזרה למקום הקריאה</Link>;
}
