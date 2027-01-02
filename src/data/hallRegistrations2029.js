// The rooms of the Hall as registered products (productRegistrations2029.js): one state for each tool, and every place reads it.
// The Hall, the Hall's branch in the menu, the gates on the home page and the one search show a room only while it is open here. A room that is still
// being built is listed on the site map under "בהכנה" and nowhere else. Its content stays in heichal/royal20/map.js, so opening a room is one change
// of state: here, or in the live row of its flag. A room that is another product of the site follows that product and has no state of its own.
import { BOOK_ACCEPTANCE } from "./bookAcceptance2029.js";
import { DECISION, OWNER, PRODUCT_REGISTRATIONS, surface } from "./productRegistrations2029.js";

export const hallProductId = id => `product:hall:${id}`;
const tool = (id, title, line, visual, state = "OPEN", flag = null) => surface({ id: hallProductId(id), routes: [`internal:heichal-room-${id}`], subjects: ["research"], owner: OWNER.RESEARCH_CONTEXT, flag, state,
  index: "noindex", fixtures: ["test/heichal-hall-tools-2029.test.mjs"],
  product: { title, line, tier: "item", parent: "product:heichal", href: `/heichal?room=${id}`, visual, shown: DECISION.hallOpen, progress: null } });

export const HALL_REGISTRATIONS = Object.freeze([
  tool("methods", "מעבדת הגילוי", "נותנים נושא אחד, ורואים אותו בכל מרחבי החישוב של ההיכל, כמסע או בדרך הרגילה.", "discovery"),
  tool("gematria", "אותיות וחתכים", "כותבים מילה או משפט, פותחים כל אות למילוי שלה, ובוחרים אילו אותיות נכנסות לחשבון.", "letters"),
  tool("gatam", "גת״ם · גימטריה מרחבית", "מסדרים את האותיות במשולש, בריבוע או במגן דוד, ורואים מה הסכום של כל צלע ושכבה.", "layers"),
  tool("cross", "קשרים והצלבות", "בודקים אילו ביטויים שווים לביטוי שלכם ביותר משיטה אחת.", "graph"),
  tool("math", "מתמטיקה · ממלכת המספרים", "מפרקים את המספר של הביטוי: גורמים, משפחות, פאי, פיבונאצ׳י ויחסים.", "number"),
  tool("tanakh", "התנ״ך", "בוחרים ספר, פרק ופסוק, או מחפשים מילה וערך, וממשיכים מהפסוק אל המבנים.", "books"),
  tool("yetzirah", "גלגל רל״א השערים", "מסובבים את השערים של ספר יצירה וקוראים את הנוסח לצד המבנים.", "layers"),
  tool("zvi", "מחקרי צבי", "בוחרים אחד משישה מודלים ורואים אותו עומד בגת״ם, פאה אחר פאה.", "shapes"),
  tool("me", "האזור האישי", "כל מה ששמרתם במקום אחד: המחקרים, הצפנים, הפנקס והעדכונים שלכם.", "journal"),
  tool("journeys", "המסע שלי", "חזרה לכל תחנה שביקרתם בה בחקירה הזאת, בדיוק למקום שעזבתם.", "journey", "BUILDING"),
  tool("mirrors", "שפות והיכל המראות", "השוואת מילים בין שפות, כשהכתיב המקורי נשמר לצד התעתיק.", "world", "BUILDING"),
  tool("builder", "בונה השיטות", "הרכבת שיטת חישוב אישית מפעולות וענפים.", "settings", "BUILDING"),
  tool("automatic", "שבע החקירות האוטומטיות", "חקירה שממשיכה לבד מתוך הצלבה, בגבולות שבוחרים מראש.", "graph", "BUILDING"),
  tool("intelligence", "בינה מלכותית", "ניתוח בחירה והצעת כיווני מחקר בעזרת בינה מלאכותית.", "discovery", "BUILDING"),
  tool("atlas", "אטלס המחקר", "מפה אחת של כל מה שחקרתם, והחיבורים בין המעבדות.", "map", "BUILDING"),
  tool("treasury", "אוצר המחקרים", "המחקרים השמורים שלכם, מסודרים באוספים.", "journal", "BUILDING"),
  tool("library", "הספרייה האישית", "ספרים, קטעים והערות באוסף פרטי.", "books", "BUILDING"),
  tool("life", "מסע החיים", "מסע אישי ופרטי, רק בהסכמה.", "garden", "BUILDING", "lock_life_journey"),
  tool("return", "חיבורים למרחבי המערכת", "מעבר מכל כלי בהיכל אל אותו נושא בשאר האתר, וחזרה.", "world", "BUILDING"),
]);

/** Rooms that already have a place of their own in the menu of the site (the calculator, the cipher, the books, the personal area). They stand in the Hall, and the Hall's
 * branch in the menu does not repeat them (ZURIEL 25.12.2026). */
export const OWN_MENU_PLACE = Object.freeze(["calculator", "cipher", "families", "ahavat", "me"]);

const other = (id, title, line) => { const { availability } = PRODUCT_REGISTRATIONS.find(item => item.surfaceId === id); return { follows: id, title, line, availability }; };
const book = (slug, title, line) => ({ follows: `product:book:${slug}`, title, line, availability: BOOK_ACCEPTANCE[slug]?.approval ? { state: BOOK_ACCEPTANCE[slug].open ? "OPEN" : "BUILDING", flag: `lock_book_${slug.replace(/-/g, "_")}`, within: "lock_books" } : { state: "BUILDING", flag: null } });
/** Every room of the Hall by its id: its name, its one sentence and the availability that decides about it. */
export const HALL_ROOMS = Object.freeze({
  ...Object.fromEntries(HALL_REGISTRATIONS.map(item => [item.surfaceId.slice(hallProductId("").length), { follows: null, title: item.product.title, line: item.product.line, availability: item.availability }])),
  // The calculator of the site stands in the Hall beside the spatial one, in one family (ZURIEL 25.12.2026).
  calculator: other("product:gematria", "מחשבון הגימטריה", "כותבים מילה או משפט, ורואים את הערך בכל שיטות הגימטריה."),
  // The sixteen methods that were taken out of Ahavat Torah live inside the laboratory of discovery and are open with it. They are candidates that are still
  // being tested, so the Hall keeps them in a family of their own, under the royal tools, and says so beside their name.
  trials: { follows: hallProductId("methods"), title: "16 השיטות של אהבת תורה", line: "שיטות מחקר שהוצאו מתוך הספר. מנסים אותן על כל נושא, ורואים מה עמד בבדיקה ומה לא.", availability: HALL_REGISTRATIONS[0].availability, badge: "ניסיוני" },
  // Open to use and still being built: the Hall says so beside its name (ZURIEL 25.12.2026). The availability itself stays that of the cipher.
  cipher: { ...other("product:els", "מעבדות הצופן", "כותבים מילה, מחפשים אותה בדילוגי אותיות בתנ״ך, ורואים אותה בתוך המטריצה."), badge: "בבנייה" },
  ahavat: book("ahavat-torah", "אהבת תורה", "קוראים את הספר, נכנסים למוזיאון שלו ורואים איך המחבר סופר את התורה."),
  families: other("product:books", "ספריית הספרים המלכותית", "בוחרים ספר מקור מן המדף, עם הסבר לכל עמוד."),
  raziel: other("product:raziel", "רזיאל", "מלווה מחקר שעונה מתוך המקורות של האתר."),
});
