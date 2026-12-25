// The one row of actions of the Hall and of its books: to save, to add to the research, to share and to pin what is open, with the site's own actions. Where
// nothing is open that is worth keeping, the row holds sharing alone (HallRow2029), in the same place and the same look. Nothing here is a second store.
import React from "react";
import ResearchActions2029 from "../experience2029/ResearchActions2029.jsx";
import { methodLabel } from "../../lib/gematria.js";
import { useThemePreset } from "../../lib/themePreset2029.js";
import { ROOM } from "./roomColours.js";
import HallRow2029 from "./HallRow2029.jsx";
import "./steps2029.css";
import "./lab.css";

/** `thing` is an entity, `value` a calculated line; with neither the place is only shared. `own` shares the open place itself instead of the line. */
export default function HallKeep2029({ thing, value, link, own, ...place }) {
  const light = useThemePreset(), share = <HallRow2029 {...place} />; if (!thing && !value) return share;
  return <div className="hall-keep" style={{ "--lab-ink": ROOM[light]?.ink }}>{thing ? <ResearchActions2029 key={thing.id} finding={thing} share={share} />
    : <ResearchActions2029 key={`${value.expression}|${value.method}|${value.resultValue}`} expression={value.expression} method={value.method} label={value.method ? methodLabel(value.method) : undefined} result={value.resultValue} link={link} share={own ? share : null} />}</div>;
}
