// Canonical material given to an AI reading: verses copied from tanach_verses (never from the model's memory) and the method of each equal phrase.
// The model cites a verse by its mark ({א}); the server puts the exact text and its place in. Pure: no I/O. Any AI surface may use it (number page today).
const RV_MARKS = ["א", "ב", "ג", "ד", "ה"];
const RV_HEB = (v) => String(v ?? "").replace(/[^\u05D0-\u05EA ]+/g, " ").replace(/\s+/g, " ").trim();
// The verse text lost the maqaf of the source, so some words arrive glued ("אתהנחל"). A verse that may carry one is not quoted: skipping a good verse costs
// little, showing a broken one does not. Remove when the source text is repaired.
// Also with a leading ו ("וכלהערבה") and before a definite article ("אלההר"); "אלהים" and its forms are one word.
const RV_GLUED = /(?:^| )(?!ו?אלהי)ו?(?:את|כל|על|לא|אל|מן|בן)(?:[א-ת]{4,}|ה[א-ת]{2,})(?= |$)/u;
// The source rows end a section with its mark (ס or פ), and their stored value counts that letter. The mark is not part of the verse: drop it from the
// text and from the value. Remove when the source values are repaired.
const RV_SECTION = { "ס": 60, "פ": 80 };
const rvClean = (row) => {
  const mark = / ([ספ])$/u.exec(row.text)?.[1];
  return mark ? { ...row, text: row.text.slice(0, -2), ragil: row.ragil - RV_SECTION[mark] } : row;
};
const RV_NUM = [[400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"], [90, "צ"], [80, "פ"], [70, "ע"], [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"],
  [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"], [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"]];
export function hebrewNumeral(n) {
  let left = Math.max(0, Math.trunc(Number(n) || 0)), out = "";
  while (left > 0) {
    if (left === 15) { out += "טו"; break; }
    if (left === 16) { out += "טז"; break; }
    const [value, letter] = RV_NUM.find(([v]) => v <= left);
    out += letter; left -= value;
  }
  return out;
}

// The one bounded read: verses that hold one of the phrases as written, or whose own value is the number. PostgREST `or` filter; letters and spaces only.
export function verseFilter(phrases, root) {
  const parts = [...new Set((phrases || []).map(RV_HEB).filter((p) => p.includes(" ")))].slice(0, 12).map((p) => `text.like."*${p}*"`);
  if (Number.isSafeInteger(root) && root > 0) parts.push(`ragil.eq.${root}`, ...Object.values(RV_SECTION).map((extra) => `ragil.eq.${root + extra}`));
  return parts.length ? `(${parts.join(",")})` : "";
}

// A single word sits in many verses and any choice among them is arbitrary, so only a phrase of two words or more brings a verse.
// Per such phrase, the shortest quotable verse that holds it as whole words; then verses whose value is the number. Never more than `max` and `maxChars`.
export function pickReadingVerses(rows, { phrases = [], root = 0, max = 3, maxChars = 420, wholeValue = true } = {}) {
  const usable = (Array.isArray(rows) ? rows : []).filter((v) => v?.text && v?.book && !RV_GLUED.test(v.text)).map(rvClean).sort((a, b) => a.text.length - b.text.length);
  const picked = [];
  let chars = 0;
  const take = (verse, why) => {
    if (!verse || picked.length >= Math.min(max, RV_MARKS.length) || picked.some((p) => p.text === verse.text) || chars + verse.text.length > maxChars) return;
    chars += verse.text.length;
    picked.push({ mark: RV_MARKS[picked.length], ref: `${verse.book} ${hebrewNumeral(verse.chapter)}, ${hebrewNumeral(verse.verse)}`, text: verse.text, why });
  };
  for (const phrase of (phrases || []).map(RV_HEB).filter((p) => p.includes(" "))) take(usable.find((v) => ` ${v.text} `.includes(` ${phrase} `)), `יש בו ״${phrase}״`);
  for (const verse of wholeValue ? usable.filter((v) => v.ragil === root).slice(0, 2) : []) take(verse, `ערך הפסוק כולו הוא ${root}`);
  return picked;
}

export function versesBlock(verses) {
  if (!verses?.length) return "\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.";
  return "\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n" +
    verses.map((v) => `{${v.mark}} ${v.ref} (${v.why}): ${v.text}`).join("\n");
}

export function insertVerses(text, verses) {
  return String(text ?? "").replace(/[״"“]?\{([א-ה])\}[״"”]?/g, (all, mark) => {
    const verse = verses?.find((v) => v.mark === mark);
    return verse ? `״${verse.text}״ (${verse.ref})` : "";
  });
}

// The page sends equal phrases of every method without saying which. Label each with its method, the plain value first, so the reading never presents a
// phrase of another method as equal in the plain one. `rows`: fn_number_lookup rows (phrase, method). A phrase it does not know stays as it is.
export function labelPhrases(phrases, rows) {
  const methods = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.phrase || !row?.method) continue;
    methods.set(row.phrase, [...(methods.get(row.phrase) || []), row.method]);
  }
  const plain = (p) => !methods.has(p) || methods.get(p).includes("רגיל");
  return [...(phrases || []).filter(plain), ...(phrases || []).filter((p) => !plain(p)).map((p) => `${p} (בשיטת ${methods.get(p)[0]})`)];
}
