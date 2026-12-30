// The lights of the palace. Gold: here. Blue: the pins of the visitor, from the one list the site already keeps. Amber: public activity of the last day, from the one
// public reader (research_pulse_2029), which names a section only above its floor. A light carries no figure and no name, and an old or a failed answer lights nothing.
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import { useResearch } from "../research/ResearchProvider.jsx";
import { pulseUsable, readResearchPulse } from "../researchPulse2029.js";
import { placeOf } from "./palaceMap.js";
const LIT = { community: "people", number: "number", posts: "posts", heichal: "hall", calculator: "calculator", els: "cipher", world: "world", books: "books" }, NONE = [];
export const litSections = (pulse, now = Date.now()) => (!pulseUsable(pulse) || pulse.hours !== 24 || !Array.isArray(pulse.sections) || !(Math.abs(now - Date.parse(pulse.to)) <= 3 * 3600000) ? NONE : pulse.sections.filter(x => x?.views > 0).map(x => LIT[x.section]).filter(Boolean));
export const lightsOf = (kingdom, place, pins, lit) => {
  const mine = new Map(), live = new Set(lit), here = new Set(place.path);
  for (const pin of pins) { const at = placeOf(kingdom, pin.href || pin.url || (pin.type === "number" ? `/number/${pin.value ?? pin.id}` : "")); for (const n of at.path) mine.set(n, (mine.get(n) || 0) + 1); }
  return node => ({ here: here.has(node), at: place.node === node, mine: mine.get(node) || 0, live: live.has(node.id), building: node.state !== "open" });
};
export function usePalaceLights(kingdom, place) {
  const { user } = useAuth(), research = useResearch(), pins = (user && research?.pinned) || NONE, [lit, hear] = useState(NONE);
  useEffect(() => { let on = true; readResearchPulse(24).then(d => { if (on) hear(litSections(d)); }, () => {}); return () => { on = false; }; }, []);
  return useMemo(() => lightsOf(kingdom, place, pins, lit), [kingdom, place, pins, lit]);
}
export const wordsOf = l => [l.at ? "אתם כאן" : "", l.mine ? `${l.mine === 1 ? "נעיצה אחת שלי" : `${l.mine} נעיצות שלי`}` : "", l.live ? "פעילות ציבורית ביממה" : "", l.building ? "בבנייה" : ""].filter(Boolean).join(", ");
