// The parts of אהבת תורה, each with an address of its own: /book/ahavat-torah/<id>. Titles and first pages follow the headings printed in the
// scan (docs/research-library/ahavat-torah/page-review.json); a portion for which the author printed no heading has no part. The content of a
// part is built from the reviewed explanations and the second reading (scripts/build-ahavat-parts-2029.mjs). No reading is asserted here.
export const AHAVAT_BOOK_PATH = "/book/ahavat-torah";
export const AHAVAT_MUSEUM_PATH = `${AHAVAT_BOOK_PATH}/museum`;
const part = (id, title, from, to, group, more = {}) => Object.freeze({ id, title, from, to, group, ...more });
const portions = (group, rows) => rows.map(([id, title, from, to = from]) => part(id, title, from, to, group));
export const AHAVAT_PART_GROUPS = Object.freeze([
  { id: "gate", title: "פתח הספר" }, { id: "counts", title: "חלק א׳: המניינים" },
  { id: "genesis", title: "בראשית" }, { id: "exodus", title: "שמות" }, { id: "leviticus", title: "ויקרא" }, { id: "numbers", title: "במדבר" }, { id: "deuteronomy", title: "דברים" },
  { id: "end", title: "סוף הספר" },
]);
export const AHAVAT_PARTS = Object.freeze([
  part("opening", "השער וההקדמות", 1, 5, "gate", { line: "שער הספר מקרקוב תרס״ה, הצהרת המחבר והקדמת המהדיר." }),
  part("migdal-oz", "מגדל עוז", 6, 24, "counts", { line: "1,820 פעמים נזכר שם ה׳ בתורה, ועשרות דרכים שבהן המחבר חוזר אל אותו מספר." }),
  part("oryan-tlitai", "אוריין תליתאי", 25, 31, "counts", { line: "מי מדבר בתורה וכמה: מניין הדיבורים והתיבות של כל דובר, פרשה אחר פרשה." }),
  part("shorashim", "שורשים בתורה", 31, 35, "counts", { line: "רשימת השורשים של התורה, לפי סדר הופעתם." }),
  part("otiot", "סופר ומונה: אותיות ותיבות התורה", 35, 42, "counts", { short: "אותיות ותיבות", line: "כמה פעמים באה כל אות בכל פרשה, כפי שספר המחבר ביד." }),
  part("megillot", "אותיות חמש המגילות", 42, 43, "counts", { line: "אותיות ותיבות באסתר, שיר השירים, רות, איכה וקהלת, וחשבון המולד." }),
  ...portions("genesis", [["bereshit", "בראשית", 46, 47], ["noach", "נח", 47, 48], ["lech-lecha", "לך לך", 48], ["vayera", "וירא", 48, 49], ["chayei-sarah", "חיי שרה", 49, 50], ["toldot", "תולדות", 50, 52], ["vayetzei", "ויצא", 52, 53], ["vayishlach", "וישלח", 53, 54], ["vayeshev", "וישב", 54, 57], ["miketz", "מקץ", 57], ["vayigash", "ויגש", 57, 58], ["vayechi", "ויחי", 58, 60]]),
  ...portions("exodus", [["shemot", "שמות", 60, 61], ["vaera", "וארא", 61, 62], ["bo", "בא", 62, 63], ["beshalach", "בשלח", 63, 65], ["yitro", "יתרו", 65, 66], ["mishpatim", "משפטים", 66, 67], ["terumah", "תרומה", 67, 68], ["ki-tisa", "כי תשא", 68, 69], ["vayakhel", "ויקהל", 69], ["pekudei", "פקודי", 69, 70]]),
  ...portions("leviticus", [["vayikra", "ויקרא", 70, 71], ["tzav", "צו", 71], ["shemini", "שמיני", 71, 72], ["tazria", "תזריע", 72], ["metzora", "מצורע", 72], ["kedoshim", "קדושים", 72, 73], ["emor", "אמור", 73], ["behar", "בהר", 73, 74], ["bechukotai", "בחוקותי", 74]]),
  ...portions("numbers", [["bamidbar", "במדבר", 74, 75], ["naso", "נשא", 75], ["behaalotcha", "בהעלותך", 75, 77], ["shelach", "שלח", 77], ["korach", "קרח", 77, 78], ["chukat", "חקת", 78, 79], ["balak", "בלק", 79, 81], ["pinchas", "פנחס", 81], ["matot", "מטות", 81], ["masei", "מסעי", 81, 83]]),
  ...portions("deuteronomy", [["devarim", "דברים", 83], ["vaetchanan", "ואתחנן", 83, 84], ["eikev", "עקב", 84, 86], ["reeh", "ראה", 86, 87], ["shoftim", "שופטים", 87, 88], ["ki-tetzei", "כי תצא", 88, 89], ["ki-tavo", "כי תבוא", 89, 90], ["nitzavim", "ניצבים", 90], ["vayelech", "וילך", 90, 92], ["haazinu", "האזינו", 92], ["vezot-haberachah", "וזאת הברכה", 92, 93]]),
  part("esther", "מגילת אסתר", 93, 94, "end", { line: "חידושי המחבר על מרדכי, אסתר והמגילה." }),
  part("hashmatot", "השמטות", 94, 99, "end", { line: "חידושים שנוספו בסוף הספר לפי סדר הפרשות, והערות שנוספו להם." }),
]);
const BY_ID = Object.freeze(Object.fromEntries(AHAVAT_PARTS.map(item => [item.id, item])));
export const ahavatPart = id => (Object.hasOwn(BY_ID, String(id)) ? BY_ID[id] : null);
export const ahavatPartHref = id => `${AHAVAT_BOOK_PATH}/${id}`;
export const isPortion = item => Boolean(item) && !["gate", "counts", "end"].includes(item.group);
export const ahavatPartTitle = item => (isPortion(item) ? `פרשת ${item.title}` : item.title);
export const ahavatPartLine = item => item.line || `חידושי ר׳ פנחס זלמן הורוויץ על פרשת ${item.title}: רמזים, מניינים ודיוקים בלשון הפסוק, עם עמוד המקור.`;
/** What a search engine and a shared link read about one part. The page and the server document use the same words; `names` are the openings of its
 *  passages, so that every portion is described by what is in it. */
export const ahavatPartMetadata = (item, names = []) => {
  const quote = isPortion(item) || item.group === "end", list = []; let description = ahavatPartLine(item);
  const lead = !names.length ? null : isPortion(item) ? `${names.length === 1 ? "קטע אחד" : `${names.length} קטעים`} מחידושי ר׳ פנחס זלמן הורוויץ על פרשת ${item.title}: ` : `${description.replace(/\.$/, "")}. `;
  for (const name of lead ? names : []) { const next = [...list, quote ? `״${name}״` : name]; if (`${lead}${next.join(", ")}.`.length > 170) break; list.push(next.at(-1)); description = `${lead}${list.join(", ")}.`; }
  return { title: `${ahavatPartTitle(item)} · אהבת תורה`, description, path: ahavatPartHref(item.id) };
};
export const AHAVAT_BOOK_METADATA = Object.freeze({ title: "אהבת תורה · ר׳ פנחס זלמן הורוויץ", description: "ספר אחד שסופר את התורה: 1,820 פעמים השם, כל אות לפי פרשה וחידושים על כל הסדר. עם צילום הדפוס המקורי, קרקוב תרס״ה.", path: AHAVAT_BOOK_PATH, image: "/book-data/ahavat-torah.share.jpg" });
export const AHAVAT_MUSEUM_METADATA = Object.freeze({ title: "חדרי המחקר של אהבת תורה", description: "304,805 אותיות התורה, 12 דרכים לספור אותן: מגדל השם, לוח הספיר, הקולות, השתיקות וחשבון המולד.", path: AHAVAT_MUSEUM_PATH, image: AHAVAT_BOOK_METADATA.image });
// A bare address opens the entrance of the book. Any address that names a place inside it (a page, a unit, a finding, a table) keeps opening the
// existing reader at that place, so every link that was ever shared still leads where it led.
const PASSING = /^(?:walk|utm_[a-z]+|fbclid|gclid|ref|igshid|si)$/;
export const isAhavatEntrance = (search = "", hash = "") => !hash.replace(/^#/, "") && [...new URLSearchParams(search).keys()].every(key => PASSING.test(key));
