// The laboratories of the Hall inside the one research: their own document (royal337/heichal-lab.html), opened once and kept, so that passing between the
// letters, גת״ם, the crossings, the mathematics and the verses is one step. The subject goes in as a word; the document calculates it by itself.
import React, { useEffect, useRef, useState } from "react";
import foundation from "../../experience2029/royal2029.css?inline";
import writing from "../writing.css?inline";
import scroll from "../scroll337.css?inline";
import { OWNER_HALL } from "../../../lib/publicLaunch2029.js";
import { useExperienceMode } from "../../../lib/experiencePreset2029.js";
import { methodLabel } from "../../../lib/gematria.js";
import { numberExpressionFocusHref } from "../../../lib/research/numberExpressionFocus.js";
import { heldSubject, plain } from "../../../lib/research/hallFocus2029.js";
import { useResearch } from "../../../lib/research/ResearchProvider.jsx";
import { use2029Shell } from "../../experience2029/Sod2029Shell.jsx";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { roomHref } from "../royal20/destinations.js";
import { roomColours } from "../roomColours.js";
import { allRooms } from "../royal20/map.js";
import { Clock } from "./Palace.jsx";

// What the isolated document may hand over is one calculation, and only in these bounds. Never an address, a right or a finding.
const taken = msg => { const s = msg.point?.context?.selection; return s && typeof s.expression === "string" && s.expression.length <= 500 && typeof s.method === "string" && s.method.length <= 100 && typeof s.locator === "string" && s.locator.length <= 2048 && Number.isSafeInteger(s.resultValue) && s.resultValue >= 0 && s.resultValue <= 999999999 ? { expression: s.expression, method: s.method, resultValue: s.resultValue, locator: s.locator } : null; };

export default function LabFrame({ on, space, word, title, light, again, onSubject, onCalc }) {
  const frame = useRef(null), shell = use2029Shell(), mode = useExperienceMode(), [loaded, load] = useState(false), [ready, setReady] = useState(false), [failed, fail] = useState(false), [now, setNow] = useState(null), held = useRef(null), late = useRef(0), told = useRef(false), asked = useRef(""), want = useRef({}); want.current = { space, word, shell, onCalc };
  // Each space comes back to the exact place that was chosen in it. A space that was not opened yet takes the place of the one before it.
  const { context } = useResearch(), places = useRef({}), before = useRef(); before.current = context;
  const place = () => { const mine = places.current[`${word}|${space}`], held_ = heldSubject(before.current); return mine || (held_?.word === plain(word) ? held_.locator : null) || undefined; };
  const post = message => frame.current?.contentWindow?.postMessage(message, "*");
  useEffect(() => { if (!loaded) return; const tokens = getComputedStyle(frame.current); post({ kind: "royal337", light, mode, foundation: foundation + writing + scroll, room: roomColours(frame.current, light), palette: Object.fromEntries(Array.from(tokens).filter(k => /^--s29-[\w-]+$/.test(k)).map(k => [k, tokens.getPropertyValue(k)])) }); }, [loaded, light, mode]);
  const ask = () => { clearTimeout(late.current); setNow(null); onCalc?.(null); held.current = null; told.current = false; fail(false); post({ kind: "royal-subject", word, space, locator: place() }); late.current = setTimeout(() => fail(true), 8000); };
  // Asked once for each subject and room. Coming back to a room that was already open finds it as it was left.
  useEffect(() => { const key = `${word}|${space}|${again}`; if (!on || !loaded || !word || asked.current === key) return; asked.current = key; ask(); }, [on, loaded, word, space, again]); // eslint-disable-line
  useEffect(() => () => clearTimeout(late.current), []);
  useEffect(() => {
    const hear = event => {
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== "null") return; const msg = event.data, { shell: go, space: at } = want.current;
      if (msg?.kind === "royal-subject") { if (msg.space !== at) return; clearTimeout(late.current); setReady(true); fail(!msg.ok); told.current = msg.ok; }
      else if (msg?.kind === "palace-journey") go.openWorkspace();
      else if (msg?.kind === "palace-gate") { const room = allRooms.find(r => r.id === msg.room); go.go(room ? roomHref(room, "/heichal") : "/heichal", { state: { sodResearchIntent: "continue" } }); }
      else if (msg?.kind === "v14-return") { const s = told.current && taken(msg); if (s) { held.current = s; places.current[`${want.current.word}|${at}`] = s.locator; setNow(s); want.current.onCalc?.(s); } }
      else if (msg?.kind === "v14-open") { const s = held.current; if (s && s.locator === msg.locator && s.resultValue === msg.value && s.expression === msg.expression && s.method === msg.method && ["number", "drawer"].includes(msg.target)) result(s, msg.target === "drawer"); }
    };
    window.addEventListener("message", hear); return () => window.removeEventListener("message", hear);
  }, []); // eslint-disable-line
  const result = (s, drawer) => { const id = String(s.resultValue), go = want.current.shell; if (drawer) go.openNumber({ entityId: id, entityType: "number", sourceRef: "heichal-v14", focusKind: "calculation", ...s, id, type: "number", label: s.expression }); else go.go(numberExpressionFocusHref(id, s)); };
  const other = now && now.expression.replace(/\s+/g, " ").trim() !== word && ["letters", "space"].includes(space);
  return <div className="on-lab">
    {!ready && !failed && <Clock key={space}>פותח את {title}</Clock>}{failed && <p role="alert" className="pa-wait">המעבדה לא קיבלה את הנושא. <button type="button" className="en-quiet" onClick={ask}>נסו שוב</button></p>}
    <iframe ref={frame} title={title} data-ready={ready || undefined} sandbox="allow-scripts allow-forms" src={`/royal337/heichal-${OWNER_HALL ? "v20" : "lab"}.html?activity=letters`} onLoad={() => { load(true); post({ kind: "royal-ready" }); import("../methodSeals.js").then(m => post({ kind: "hall-seals", seals: m.methodSeals() })).catch(() => {}); }} />
    {now && ["letters", "space"].includes(space) && <p className="on-now"><span>{now.expression}, {methodLabel(now.method)}</span><b>{fmt(now.resultValue)}</b><button type="button" onClick={() => result(now, true)}>חלונית המספר</button><button type="button" onClick={() => result(now, false)}>דף המספר</button>{other && <button type="button" onClick={() => onSubject(now.expression)}>לחקור את זה בכל המרחבים</button>}</p>}
  </div>;
}
