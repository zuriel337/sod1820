#!/usr/bin/env node
// Real content for the six gate studies, computed from the sources the museum already reads. --check compares without writing.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openTorah } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { getBookReaderManifest } from "../../../src/data/bookReader2029.js";
import { LIBRARY_SHELVES } from "../../../src/data/royalLibrary2029.js";
const at = p => fileURLToPath(new URL(`../../../${p}`, import.meta.url)), out = at("src/components/books2029/royal/walk/walk.data.json");
const room = openTorah(readFileSync(at("public/book-data/ahavat-torah.torah-words.txt"), "utf8"), JSON.parse(readFileSync(at("public/book-data/ahavat-torah.census.json"), "utf8")));
// The Song at the Sea as scribes set it: thirty lines, half-brick over whole brick. The words must equal the text, word for word.
const SONG = `אז ישיר משה ובני ישראל את השירה הזאת ליהוה ויאמרו
לאמר|אשירה ליהוה כי גאה גאה|סוס
ורכבו רמה בים|עזי וזמרת יה ויהי לי
לישועה|זה אלי ואנוהו|אלהי
אבי וארממנהו|יהוה איש מלחמה יהוה
שמו|מרכבת פרעה וחילו ירה בים|ומבחר
שלשיו טבעו בים סוף|תהמת יכסימו ירדו במצולת כמו
אבן|ימינך יהוה נאדרי בכח|ימינך
יהוה תרעץ אויב|וברב גאונך תהרס
קמיך|תשלח חרנך יאכלמו כקש|וברוח
אפיך נערמו מים|נצבו כמו נד
נזלים|קפאו תהמת בלב ים|אמר
אויב ארדף אשיג|אחלק שלל תמלאמו
נפשי|אריק חרבי תורישמו ידי|נשפת
ברוחך כסמו ים|צללו כעופרת במים
אדירים|מי כמכה באלם יהוה|מי
כמכה נאדר בקדש|נורא תהלת עשה
פלא|נטית ימינך תבלעמו ארץ|נחית
בחסדך עם זו גאלת|נהלת בעזך אל נוה
קדשך|שמעו עמים ירגזון|חיל
אחז ישבי פלשת|אז נבהלו אלופי
אדום|אילי מואב יאחזמו רעד|נמגו
כל ישבי כנען|תפל עליהם אימתה
ופחד|בגדל זרועך ידמו כאבן|עד
יעבר עמך יהוה|עד יעבר עם זו
קנית|תבאמו ותטעמו בהר נחלתך|מכון
לשבתך פעלת יהוה|מקדש אדני כוננו
ידיך|יהוה ימלך לעלם ועד|כי
בא סוס פרעה ברכבו ובפרשיו בים|וישב יהוה עלהם
את מי הים|ובני ישראל הלכו ביבשה בתוך הים`.split("\n").map(line => line.split("|"));
const verse = (b, c, v) => room.refs.findIndex(r => r[0] === b && r[1] === c && r[2] === v), song = [];
for (let v = verse(1, 15, 1); v <= verse(1, 15, 19); v++) song.push(...room.verses[v]);
if (SONG.flat().join(" ") !== song.join(" ")) throw new Error("song_text");
// 231 gates: every pair of the 22 letters, and how often the two stand side by side inside a word of the Torah, in either order.
const BASE = "אבגדהוזחטיכלמנסעפצקרשת", fold = c => BASE.indexOf({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }[c] || c);
const gates = Array(231).fill(0), slot = (a, b) => { const [i, j] = a < b ? [a, b] : [b, a]; return i * 21 - i * (i - 1) / 2 + j - i - 1; };
let doubles = 0, pairs = 0;
for (const words of room.verses) for (const word of words) for (let i = 1; i < word.length; i++) { const a = fold(word[i - 1]), b = fold(word[i]); pairs++; if (a === b) doubles++; else gates[slot(a, b)]++; }
const books = LIBRARY_SHELVES.flatMap(s => s.books).map(slug => { const m = getBookReaderManifest(slug); return { slug, title: m.title, pages: m.pdfPages }; });
// The shin of page 40: the author's number for each portion, what the text holds, and the cell his own sums correct.
const f = room.forms.indexOf("שׁ"), shin = room.parashot.map(p => p.counts[f]);
const data = { version: 1, song: SONG, base: BASE, gates, doubles, pairs, books,
  parashot: room.parashot.map(p => ({ name: p.name, book: p.book, letters: p.letters, names: p.names })), shin,
  namesByBook: [0, 1, 2, 3, 4].map(b => room.parashot.filter(p => p.book === b).reduce((n, p) => n + p.names, 0)) };
const text = `${JSON.stringify(data)}\n`;
if (process.argv.includes("--check")) { if (readFileSync(out, "utf8") !== text) { console.error("gates.data.json is stale"); process.exit(1); } console.log("gates data fresh"); }
else { writeFileSync(out, text); console.log(out, text.length, { doubles, pairs, max: Math.max(...gates), empty: gates.filter(n => !n).length, names: data.namesByBook, pages: books.reduce((n, b) => n + b.pages, 0) }); }
