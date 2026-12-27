// What every room of the palace inherits (ZURIEL 27.12.2026, journal d1138a4b): the one "מה זה?" beside its name, and the one waiting line for whatever is
// still arriving. The build draws every real room (render-room-openings.mjs) and asks here, so a new room without them stops the build, whoever wrote it.
// A room that is not there yet stands in a list with the reason. The lists may only get shorter.
import { readFileSync } from "node:fs";

export const WITHOUT_HELP = Object.freeze({
  world: "its own guide in the opening; the World is paused (72a77fa9)",
  reality: "part of the World, paused with it",
  heichal: "the approved entrance (e0926fe2) stays as it is; inside, every lab has the mark",
  calculator: "the community calculator: the seat beside its name is still to be added",
  researchers: "still to be added", contact: "still to be added", broadcasts: "still to be added", timeline: "still to be added", findings: "still to be added", number: "still to be added",
});
export const OWN_WAITING = Object.freeze({
  code: "the cipher's own meter (els29-op-meter), in the track of the cipher",
  gallery: "the river of pictures says it on its own ground",
});

const WAITS = /^(?:טוענ?ים?|טוען|פותח(?:ים)?|מחפש(?:ים)?|קורא(?:ים)?|מכינ?ים?|מכין|בודקי?ם?|בודק)\s[^…]{2,60}…/;
const CANONICAL = ".waiting-line, .sod-canonical-progress, .sod29-living-header-stack, .sod29-ticker, [hidden], [aria-hidden=\"true\"]";
const rooms = () => { const words = readFileSync(new URL("../../src/components/RoomHelp.jsx", import.meta.url), "utf8").match(/ROOM_HELP = Object\.freeze\(\{([\s\S]*?)\n\}\)/)[1]; return new Set([...words.matchAll(/^ {2}"?([a-z-]+)"?: \[/gm)].map(match => match[1])); };

/** The problems of one drawn room, in words. An empty list: the room inherits what every room does. */
export function roomStandards(name, tree, { withoutHelp = WITHOUT_HELP, ownWaiting = OWN_WAITING, words = rooms() } = {}) {
  const problems = [], seats = [...tree.querySelectorAll("[data-room-help]")];
  if (!seats.length && !withoutHelp[name]) problems.push(`room_without_help:${name}: wrap its name in <RoomTitle help="${name}"> and give it two lines in ROOM_HELP (src/components/RoomHelp.jsx)`);
  if (seats.length && withoutHelp[name]) problems.push(`room_reason_no_longer_true:${name}: take it off WITHOUT_HELP`);
  if (seats.length > 1) problems.push(`room_help_twice:${name}`);
  for (const seat of seats) {
    const said = seat.getAttribute("data-room-help");
    if (said !== "true" && !words.has(said)) problems.push(`room_help_without_words:${name}:${said}`);
    if (!seat.closest(".room-title")?.querySelector("h1")) problems.push(`room_help_away_from_the_name:${name}`);
  }
  const own = [...tree.querySelectorAll("p, div, span, small, strong")].filter(node => !node.closest(CANONICAL)
    && WAITS.test([...node.childNodes].filter(child => child.nodeType === 3).map(child => child.data).join("").trim()));
  if (own.length && !ownWaiting[name]) problems.push(`room_own_waiting_words:${name}:${own[0].textContent.trim().slice(0, 60)}: use <WaitingLine> (src/components/WaitingLine.jsx)`);
  if (!own.length && ownWaiting[name]) problems.push(`room_reason_no_longer_true:${name}: take it off OWN_WAITING`);
  return problems;
}
