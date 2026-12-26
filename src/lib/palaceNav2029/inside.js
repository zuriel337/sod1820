// What stands inside the rooms with long lists, read from the lists the rooms themselves draw. Loaded only in such a room, or when the small menu or the palace opens.
import { AHAVAT_PARTS, ahavatPartHref, isPortion } from "../../data/ahavatParts2029.js";
import { METHODS } from "../research/textMethods2029/study.js";
import { openSpaces } from "../../components/heichal/methods/spaces.js";
const LAB = "/heichal?lab=methods";
export function inside(room, flags) {
  if (room.id === "methods") return [["walk", "כמסע", `${LAB}&v=walk&walk=0`, "journey"], ...openSpaces(flags).filter(s => !["methods", "cipher"].includes(s.id)).map(s => [s.id, s.title, `${LAB}&v=one&in=${s.id}`]), ["palace", "929 החלונות", `${LAB}&v=palace`], ["findings", "מה נמצא", `${LAB}&v=findings`]];
  if (room.id === "trials") return METHODS.map(m => [m.id, m.title, `${LAB}&v=cards&m=${m.id}`]);
  if (room.id === "/book/ahavat-torah") return AHAVAT_PARTS.map(p => [p.id, isPortion(p) ? p.title : p.short || p.title, ahavatPartHref(p.id)]);
  return null;
}
