// The privacy choice is held from the typing, not read at the moment of sending (package י13): private research at any moment in between
// keeps the word and its number out of the search log and the trends. Loaded only with the screens that search; privacy.js stays as it is.
import { isAnon, onAnonChange } from "./privacy.js";

let turns = 0; // how many times private research was switched on
onAnonChange(on => { if (on) turns += 1; });

export const privacyStamp = () => (isAnon() ? -1 : turns);
export const stayedPublic = stamp => stamp === turns && !isAnon();

// One per search field. The stamp is taken when a word starts and is kept while it is being edited, so a word typed partly in private
// stays private. A new word is a cleared field, an explicit pick, or text that shares neither the first nor the last letter, neither
// contains the other and no word of two letters or more is in both; in doubt the word stays as it was. A field given a word it did not
// see typed (a return to the page) holds it as private.
// Compared without nikud, punctuation or extra spaces, and with final letters as their regular forms, since a suffix turns one into the other.
const plain = t => t.replace(/[\p{P}\s]+/gu, " ").replace(/\p{M}/gu, "").replace(/[ךםןףץ]/g, c => String.fromCharCode(c.charCodeAt(0) + 1)).trim();
const another = (next, last) => {
  const a = plain(next), b = plain(last), words = b.split(" ");
  return a[0] !== b[0] && a.at(-1) !== b.at(-1) && !a.includes(b) && !b.includes(a) && !a.split(" ").some(word => word.length > 1 && words.includes(word));
};
export function draftPrivacy(brought = "") {
  let text = String(brought ?? "").trim(), stamp = text ? -1 : undefined;
  return {
    type(next) { const t = String(next ?? "").trim(); if (!text || !t || another(t, text)) stamp = privacyStamp(); text = t; },
    submit(next) { text = String(next ?? "").trim(); stamp = privacyStamp(); },
    get stamp() { return stamp; },
  };
}
