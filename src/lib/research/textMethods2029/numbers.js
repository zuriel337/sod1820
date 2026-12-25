// Reading the numbers that the text writes in words. The first reader (numbersIn in model.js) stays as it was, with its results; this one was built
// for the third study because the second study ended with the remark that the reading of numbers is its weakest definition.
// What it does that the first one did not: "מאת" is a hundred only before a counted thing ("מאת ככר") and not when it means "from"; "שנים" after a
// number is "years"; a class that comes twice closes the number ("שבעה שבעה" is seven and seven, not fourteen); names that hold a number word
// ("באר שבע", "קרית ארבע") and cloth ("תולעת שני", "שש משזר") are not numbers; "אלף אלפים", "רבוא", "רבאות" are read.
const UNIT = { אחד: 1, אחת: 1, שנים: 2, שני: 2, שתים: 2, שתי: 2, שלשה: 3, שלש: 3, שלשת: 3, שלושה: 3, שלוש: 3, שלושת: 3, ארבעה: 4, ארבע: 4, ארבעת: 4, חמשה: 5, חמש: 5, חמשת: 5, חמישה: 5, ששה: 6, שש: 6, ששת: 6, שבעה: 7, שבע: 7, שבעת: 7, שמנה: 8, שמונה: 8, שמנת: 8, שמונת: 8, תשעה: 9, תשע: 9, תשעת: 9 };
const TEN = { עשרים: 20, שלשים: 30, שלושים: 30, ארבעים: 40, חמשים: 50, חמישים: 50, ששים: 60, שישים: 60, שבעים: 70, שמנים: 80, שמונים: 80, תשעים: 90 };
const TEEN = new Set(["עשר", "עשרה"]), MYRIAD = new Set(["רבוא", "רבא", "רבבה", "רבאות", "רבבות", "רבו", "רבות"]), THOUSAND = new Set(["אלף", "אלפים"]);
const COUNTED = /^(אלף|שנה|שנים|ככר|אדנים|אדני|שקל|קשיטה)$/;
/** Words before which a number word is part of a name, and words that make it cloth. */
const NAMED = new Set(["באר", "ובאר", "מבאר", "בבאר", "קרית", "וקרית", "בקרית", "מקרית", "בת", "תולעת", "ותולעת", "בתולעת", "כתנת", "כתנות", "ובכתנת"]), CLOTH = new Set(["משזר", "ורקם"]);
const HUNDRED = new Set(["מאה", "מאת", "מאתים", "מאתיים"]), bare = w => w.replace(/^ו(?=[א-ת]{2,})/, ""), known = w => w in UNIT || w in TEN || TEEN.has(w) || HUNDRED.has(w) || THOUSAND.has(w) || MYRIAD.has(w) || w === "מאות" || w === "עשרת" || w === "עשתי";
// The number word that stands at a place: as written, without "and", and without "to", "in", "like" or "the" when another number word follows or it is a
// large one ("לשש מאות אלף", "האלף").
function at(words, i) {
  const w = words[i] || ""; if (w in UNIT || w in TEN) return w; const b = bare(w); if (known(b)) return b;
  const c = b.replace(/^[לבכה]/, ""); return c !== b && known(c) && (/^ה/.test(b) ? c === "אלף" || c === "מאות" : !/^(שנים|שני|אחד|אחת)$/.test(c) && known(bare(words[i + 1] || "").replace(/^ה/, ""))) ? c : b;
}
// One part of a number: units, tens and hundreds, each at most once, in the order the text likes. Returns [value, the place after it, the unit that
// stands last, if a unit does]: before the plural "אלפים" only that unit is multiplied ("חמש מאות וארבעת אלפים" is 4,500).
function group(words, i) {
  let h = 0, t = 0, u = 0, k = i, tail = 0;
  for (; k < words.length; k++) {
    const w = at(words, k), next = bare(words[k + 1] || "");
    if (tail && !/^ו/.test(words[k])) break;                                                                  // "קערת כסף אחת שלשים ומאה": one bowl, 130
    if (UNIT[w] > 2 && (next === "מאות" || next === "המאות" || (words[k + 1] === "מאת" && COUNTED.test(bare(words[k + 2] || ""))))) { if (h) break; h = UNIT[w] * 100; tail = 0; k++; continue; }
    if (HUNDRED.has(w)) { if (h || (w === "מאת" && !COUNTED.test(next))) break; h = /^מאתי?ים$/.test(w) ? 200 : 100; tail = 0; continue; }
    if (w === "עשתי") { if (u || t || !TEEN.has(next)) break; u = 1; t = 10; tail = 0; k++; continue; }
    if (TEEN.has(w) || w === "עשרת") { if (t) break; t = 10; tail = u ? 0 : 10; continue; }
    if (w in TEN) { if (t) break; t = TEN[w]; tail = 0; continue; }
    if (w in UNIT) { if (u || (words[k] === "שנים" && k > i && !TEEN.has(next) && !(next in TEN)) || (w === "שש" && CLOTH.has(words[k + 1] || ""))) break; u = UNIT[w]; tail = u; if (TEEN.has(next) && !t) { t = 10; tail = 0; k++; } continue; }
    break;
  }
  return [h + t + u, k, tail];
}
/** Every number of a verse: its value, the words that write it (from, up to and not including to), and the word after it. */
export function readNumbers(words) {
  const out = []; let i = 0;
  while (i < words.length) {
    if ((NAMED.has(words[i - 1] || "") && at(words, i) in UNIT) || (words[i] === "שנים" && out.at(-1)?.to === i)) { i++; continue; }
    let sum = 0, last = Infinity, k = i;
    for (;;) {
      const [value, after, tail] = group(words, k), raw = words[after] || "", w = at(words, after), joined = raw !== w && /^ו/.test(raw); let part = value, end = after, more = false;
      if (THOUSAND.has(w)) {
        end++; more = true; const one = w === "אלף" ? 1000 : 2000;
        if (w === "אלף" && bare(words[end] || "") === "אלפים") { part = (value || 1) * 1e6; end++; }
        else if (value && joined) { sum += value + one; k = end; break; }                                    // "חמשה וששים ושלש מאות ואלף": the small part first
        else if (value && w === "אלפים" && tail && tail !== value) { sum += value - tail + tail * 1000; k = end; break; }
        else part = value ? value * 1000 : one;
      } else if (value && MYRIAD.has(w)) { part = value * 10000; end++; more = true; }
      if (!part || part >= last) break; sum += part; last = part; k = end; if (!more) break;
    }
    if (sum) { out.push({ value: sum, from: i, to: k, of: words[k] || "", words: words.slice(i, k) }); i = k; } else i++;
  }
  return out;
}
/** Number words, each with its value in place: used to ask which single written word would close a gap. */
export const LEXICON = Object.freeze([...Object.keys(UNIT), ...Object.keys(TEN), "עשר", "עשרה", "עשרת", "מאה", "מאתים", "מאות", "אלף", "אלפים"]);
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }, fold = s => s.replace(/[ךםןףץ]/g, c => FINAL[c]);
/** One letter apart: added, dropped or exchanged. */
export function oneLetter(a, b) {
  a = fold(a); b = fold(b); if (a === b || Math.abs(a.length - b.length) > 1) return false; if (a.length > b.length) [a, b] = [b, a];
  let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.slice(i) === b.slice(i + 1);
}
