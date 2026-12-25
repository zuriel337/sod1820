// The texts of the second study: the Tanakh by chapters (the Torah of the reading room, the Prophets and Writings of build-texts.mjs) and one new
// text, the Mishnah (ed. Romm, Vilna 1913, public domain, read from www.sefaria.org on 24.12.2026). Nothing here is served by the site.
//   node scripts/royal-books/methods/corpus.mjs --mishnah <folder with tractate files>    rebuild mishnah-romm-1913.txt.gz
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { ALPHABET, openTorah } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { NAKH, encode, nakhText } from "./build-texts.mjs";
const here = name => fileURLToPath(new URL(name, import.meta.url)), read = name => readFileSync(here(`../../../public/book-data/${name}`), "utf8");
export const TORAH = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
export const WRITINGS = ["תהלים", "משלי", "איוב", "שיר השירים", "רות", "איכה", "קהלת", "אסתר", "דניאל", "עזרא", "נחמיה", "דברי הימים א", "דברי הימים ב"];
export const decode = word => [...word].map(c => ALPHABET[c.charCodeAt(0) - 97]).join("");
/** Which reading of the Prophets and Writings a run stands on: the canonical text, or (only when it is asked for by name) the same words without marks and doubled readings. */
export const READING = process.env.METHODS_READING === "clean" ? "clean" : "canonical";
const plain = text => text.replace(/<[^>]*>/g, " ").replace(/[֑-ׇ]/g, "").replace(/[^א-ת]+/g, " ").trim().split(" ").filter(Boolean);
let kept;
// A book is { title, set, chapters: [[words of a verse], …][] }.
export function books() {
  if (kept) return kept;
  const room = openTorah(read("ahavat-torah.torah-words.txt"), JSON.parse(read("ahavat-torah.census.json"))), list = TORAH.map(title => ({ title, set: "A", chapters: [] }));
  room.verses.forEach((words, v) => { const [b, c] = room.refs[v]; (list[b].chapters[c - 1] ??= []).push(words); });
  for (const title of NAKH) { const { chapters, verses, aside } = nakhText(title, READING); let at = 0; list.push({ title, set: WRITINGS.includes(title) ? "B" : "A", chapters: chapters.map(n => verses.slice(at, at += n)), aside }); }
  const pack = gunzipSync(readFileSync(here("mishnah-romm-1913.txt.gz"))).toString("utf8");
  for (const part of pack.split("\n\n\n")) { const [title, ...rest] = part.split("\n\n"); list.push({ title, set: "C", chapters: rest.map(ch => ch.split("\n").map(line => line.split(" ").map(decode))) }); }
  return kept = list;
}
export const inSet = set => books().filter(b => set.includes(b.set));
if (process.argv[2] === "--mishnah") {
  const order = "Berakhot Peah Demai Kilayim Sheviit Terumot Maasrot Maaser_Sheni Challah Orlah Bikkurim Shabbat Eruvin Pesachim Shekalim Yoma Sukkah Beitzah Rosh_Hashanah Taanit Megillah Moed_Katan Chagigah Yevamot Ketubot Nedarim Nazir Sotah Gittin Kiddushin Bava_Kamma Bava_Metzia Bava_Batra Sanhedrin Makkot Shevuot Eduyot Avodah_Zarah Avot Horayot Zevachim Menachot Chullin Bekhorot Arakhin Temurah Keritot Meilah Tamid Middot Kinnim Kelim Oholot Negaim Parah Tahorot Mikvaot Niddah Makhshirin Zavim Tevul_Yom Yadayim Oktzin".split(" ");
  const text = order.map(name => { const f = JSON.parse(readFileSync(`${process.argv[3]}/${name}.json`, "utf8")); return [plain(f.he).join(" ").replace(/^משנה /, ""), ...f.text.map(ch => ch.map(m => plain(m).map(encode).join(" ")).filter(Boolean).join("\n"))].join("\n\n"); }).join("\n\n\n");
  writeFileSync(here("mishnah-romm-1913.txt.gz"), gzipSync(text, { level: 9 })); console.log("written", text.length);
}
