// A room of the Hall in "כאן": what is open in it is written to the one Research Context, so the next room, a refresh and the way back find it. It is called
// from the one row of actions (HallKeep2029), so a room that has the row has this too, also a room that will be added later.
import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { continues, focusPatch, heldSubject } from "../../lib/research/hallFocus2029.js";

/** The research that arrived with this entry, decided once: { carried, held, at, entry, href }. */
export function useHallArrival() {
  const { context } = useResearch(), { pathname, search, key, state } = useLocation(), entry = state?.sodViewEntry || key, first = useRef({});
  if (first.current.entry !== entry) { const carried = continues(context, { state, entry }); first.current = { entry, carried, held: carried ? heldSubject(context) : null, at: (carried && context.dimensions?.surfaceFocus?.locator) || "" }; }
  return { ...first.current, href: pathname + search };
}
export default function useHallFocus({ value, thing, at, room, still }) {
  const { context, updateResearchContext } = useResearch(), { carried, entry, href } = useHallArrival(), told = useRef(""), now = useRef(); now.current = context;
  const sign = JSON.stringify([entry, href, thing ? [thing.id, thing.title, thing.link, at] : value ? [value.expression, value.method, value.resultValue, value.locator] : null]);
  // Before the first paint: "כאן" opens together with the room, and the room does not change its width a moment later.
  useLayoutEffect(() => {
    if (still || told.current === sign) return; const again = !!told.current; told.current = sign;
    const patch = focusPatch(now.current, { value, thing, at, href, entry, room, carried: carried || again }); if (patch) updateResearchContext?.(patch);
  }, [sign]); // eslint-disable-line react-hooks/exhaustive-deps
}
