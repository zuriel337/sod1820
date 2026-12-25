// The material of a researcher's hall is the page's own (tree/contributorMaterial2029.js); only the light of each direction is added here.
import { contributorMaterial2029 } from "../tree/contributorMaterial2029.js";
export { cleanWords, kindLabel } from "../tree/contributorMaterial2029.js";
export const hallModel2029 = (view) => ({ ...contributorMaterial2029(view), tone: hallTone(view.identity?.id || view.profile.name) });
// Each researcher's own light inside the one royal language: a steady choice among the palette's existing roles, from the identity itself. It carries no rank or meaning.
export const HALL_TONES = Object.freeze(["sapphire", "violet", "teal", "amber", "rose"]);
export function hallTone(identity) { let sum = 0; for (const char of String(identity)) sum = (sum * 31 + char.codePointAt(0)) >>> 0; return HALL_TONES[sum % HALL_TONES.length]; }
