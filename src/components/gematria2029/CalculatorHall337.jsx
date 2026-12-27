import React from "react";
import { useLocation } from "react-router-dom";
import { useFeatureState } from "../../lib/featureState.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";

// ZURIEL 25.12.2026: from the calculator straight into the hall, with the same
// number, word and method, and back to the exact place. One hand-off for every
// calculator button. It uses the hand-off the number page already uses for the
// gematria room, so no second calculation and nothing in a new address.
// `point` is the calculator's own snapshot, restored on the way back.
/** The one hand-off from a calculator to the hall (and to any research address): same word, number and method, and back to
 *  the exact place. `number` = only a number was typed, so there is no expression and no method to carry. */
export function useHall337({ expression, methodKey, label, value, point, quick = false, returnHref }) {
  const hall = useFeatureState("lock_heichal", { requireFlag: true, readPublic: true });
  const research = useResearch();
  const shell = use2029Shell();
  const location = useLocation();
  const [failed, setFailed] = React.useState(false);
  const ready = !hall.loading && hall.allowed && !!research.viewReturn && !!expression && value > 0;

  // The hall owns its addresses; they load on this click and not with the calculator. Everything else happens in one step with the
  // navigation: changing the research context earlier re-drew the calculator, the page shifted, and the way back landed lower.
  const open = (room = "gematria", toolHref = "") => import("../heichal/royal20/destinations.js").then(({ labHref }) => {
    setFailed(false);
    // A tool of the hall's row also opens before a word was typed: there is nothing to carry then.
    const target = toolHref || labHref(room);
    if (!ready) return shell.go(target, { preserve: false });
    const href = returnHref || location.pathname + location.search + location.hash;
    const entry = shell.rememberDeparture?.(href) || location.key;
    // The calculator restores its own scroll. The frame's saved position was taken after the page had already moved (53px on a computer).
    const via = research.viewReturn.read("via", entry);
    if (via) research.viewReturn.remember("via", entry, { ...via, locationKey: undefined });
    const saved = point?.();
    // The quick calculator is a drawer over another page; it has its own slot.
    // offset:null restores the page's own scroll; aligning by the method panel moves a press made far below it.
    if (saved) research.viewReturn.remember(quick ? "calculator-drawer" : "calculator", entry, { ...saved, offset: null });
    research.viewReturn.remember("number", entry, { text: expression, key: methodKey, root: value });
    const root = String(value), number = /^\d[\d,]*$/.test(expression);
    const selection = { entityType: "number", entityId: root, expression: number ? null : expression, method: number ? null : methodKey, resultValue: value, focusKind: "calculation" };
    research.updateResearchContext?.(current => {
      const dimensions = { ...current?.dimensions, viewEntry: entry, sourceResult: value, labSourceRoot: value };
      return { selection, lens: "heichal", dimensions,
        returnTo: { href, label: number ? root : expression + " · " + label, subject: { type: "number", id: root, label: root, href },
          selection, lens: quick ? current?.lens || null : "gematria", dimensions, journey: current?.journey } };
    });
    // ZURIEL 26.12.2026: a tool with its own address (the laboratory's spaces, a code search) keeps the same way back.
    shell.go(target, { preserve: false, state: { sodResearchIntent: "continue", labFrom: entry } });
  }, () => setFailed(true));
  return { hall, ready, open, failed };
}

export default function CalculatorHall337({ room = "gematria", tool = "", icon = "", href = "", row = false, ...subject }) {
  const { hall, ready, open, failed } = useHall337(subject);
  const { expression, label, value } = subject;
  if (!ready && !row && !tool) return null;
  const failure = "ההיכל לא נפתח. לנסות שוב";

  if (tool) return <button type="button" data-action-id="calculator.tool" data-room337={room} onClick={() => open(room, href)} disabled={!hall.loading && !hall.allowed}>
    <NavigationIcon2029 name={icon} size={18}/><span>{failed ? failure : tool}</span>
  </button>;

  // A button inside an existing row of actions: it keeps its place while the
  // hall's state loads, and says "בעתיד" only when the hall is really closed.
  if (row) return <button type="button" data-action-id="calculator.research" onClick={() => open(room, href)} disabled={!ready}>
    {!hall.loading && !hall.allowed ? "מחקר בהיכל · בעתיד" : failed ? failure : "מחקר בהיכל"}
  </button>;

  return <button type="button" data-action-id="calculator.hall" onClick={() => open(room, href)}>
    <NavigationIcon2029 name="heichal" size={18}/>
    <span>{failed ? failure : "להמשיך בהיכל"}</span>
    <small><bdi>{expression}</bdi> · {label} {value.toLocaleString("he-IL")}</small>
  </button>;
}
