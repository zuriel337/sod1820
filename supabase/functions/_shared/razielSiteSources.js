// What the site already holds about a topic asked without a number. Two existing owners are read:
// the public structure of the crossings room, and the public post search the chat already uses
// (chat_search_facts — published posts only, the same rows a guest may read). Nothing is stored here.
import { neutralizeOwnerAttribution } from "./razielAttribution.js";
import { calcGem } from "../../../src/lib/gematriaCore.js";
import {
  BIRKAT_POST, BIRKAT_ROWS, BIRKAT_SPATIAL_ID, BIRKAT_STONES, FRAME, HEART, sumOf,
} from "../../../src/lib/research/birkatKohanim2029.js";

const plain = (value) => String(value ?? "").normalize("NFKC").replace(/[\u0591-\u05c7"'״׳]/gu, "").replace(/\s+/gu, " ").trim();

export function razielRegisteredStructureFacts(question) {
  if (!/ברכת\s+ה?כהנים/u.test(plain(question))) return "";
  return "\n\nמבנה רשום באתר (מזהה " + BIRKAT_SPATIAL_ID + ", דף: " + BIRKAT_POST + "):\n"
    + `ברכת כהנים (במדבר ו׳ כד–כו), ${BIRKAT_STONES.length} מילים. בתצוגת האתר הן מסודרות בחמש שורות (מילה אחת עד ${BIRKAT_ROWS.length} מילים בשורה). `
    + `בחישוב רגיל: ${FRAME.length} המילים שבהיקף = ${sumOf(FRAME)}, ${HEART.length} המילים שבפנים = ${sumOf(HEART)}, יחד ${sumOf(BIRKAT_STONES)}. `
    + `שם הנושא «ברכת כהנים» עצמו = ${calcGem("ברכת כהנים")}.\n`
    + "הסידור לשורות, להיקף ולפנים הוא תצוגה של האתר ואינו נוסח המקרא; אין להציג אותו כנוסח.";
}

// A post counts only when every word of one named subject stands in its line, so a shared word
// ("כהנים") does not bring in an unrelated post.
function namesSubject(line, subjects) {
  const text = plain(line);
  return subjects.some((subject) => {
    const words = plain(subject).split(" ").filter((word) => word.length >= 3);
    return words.length > 0 && words.every((word) => text.includes(word));
  });
}

export async function razielPublicPostFacts(subjects, rpc) {
  const named = (Array.isArray(subjects) ? subjects : []).map((item) => String(item ?? "").trim())
    .filter((item) => item && item.length <= 60 && !/\d/u.test(item)).slice(0, 3);
  if (!named.length) return "";
  let found;
  try { found = await rpc("chat_search_facts", { p_query: named.join(" "), p_limit: 3 }); }
  catch { return ""; }
  if (typeof found !== "string") return "";
  const lines = found.split("\n").filter((line) => line.startsWith("• ") && namesSubject(line, named)).slice(0, 3);
  if (!lines.length) return "";
  return "\n\nפוסטים ציבוריים באתר בנושא (כל שורה: שם הפוסט ואחריו לשון הפוסט עצמו). כשאתה נשען על אחד מהם ציין את שמו כמקור; זו לשון הפוסט, לא עובדה מאומתת ולא נוסח מקרא:\n"
    + neutralizeOwnerAttribution(lines.join("\n")).slice(0, 1200);
}
