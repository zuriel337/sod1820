// 337 · הצופן שאליו תיעוד קשור. הקשר נקרא רק ממה שכתוב בתיעוד עצמו: הכתובת של הצופן, או אותו ביטוי ואותו דילוג במילים.
// הצופן נשאר הרשומה היחידה שלו בספריית הצפנים. כאן רק מוצאים אותו ומפנים למופע המדויק.
import { MATRIX_IMAGE_FIELDS } from "../elsMatrixImage.js";

const ADDRESS = /\/codes\/([^\s)"'<>?#,]+)/gu, SKIP = /דילוג(?:\s*(?:של|אותיות))?[^\p{L}\d]{0,4}(\d{1,3}(?:,\d{3})+|\d{2,6})(?!\d)/gu;
const FINAL = Object.freeze({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" });
const words = (value) => String(value || "").normalize("NFKD").replace(/[\u0591-\u05c7"״׳'\\]/gu, "").replace(/[ךםןףץ]/gu, (c) => FINAL[c]).split(/[^א-ת0-9]+/u).filter(Boolean);
const uniq = (list) => [...new Set(list)];
const slugOf = (raw) => { try { return decodeURIComponent(raw).replace(/[.:;]+$/u, ""); } catch { return raw; } };

/** מה בתיעוד מצביע על צופן. null = התיעוד אינו מזכיר צופן מסוים, ואז אין מה לחפש. */
export function cipherClue2029(text) {
  const raw = String(text || ""), slugs = uniq([...raw.matchAll(ADDRESS)].map((one) => slugOf(one[1])));
  const skips = slugs.length ? [] : uniq([...raw.matchAll(SKIP)].map((one) => Number(one[1].replaceAll(",", ""))));
  return slugs.length || skips.length ? { slugs, skips, text: raw } : null;
}

/** מספרים שנכתבו בתיעוד רק כדילוג של צופן. הם פרט של הצופן, ולא מספר שהתיעוד קשור אליו. */
export function skipNumbers2029(text) {
  const raw = String(text || ""), rest = raw.replace(SKIP, " ").replace(ADDRESS, " ").replace(/(?<=\d),(?=\d{3})/gu, "");
  return uniq([...raw.matchAll(SKIP)].map((one) => Number(one[1].replaceAll(",", "")))).filter((n) => !new RegExp(`(?<!\\d)${n}(?!\\d)`, "u").test(rest));
}

/** האם מילות החיפוש של הצופן כתובות בתיעוד, לפי הסדר ובסמיכות. אות שימוש אחת לפני מילה אינה משנה אותה. */
export function saysTerm2029(text, term) {
  const said = words(text), asked = words(term);
  if (!asked.length || asked.join("").length < 4) return false;
  const same = (word, want) => word === want || (word.length === want.length + 1 && "ובהלמשכ".includes(word[0]) && word.endsWith(want));
  return said.some((_, start) => { let at = start; return asked.every((want, i) => { const end = i ? at + 3 : at + 1; for (; at < end && at < said.length; at += 1) if (same(said[at], want)) { at += 1; return true; } return false; }); });
}

/** הצפנים שהתיעוד קשור אליהם מתוך מה שנקרא. שני מופעים שמורים של אותו ביטוי ואותו דילוג, בלי כתובת כתובה: אי אפשר לדעת איזה מהם, ולכן אין קישור. */
export function matchCiphers2029(clue, rows) {
  if (!clue) return [];
  if (clue.slugs.length) return clue.slugs.map((slug) => rows.find((row) => row.slug === slug)).filter(Boolean).map((row) => ({ row, by: "address" }));
  const found = rows.filter((row) => clue.skips.includes(Math.abs(row.skip_distance)) && saysTerm2029(clue.text, row.search_term));
  return found.filter((row) => found.filter((two) => two.skip_distance === row.skip_distance).length === 1).map((row) => ({ row, by: "words" }));
}

const FIELDS = `id,slug,title,search_term,skip_distance,direction,image_url,status,visibility,created_at,saved_shape:positions->>shapeUrl,saved_mini:positions->mediaVariants->>mini,saved_library:positions->mediaVariants->>library,${MATRIX_IMAGE_FIELDS}`;
const reads = new Map();
/** קריאה ציבורית אחת לכל רמז כתוב, ורק כשיש רמז כזה */
export function readRecordCiphers2029(client, clue) {
  if (!clue) return Promise.resolve([]);
  const key = JSON.stringify([clue.slugs, clue.skips]);
  if (!reads.has(key)) {
    const query = client.from("els_records").select(FIELDS).eq("status", "published").eq("visibility", "public");
    reads.set(key, (clue.slugs.length ? query.in("slug", clue.slugs.slice(0, 4)) : query.in("skip_distance", clue.skips.slice(0, 6))).limit(24)
      .then(({ data, error }) => { if (error) throw error; return data || []; }).catch((error) => { reads.delete(key); throw error; }));
  }
  return reads.get(key).then((rows) => matchCiphers2029(clue, rows));
}
/** לכתובת הקנונית של המופע השמור */
export const cipherHref2029 = (row) => `/codes/${encodeURIComponent(row.slug)}`;
