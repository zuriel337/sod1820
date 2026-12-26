import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { gateTools337 } from "../../lib/research/calculatorGateway337.js";
import { historyEntryKey, holdPlace, readAnchor } from "../../lib/historyEntryMemory2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { useHall337 } from "./CalculatorHall337.jsx";
import "../experience2029/royal2029.css";
import "./calculatorGateway337.css";

// ZURIEL 26.12.2026: the foot of the calculator is a gate to the research hall. The entries follow what stands in the
// calculator (a number, a word, a phrase, a verse); every one keeps the word, number, method and the exact way back.
// Three shapes of the same gate stand for his choice; the switch is on private previews only.
const LIVE = /^(www\.)?sod1820\.co\.il$|^sod1820\.vercel\.app$/;
export const GATE_SHAPES_337 = Object.freeze([["doors", "שערים"], ["paths", "שבילים"], ["index", "מפתח"]]);
const KEY = "sod2029:gate337";
const known = id => GATE_SHAPES_337.some(([k]) => k === id);
function useShape() {
  const preview = typeof window !== "undefined" && !LIVE.test(window.location.hostname);
  const [shape, set] = useState(() => {
    if (!preview) return "doors";
    const asked = new URLSearchParams(window.location.search).get("gate");
    try { if (known(asked)) sessionStorage.setItem(KEY, asked); const saved = sessionStorage.getItem(KEY); return known(saved) ? saved : "doors"; } catch { return known(asked) ? asked : "doors"; }
  });
  return [shape, preview ? id => { try { sessionStorage.setItem(KEY, id); } catch {} set(id); } : null];
}

// Kept between visits to the calculator, so the way back finds the same height: the hall's open rooms (once read) and
// whether "more tools" stood open.
let openRooms = null;
const MORE = "sod2029:gate337-more";
const PLACE = "sod2029:gate337-place";
const readMore = () => { try { return sessionStorage.getItem(MORE) === "1"; } catch { return false; } };

export default function CalculatorGateway337({ expression, methodKey, label, value, point }) {
  const [shape, choose] = useShape();
  const [rooms, setRooms] = useState(() => openRooms);
  const [more, setMore] = useState(readMore);
  const [path, setPath] = useState("");
  const research = useResearch();
  const shell = use2029Shell();
  const location = useLocation();
  useEffect(() => {
    let alive = true;
    import("../heichal/royal20/destinations.js").then(({ labOpen }) => {
      openRooms = room => labOpen(room) && (room === "gematria" || labOpen("methods") || !["gatam", "cross", "math", "tanakh", "methods"].includes(room));
      if (alive) setRooms(() => openRooms);
    }, () => alive && setRooms(() => () => false));
    return () => { alive = false; };
  }, []);
  const gate = gateTools337(expression, rooms || (() => false));
  const number = gate.kind === "number";
  const root = number ? Number(gate.q) : value;
  const word = number ? gate.q : expression;
  const hall = useHall337({ expression: word, methodKey: number ? null : methodKey, label, value: root, point });
  const has = gate.kind !== "empty" && root > 0;
  useEffect(() => setPath(""), [word, methodKey]);
  const fmt = n => Number(n).toLocaleString("he-IL");

  // Back from a room or the number page, rows may arrive above the calculator: the pressed door stays where it was
  // (the site's own place holder; any touch or wheel ends it).
  useEffect(() => {
    if (!rooms) return undefined;
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(PLACE)); } catch {}
    if (!saved || saved.entry !== historyEntryKey()) return undefined;
    try { sessionStorage.removeItem(PLACE); } catch {}
    return holdPlace(null, { anchor: saved.anchor, ms: 8000 });
  }, [rooms]);
  const go = (tool, event) => {
    if (!tool.window) try { const anchor = readAnchor(event.currentTarget); if (anchor) sessionStorage.setItem(PLACE, JSON.stringify({ entry: historyEntryKey(), anchor })); } catch {}
    if (tool.window) return shell.openCapability?.("number", has ? { type: "number", id: String(root), label: String(root), resultValue: root, ...(!number && { expression: word, method: methodKey }) } : null, { window: true });
    // The number page takes the word and method with it, and keeps the same way back as the hall's doors.
    if (tool.page) return number ? hall.open("gematria", "/number/" + root) : hall.open("gematria", numberExpressionFocusHref(root, { expression: word, method: methodKey }));
    return hall.open(tool.room || "gematria", tool.to);
  };
  // A tool with no address of its own, and the number page, need a subject; the laboratory's rooms open also before one.
  const off = tool => (tool.page && !has) || (tool.room ? hall.hall.loading || !hall.hall.allowed : false);

  // Explicit only (the research path's own rule): one press adds this word and method to the reader's journey.
  const keep = () => {
    const href = location.pathname + location.search;
    const result = research.continueResearchPath?.({
      context: { ...research.context, subject: { id: String(root), type: "number", label: String(root), href: "/number/" + root },
        selection: { entityType: "number", entityId: String(root), expression: number ? null : word, method: number ? null : methodKey, resultValue: root, focusKind: "calculation" }, lens: "gematria" },
      href, label: number ? String(root) : word + " = " + root, surface: "gematria", kind: "general_research", reason: "selected_method" });
    setPath(result?.ok ? "נוסף לנתיב המחקר. חדר «המסע שלי» עדיין בבנייה." : "לא הצלחנו להוסיף. אפשר לנסות שוב.");
  };

  const icon = (tool, size = 22) => <span className="gate337medal" aria-hidden="true"><NavigationIcon2029 name={tool.icon} size={size}/></span>;
  const tag = tool => tool.tag && <em>{tool.tag}</em>;
  const entry = (tool, extra = "") => <button type="button" className={"r29-btn is-entry " + extra} data-gate337-tool={tool.id} data-world-return-control={"gate-" + tool.id} disabled={off(tool)} onClick={event => go(tool, event)}>
    {icon(tool, 20)}<span><strong>{tool.name} {tag(tool)}</strong><small>{tool.ask}</small></span></button>;
  const all = [...gate.main, ...gate.more];
  const subject = has ? <p className="gate337subject">{number ? <b>{fmt(root)}</b> : <><bdi>{word}</bdi><i aria-hidden="true">✦</i><b>{fmt(root)}</b></>}</p>
    : <p className="gate337subject is-empty">כתבו מילה, פסוק או מספר, והשערים יתאימו את עצמם.</p>;

  return <div className="gate337" id="gate337" data-gate337={shape} data-kind337={gate.kind}>
    {choose && <div className="gate337switch" role="group" aria-label="השוואת חלופות לשער ההיכל (בפריוויו בלבד)">
      {GATE_SHAPES_337.map(([id, name]) => <button type="button" key={id} className={"r29-btn " + (shape === id ? "is-primary" : "is-quiet")} aria-pressed={shape === id} onClick={() => choose(id)}>{name}</button>)}
    </div>}

    {shape === "doors" && <>
      <h3 id="structures337-title">שערי ההיכל</h3>
      {subject}
      <div className="gate337doors">{gate.main.map(tool => <button type="button" key={tool.id} className="r29-btn is-door" data-gate337-tool={tool.id} data-world-return-control={"gate-" + tool.id} disabled={off(tool)} onClick={event => go(tool, event)}>
        {icon(tool, 26)}<strong>{tool.name}</strong><small>{tool.ask}</small>{tag(tool)}</button>)}</div>
      {gate.more.length > 0 && <details className="gate337more" open={more} onToggle={event => { const is = event.currentTarget.open; setMore(is); try { sessionStorage.setItem(MORE, is ? "1" : "0"); } catch {} }}><summary className="r29-btn is-quiet">עוד {gate.more.length} כלים בהיכל</summary>
        <ul>{gate.more.map(tool => <li key={tool.id}>{entry(tool)}</li>)}</ul></details>}
    </>}

    {shape === "paths" && <>
      <h3 id="structures337-title">שבילים אל ההיכל</h3>
      <div className="gate337core">{has ? <><b>{fmt(root)}</b>{!number && <bdi>{word}</bdi>}</> : <span>מילה, פסוק או מספר</span>}</div>
      <ol className="gate337tree">{all.map(tool => <li key={tool.id}>{entry(tool)}</li>)}</ol>
    </>}

    {shape === "index" && <>
      <h3 id="structures337-title">{has ? <>מה לחקור ב<bdi>«{word}»</bdi>?</> : "מה לחקור?"}</h3>
      {has && !number && <p className="gate337subject"><b>{fmt(root)}</b></p>}
      <ul className="gate337index">
        {all.map(tool => <li key={tool.id}><button type="button" className="r29-btn is-entry" data-gate337-tool={tool.id} data-world-return-control={"gate-" + tool.id} disabled={off(tool)} onClick={event => go(tool, event)}>
          <span className="gate337ask">{tool.ask}</span><i aria-hidden="true"/><span className="gate337where">{tool.name} {tag(tool)}</span></button></li>)}
        <li className="gate337soon"><span className="gate337ask">ומה בשפות אחרות?</span><i aria-hidden="true"/><span className="gate337where">שפות והמראות <em>בבנייה</em></span></li>
      </ul>
    </>}

    {has && <div className="gate337keep"><button type="button" className="r29-btn is-quiet" onClick={keep}>להוסיף למסע המחקר</button>
      {path && <p role="status">{path}</p>}</div>}
  </div>;
}
