// The privacy choice is held from the typing, not read at the moment of sending (package י13): private research at any moment in between
// keeps the word and its number out of the search log and the trends. Loaded only with the screens that search; privacy.js stays as it is.
import { isAnon, onAnonChange } from "./privacy.js";

let turns = 0; // how many times private research was switched on
onAnonChange(on => { if (on) turns += 1; });

export const privacyStamp = () => (isAnon() ? -1 : turns);
export const stayedPublic = stamp => stamp === turns && !isAnon();

// One per search field. The stamp is taken when a word starts and is kept while it is being edited, so a word typed partly in private
// stays private. A new word is a cleared field, an explicit pick, or text that shares neither the first nor the last letter, and where no
// word of two letters or more of either is found in the other; in doubt the word stays as it was. A field given a word it did not see typed
// (a return to the page) holds it as private.
// Only letters and digits are compared: a paste may drop, add or move any separator, nikud or invisible mark, so words are looked for in the
// other text written as one run. Final letters count as their regular forms, since a suffix turns one into the other.
const words = t => t.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[ךםןףץ]/g, c => String.fromCharCode(c.charCodeAt(0) + 1)).match(/[\p{L}\p{N}]+/gu) || [];
const another = (next, last) => {
  const x = words(next), y = words(last), a = x.join(""), b = y.join("");
  const within = (list, run) => list.some(word => word.length > 1 && run.includes(word));
  return a[0] !== b[0] && a.at(-1) !== b.at(-1) && !a.includes(b) && !b.includes(a) && !within(x, b) && !within(y, a);
};
// The page is rebuilt when the account becomes known, and the words typed before that return whole to an empty field (keepTyping2029.js): they
// come back with the choice they were typed under.
let recent = ["", undefined];
export function draftPrivacy(brought = "") {
  let text = String(brought ?? "").trim(), stamp = text ? -1 : undefined;
  return {
    type(next) {
      const t = String(next ?? "").trim();
      if (t && !text && t === recent[0]) stamp = recent[1];
      else if (!text || !t || another(t, text)) stamp = privacyStamp();
      if (t || text) recent = [t, stamp];
      text = t;
    },
    submit(next) { text = String(next ?? "").trim(); stamp = privacyStamp(); recent = [text, stamp]; },
    get stamp() { return stamp; },
  };
}
