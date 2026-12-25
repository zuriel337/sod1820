import React from "react";
import { useLocation } from "react-router-dom";
import { useFeatureState } from "../../lib/featureState.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";

// ZURIEL 25.12.2026: from an opened method straight into the hall, with the same
// word and method. It uses the hand-off the number page already uses for the
// gematria room, so no second calculation and nothing in a new address. The
// button shows only while the hall is open (lock_heichal).
export default function CalculatorHall337({ expression, methodKey, label, value }) {
  const hall = useFeatureState("lock_heichal", { requireFlag: true, readPublic: true });
  const research = useResearch();
  const shell = use2029Shell();
  const location = useLocation();
  const [failed, setFailed] = React.useState(false);
  if (hall.loading || !hall.allowed || !research.viewReturn || !expression || !(value > 0)) return null;

  const open = () => {
    const entry = "calculator:" + location.key + ":" + methodKey;
    const href = location.pathname + location.search + location.hash;
    const root = String(value);
    const selection = { entityType: "number", entityId: root, expression, method: methodKey, resultValue: value, focusKind: "calculation" };
    research.viewReturn.remember("number", entry, { text: expression, key: methodKey, root: value });
    research.updateResearchContext?.(current => {
      const dimensions = { ...current?.dimensions, viewEntry: entry, sourceResult: value, labSourceRoot: value };
      return { selection, lens: "heichal", dimensions,
        returnTo: { href, label: expression + " · " + label, subject: { type: "number", id: root, label: root, href },
          selection, lens: "gematria", dimensions, journey: current?.journey } };
    });
    setFailed(false);
    // The hall owns its addresses; they load on this click and not with the calculator.
    import("../heichal/royal20/destinations.js").then(({ labHref }) =>
      shell.go(labHref("gematria"), { preserve: false, state: { sodResearchIntent: "continue", labFrom: entry } }),
    () => setFailed(true));
  };

  return <button type="button" className="hall337" onClick={open}>
    <NavigationIcon2029 name="heichal" size={18}/>
    <span>{failed ? "ההיכל לא נפתח. לנסות שוב" : "להמשיך בהיכל"}</span>
    <small><bdi>{expression}</bdi> · {label} {value.toLocaleString("he-IL")}</small>
  </button>;
}
