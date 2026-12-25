// The author's letter tables, one address for each row: p38-mem is the table of mem, p38-mem-13 its thirteenth portion (שמות), p42-yod-eicha one
// Megillah. The page number is the page of the scan on which the table of that letter opens. The same rule names the row in the page, in a link and
// in a station of a journey.
export const LETTER_SLUGS = Object.freeze({ א: "alef", ב: "bet", ג: "gimel", ד: "dalet", ה: "he", ו: "vav", ז: "zayin", ח: "chet", ט: "tet", י: "yod", כ: "kaf", ך: "kaf-sofit", ל: "lamed", מ: "mem", ם: "mem-sofit", נ: "nun", ן: "nun-sofit", ס: "samech", ע: "ayin", פ: "pe", ף: "pe-sofit", צ: "tsadi", ץ: "tsadi-sofit", ק: "qof", ר: "resh", "שׁ": "shin", "שׂ": "sin", ת: "tav" });
export const tableId = (page, form) => `p${page}-${LETTER_SLUGS[form]}`;
export const cellId = (page, form, key) => `${tableId(page, form)}-${key}`;
/** Which table an address opens: p38-mem and p38-mem-13 both open mem. A final letter is not taken for the regular one. */
export const tableOfHash = (id, tables = []) => tables.filter(table => id === table.id || id.startsWith(`${table.id}-`)).sort((a, b) => b.id.length - a.id.length)[0] || null;
export const letterName = form => (/^[ךםןףץ]$/.test(form) ? `${form} הסופית` : `${form}׳`);
