import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";

// Leaving the calculator by a link (337, 26.12.2026): the frame's own way out (shell.go), with the calculator's own place kept
// under the same keys as the Hall hand-off (CalculatorHall337), so "back" returns to the same word, method and view.
export function useLeave337(point, quick = false) {
  const shell = use2029Shell(), research = useResearch();
  return (event, to) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const saved = point?.();
    if (saved) {
      const entry = shell.rememberDeparture?.();
      const via = research.viewReturn?.read("via", entry);
      if (via) research.viewReturn.remember("via", entry, { ...via, locationKey: undefined });
      research.viewReturn?.remember(quick ? "calculator-drawer" : "calculator", entry, { ...saved, offset: null });
    }
    shell.go(to);
  };
}

// A list opened on the calculator's line stands open again on the same step of the history: by the browser's back and by the
// frame's way back alike. A new visit starts closed. Kept in memory only.
const open = new Map();
export function useKeptList337(name) {
  const location = useLocation(), at = name + ":" + (location.state?.sodViewEntry || location.key);
  const [shown, setShown] = useState(() => open.get(at) === true);
  useEffect(() => { open.set(at, shown); }, [at, shown]);
  return [shown, setShown];
}
