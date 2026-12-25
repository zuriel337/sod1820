// What was calculated can be kept from every space of the one research, with the site's own actions: to save, to add to the research, to pin and to share.
// Nothing here is a second store. The saved line comes back to the same subject in the same space.
import React from "react";
import ResearchActions2029 from "../../experience2029/ResearchActions2029.jsx";
import { methodLabel } from "../../../lib/gematria.js";
import { ROOM } from "../roomColours.js";
import HallRow2029 from "../HallRow2029.jsx";
import "../steps2029.css";

export default function Keep({ said, q, at, calc, light }) {
  const one = calc || (said?.value && { expression: said.expression, method: said.expression ? "רגיל" : null, resultValue: said.value.total }); if (!one) return <HallRow2029 title={`${q} · היכל המחקר`} />;
  const link = `/heichal?${new URLSearchParams(Object.entries({ lab: "methods", v: "one", q, in: at }).filter(([, v]) => v))}`;
  return <div className="hall-keep" style={{ "--lab-ink": ROOM[light].ink }}><ResearchActions2029 key={`${one.expression}|${one.method}|${one.resultValue}`} expression={one.expression} method={one.method} label={one.method ? methodLabel(one.method) : undefined} result={one.resultValue} link={link} /></div>;
}
