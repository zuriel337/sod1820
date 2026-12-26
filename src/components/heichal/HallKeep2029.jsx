// The one row of actions of the Hall and of its books: to save, to add to the research, to share and to pin what is open, with the site's own actions. Where
// nothing is open that is worth keeping, the row holds sharing alone (HallRow2029), in the same place and the same look. Nothing here is a second store.
import React, { lazy, Suspense, useState } from "react";
import ResearchActions2029 from "../experience2029/ResearchActions2029.jsx";
import { methodLabel } from "../../lib/gematria.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { useThemePreset } from "../../lib/themePreset2029.js";
import { ROOM } from "./roomColours.js";
import HallDial2029 from "./HallDial2029.jsx";
import HallRow2029 from "./HallRow2029.jsx";
import useHallFocus from "./useHallFocus.js";
import "./steps2029.css";
import "./lab.css";

// The links of the open number in the one tree, for every room that shows a calculated line. They are read only when the line is opened.
const HallTree = lazy(() => import("./HallTree2029.jsx"));
export function HallTreeLine({ number }) {
  const [open, setOpen] = useState(false), n = Number(number); if (!Number.isSafeInteger(n) || n < 1) return null;
  return <details className="hall-tree" onToggle={event => setOpen(event.currentTarget.open)}><summary>{n} בעץ האחד</summary>{open && <Suspense fallback={<p role="status">פותחים את העץ…</p>}><HallTree key={n} number={n} /></Suspense>}</details>;
}

/** The number that stands in the room: its dial, what is counted, and the two doors of the number. `enter(value, drawer)` is for a room that holds more than the line itself. */
function Stage({ value, enter }) {
  const shell = use2029Shell(), n = Number(value.resultValue); if (!Number.isSafeInteger(n) || n < 1) return null;
  const named = value.expression && !/^\d+$/.test(value.expression), go = enter || ((v, drawer) => (drawer ? shell.openNumber({ entityId: String(n), entityType: "number", sourceRef: "heichal-v14", focusKind: "calculation", ...v, id: String(n), type: "number", label: v.expression || String(n) }) : shell.go(numberExpressionFocusHref(n, named && v.method ? v : undefined))));
  return <div className="hall-stage"><HallDial2029 number={n} /><div className="hall-doors">{named ? <p>{value.expression} <small>{value.method ? methodLabel(value.method) : ""}</small></p> : <p>המספר {n}</p>}
    <div><button type="button" data-lab-drawer onClick={() => go(value, true)}>חלונית {n}</button><button type="button" onClick={() => go(value, false)}>דף {n}</button></div></div><HallTreeLine number={value.resultValue} /></div>;
}

/** `thing` is an entity, `value` a calculated line; with neither the place is only shared. `own` shares the open place itself instead of the line. `still`: the
 *  page around tells "כאן" by itself. `stage` stands instead of the dial. `partial` and `root` belong to a cut of a number (ResearchActions2029). */
export default function HallKeep2029({ thing, value, link, own, at, still, enter, partial, root, stage, ...place }) {
  useHallFocus({ value, thing, at, room: place.title, still });
  const light = useThemePreset(), kept = thing || value, share = <HallRow2029 {...place} inRow={!!kept} />; if (!thing && !value) return share;
  return <div className="hall-keep" style={{ "--lab-ink": ROOM[light]?.ink }}>{thing ? <ResearchActions2029 key={thing.id} finding={thing} share={share} />
    : <ResearchActions2029 key={`${value.expression}|${value.method}|${value.resultValue}`} expression={value.expression} method={value.method} label={value.method ? methodLabel(value.method) : undefined} result={value.resultValue} link={link} partial={partial} root={root} share={own ? share : null} />}{value && (stage || <Stage value={value} enter={enter} />)}</div>;
}
