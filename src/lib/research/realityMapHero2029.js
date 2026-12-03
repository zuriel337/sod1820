// The opening (Hero) of a reality-map Post (ZURIEL 3.12.2026 round 6; Design V2 §10 Hero projection; §14.14).
//
// A projection of the existing Post header, not a new system, store or media owner (V2 §10). It decides only HOW the one existing header is drawn, from facts the Post
// already carries: its live title and whether it has a cover that is its own (not a duplicate of the body's video or image). It changes no stored word, number, date or
// credit, computes nothing, and consumes no new media. The title, date and credit stay live text; the large numeral/letters are decorative CSS content, not a second copy.
//
//   numeric      the title names a number (14, 1,400, 631, 1073): the number is the focal identity, drawn large behind the title
//   letters      the title names a Hebrew letter-number (תשפ״ז, תש״פ): the letters are the focal identity
//   media        the Post has its own cover: the one cover figure becomes the opening (no second copy)
//   typographic  none of the above: the live title itself, large, with a quiet light
//
// Size varies with the content: a short number is larger than a long one, a short title is larger than a long one.

const HEBREW_NUMBER = /(?<![א-ת])[א-ת]{1,3}["״׳'][א-ת](?![א-ת])|(?<![א-ת])[א-ת]{1,2}׳(?![א-ת])/u;
const DIGITS = /(?<![\d,.])(?:\d{1,3}(?:,\d{3})+|\d{2,})(?!\d|,\d)/u;

export const HERO_KINDS_2029 = Object.freeze(["numeric", "letters", "media", "typographic"]);

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

// size 1 (largest) .. 3: by how much room the focal text needs
function scaleFor(kind, focal, title) {
  if (kind === "numeric" || kind === "letters") {
    const length = String(focal).replace(/[,״"׳']/g, "").length;
    return length <= 2 ? "l" : length <= 4 ? "m" : "s";
  }
  const words = clean(title).split(" ").filter(Boolean).length;
  return words <= 3 ? "l" : words <= 7 ? "m" : "s";
}

export function realityMapHeroFor({ title = "", hasCover = false } = {}) {
  const text = clean(title);
  const number = text.match(DIGITS)?.[0] || null;
  if (number) return { kind: "numeric", focal: number, scale: scaleFor("numeric", number, text) };
  const letters = text.match(HEBREW_NUMBER)?.[0] || null;
  if (letters) return { kind: "letters", focal: letters, scale: scaleFor("letters", letters, text) };
  if (hasCover) return { kind: "media", focal: null, scale: scaleFor("media", null, text) };
  return { kind: "typographic", focal: null, scale: scaleFor("typographic", null, text) };
}
