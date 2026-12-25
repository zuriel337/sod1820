// Which rooms of the Hall have a light (ZURIEL 337, 25.12.2026: "אור זהב נושם ועדין בחדרים שבהם קיימת פעילות מצרפית מותרת להצגה").
// The Hall is measured as one page, so there is no activity of a room. A room is lit only through the tool of the site it opens to, from the list `sections` of the one public
// reader, which holds a section only above the floor of traffic_intelligence_law (10 events and 5 visitors). The light has no figure and no strength, and the words name the tool.
import { pulseUsable } from "../../lib/researchPulse2029.js";
export const HALL_TOOLS = Object.freeze({ gematria: { section: "calculator", words: "פעילות במחשבון ביממה האחרונה" }, cipher: { section: "els", words: "פעילות בצופן ביממה האחרונה" } });
/** `pulse` is the answer for 24 hours. An answer of another window, or an old one, lights nothing. */
export function hallLights(pulse, now = Date.now()) {
  if (!pulseUsable(pulse) || pulse.hours !== 24 || !Array.isArray(pulse.sections) || !(Math.abs(now - Date.parse(pulse.to)) <= 3 * 3600000)) return {};
  return Object.fromEntries(Object.entries(HALL_TOOLS).filter(([, t]) => pulse.sections.some(x => x?.section === t.section && x.views > 0)).map(([room, t]) => [room, t.words]));
}
