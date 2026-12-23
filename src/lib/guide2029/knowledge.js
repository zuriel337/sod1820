// ONE source for the three entrances: «כאן מתחילים» (the gate), «מה זה?» (the daf of the room you stand in) and «הדרכה» (guided practice).
// Every quote is verbatim from existing public content, with its source. Nothing here computes truth or states a new finding:
// values are recomputed by the canonical regular method (gematriaCore) wherever they are shown.
// Public voice: project_codex 33 (public_language_revelation_geula_law): גילוי, התבוננות, רמזים, חיבורים, מסע, שערים.
import { COMMUNITY_CALCULATOR_FAQ } from "../research/communityCalculatorSeo2029.js";

export const POSTS = Object.freeze({
  story: { href: "/סוד-1820", title: "הפוסט המכונן: שם ה׳ בתורה 1820 פעם", quote: "שימו לב מספר שמות ה' בתורה זה 1820!!!" },
  remez: { href: "/מהי-תורת-הרמז-ומה-זה-גימטריאות-מאת-ציו", title: "מהי תורת הרמז ומה זה גימטריאות?", by: "ציון סיבוני" },
  layers: { href: "/torat-haremez-mafteach-lagan-1258", title: "המפתח פותח את עצמו: תורת הרמז" },
  languages: { href: "/chibur-bein-hasafot-mafteach-lagan", title: "שבילי שפה: חיבור בין שפות" },
  methods: { href: "/סוגי-גימטריות", title: "מה זה גימטריה? סוגי השיטות" },
  cipher: { href: "/hatzofen-hatanachi-niftach", title: "הצופן התנ״כי נפתח" },
  boundary: { href: "/פסוק-הגבול-1820", title: "סוד 1820: כי לה׳ המלוכה" },
  geula: { href: "/הסבר-חזק-מהרבי-מלובביץ-על-המילה-גאולה", title: "גולה וגאולה" },
});

export const FLAGSHIP_VIDEO = Object.freeze({
  id: "DClJVGBMCs0", title: "סוד ה׳, מספר הפלא 1820", poster: "/seals/1820-poster.jpg", seconds: 392, post: POSTS.story.href,
});

// Pairs that show «the same number from different words». values[] are asserted by test against calcGem.
export const DISCOVERIES = Object.freeze([
  { id: "pele", words: ["אלף", "פלא"], value: 111, lead: "אותן שלוש אותיות, סדר אחר, אותו סכום.", more: ["הפוך"], source: POSTS.languages },
  { id: "one", words: ["אחד", "אהבה"], value: 13, lead: "שתי מילים, שלוש עשרה.", source: { href: "/safat-haor-three-language-roots", title: "שפת האור: שלושה שורשים" } },
  { id: "nature", words: ["אלהים", "הטבע"], value: 86, lead: "שני שמות של אותו מספר.", source: { href: "/number/86", title: "דף המספר 86" } },
  { id: "key", words: ["מפתח לגן", "תורה"], value: 611, lead: "ביטוי ומילה נפגשים.", source: POSTS.layers },
  { id: "languages", words: ["עברית", "ערבית"], value: 682, lead: "מתחלפות רק הבי״ת והרי״ש.", source: { href: "/safat-haor-three-language-roots", title: "שפת האור" } },
  { id: "crown", words: ["עטרת תפארתכם", "מספר שמות יהוה בכל התורה"], value: 1820, lead: "מכאן שמו של האתר.", source: { href: "/number/1820", title: "דף המספר 1820" } },
]);

// Five words a visitor meets all over the site. This is a reading aid, not a new status taxonomy.
export const LENSES = Object.freeze([
  { id: "gematria", name: "גימטריה", is: "חישוב. לכל אות ערך, וסכום האותיות הוא ערך המילה.", check: "אפשר לבדוק אותו אות אחר אות.", not: "שני ביטויים באותו ערך אינם מוכיחים לבדם שיש ביניהם קשר.", quote: "זה משחק מספרים, לא ניבוי.", sample: "אלף = 111" },
  { id: "cipher", name: "צופן", is: "מילה שמופיעה בטקסט כשקוראים אות, מדלגים מספר קבוע של אותיות, ושוב.", check: "אפשר לפתוח את המטריצה ולספור את הדילוג.", not: "המופע נמצא בטקסט; מה הוא אומר, זו כבר פרשנות.", quote: "עדות, לא ניבוי.", source: POSTS.cipher, sample: "דילוג קבוע" },
  { id: "parallel", name: "הקבלה", is: "שני דברים שמוצבים זה מול זה בגלל מילה, מספר או רעיון משותף.", check: "אפשר לבדוק כל צד בנפרד.", not: "ההצבה זה מול זה היא בחירה של הכותב, והיא מזמינה להתבונן.", sample: "מילה מול אירוע" },
  { id: "fact", name: "עובדה מתועדת", is: "דבר שאפשר לפתוח את המקור שלו ולראות: פסוק, תאריך, צילום, ציטוט.", check: "פותחים את המקור.", not: "העובדה לבדה אינה אומרת מה משמעותה.", sample: "מקור פתוח" },
  { id: "reading", name: "פרשנות", is: "המשמעות שהכותב מציע לחיבור.", check: "אפשר להסכים או לחלוק.", not: "היא אינה עובדה.", quote: "רמז משלים, לא עובדה.", sample: "מה זה אומר" },
]);

export const LAYERS_QUOTE = Object.freeze({
  text: "כל שכבה נשמרת בפני עצמה: החישוב הוא עובדה מחושבת, הצופן הוא ממצא מסוג אחר, והמשמעות שמחברת ביניהם היא פרשנות מחקרית.",
  source: POSTS.layers,
});

export const GLOSSARY = Object.freeze([
  { term: "גימטריה", text: "שיטה לקביעת ערך מספרי למילים ולשמות לפי ערכי האותיות העבריות.", href: "/community/calculator" },
  { term: "רמז", text: "חיבור שמזמין להתבונן: מילה, מספר, פסוק או אירוע שנפגשים. לפי מסורת הפרד״ס, הרמז הוא אחד מארבעה רבדים של קריאה.", href: POSTS.remez.href },
  { term: "פרד״ס", text: "פשט, רמז, דרש, סוד: ארבעה רבדים של קריאה בתורה.", href: POSTS.remez.href },
  { term: "שיטת חישוב", text: "דרך לתת ערך לאותיות. ״רגיל״ היא השיטה הבסיסית; יש גם מילוי, מסתתר, גדול ועוד.", href: POSTS.methods.href },
  { term: "צופן תנ״כי", text: "דילוגי אותיות בטקסט: קוראים אות, מדלגים מספר קבוע, ושוב.", href: POSTS.cipher.href },
  { term: "מטריצה", text: "הטקסט מסודר בשורות ברוחב קבוע, כך שאותיות הדילוג מתיישרות ואפשר לקרוא אותן.", href: "/code" },
  { term: "דף המספר", text: "דף אחד לכל מספר: הביטויים ששווים לו, השיטות, והתוכן שעוסק בו.", href: "/number/1820" },
  { term: "משפחת מספרים", text: "מספרים שחוזרים ונקשרים זה לזה, כמו 26, 70 ו־1820.", href: "/number/26" },
  { term: "ממצא", text: "גילוי שפורסם, עם המקור ומצב הבדיקה שלו.", href: "/findings" },
  { term: "ההיכל", text: "אגף המחקר והמקורות: כלים, מעבדות, מקורות ומה ששמרתם.", href: "/heichal" },
  { term: "העולם", text: "מפה של נושאים, אנשים, מספרים ומקורות, והקשרים ביניהם.", href: "/world" },
  { term: "רזיאל", text: "מלווה ההדרכה של האתר. שיחה חופשית עם רזיאל עדיין בהכנה." },
]);

export const FAQ = Object.freeze([
  ...COMMUNITY_CALCULATOR_FAQ.filter((_, i) => [0, 1, 2, 3, 6].includes(i)),
  { q: "מה הערך המשותף של ״פלא״, ״אלף״ ו״הפוך״?", a: "שלושתם = 111 בגימטריה רגילה.", source: POSTS.languages },
  { q: "מדוע הארמון נקרא 1820?", a: "לפי הסרטון והפוסט המכונן, שם ה׳ (הוי״ה) מופיע בחמשת חומשי התורה 1820 פעמים. 1820 הוא גם 70 × 26.", source: POSTS.story },
]);

// ── Rooms: the «מה זה?» daf of each place. `match` receives the decoded pathname. ──────────────────
const under = base => p => p === base || p.startsWith(base + "/");
const KNOWN = ["start", "2029", "gematria", "number", "community", "research", "code", "codes", "books", "book", "heichal", "היכל", "world", "topic", "post", "category", "tag", "verified", "reality", "or-geula", "findings", "beit-midrash", "stats", "gallery", "login", "auth", "contact", "privacy", "unsubscribe", "updates", "map", "forum", "members", "video", "els", "timeline", "broadcasts", "archive", "cross", "languages", "early-access", "melech-hamisparim"];

export const ROOMS = Object.freeze([
  {
    id: "start", icon: "door", name: "שער ההיכרות", match: p => p === "/start",
    whatIs: "כאן מתחילים. מסע קצר מהשאלה הראשונה ועד לגילוי הראשון שלכם.",
    do: ["לעבור על המסע בקצב שלכם", "לדלג לשער שמסקרן אתכם", "לנסות מילה משלכם"],
    lesson: "first", lenses: ["gematria"],
    next: [["מחשבון הגימטריה", "/2029/calculator"], ["דף המספר 1820", "/number/1820"]],
  },
  {
    id: "home", icon: "home", name: "דף הבית", match: p => p === "/" || p === "/2029",
    whatIs: "החזית של סוד 1820: מה חדש, מה נגלה, ושערים לכל אגפי הארמון.",
    do: ["לחפש מילה או מספר", "לקרוא את הגילויים האחרונים", "להיכנס לאחד השערים"],
    lesson: "first", lenses: ["fact", "reading"],
    next: [["כאן מתחילים", "/start"], ["זרם המציאות", "/reality"]],
  },
  {
    id: "calculator", icon: "calculator", name: "מחשבון הגימטריה", match: p => ["/2029/calculator", "/gematria", "/2029/gematria", "/research", "/community/calculator", "/2029/gematria/viral"].includes(p),
    whatIs: "כותבים מילה, שם או ביטוי ורואים את ערכו. לצד הערך מוצגים ביטויים ששווים לו.",
    do: ["לכתוב את השם שלכם", "להחליף שיטת חישוב", "לעבור לדף המספר של התוצאה"],
    lesson: "gematria", lenses: ["gematria", "parallel"],
    note: "ערך שווה הוא התחלה של שאלה, לא תשובה.",
    next: [["מה זה שיטת חישוב", POSTS.methods.href], ["בית המדרש לשיטות", "/beit-midrash"]],
  },
  {
    id: "number", flag: "lock_number", icon: "number", name: "דף המספר", match: p => /^\/(2029\/)?number\/\d+$/.test(p),
    whatIs: "כל מה שהאתר יודע על מספר אחד: ביטויים שווים, שיטות חישוב, פסוקים, פוסטים וקשרים.",
    do: ["לבחור ביטוי מתוך הרשימה", "לפתוח את כל שיטות החישוב", "לקרוא את הפוסטים שעוסקים במספר"],
    lesson: "number", lenses: ["gematria", "fact", "reading"],
    note: "״מספר שחוזר אינו בהכרח אותו מאגר; צריך לקרוא את הכותרת, היחידה וההקשר של כל טבלה.״",
    next: [["מחשבון הגימטריה", "/2029/calculator"], ["הפוסט על 1820", POSTS.boundary.href]],
  },
  {
    id: "code", flag: "lock_els", icon: "cipher", name: "הצופן התנ״כי", match: under("/code"),
    whatIs: "חיפוש מילים בדילוג קבוע של אותיות בתורה. התוצאה מוצגת כמטריצה: טבלת אותיות שבה המילה מתיישרת.",
    do: ["לחפש מונח", "לעבור בין המופעים", "לקרוא את הפסוקים שבתוך המטריצה"],
    lesson: "cipher", lenses: ["cipher", "reading"],
    note: "הממצא הוא עדות בטקסט, לא ניבוי.",
    next: [["מהו צופן", POSTS.cipher.href], ["ספריית הצפנים", "/codes"]],
  },
  {
    id: "codes", icon: "cipher", name: "ספריית הצפנים", match: under("/codes"),
    whatIs: "צפנים שנשמרו ופורסמו, כל אחד עם המטריצה וההסבר שלו.",
    do: ["לפתוח צופן ולקרוא את ההסבר", "לחפש את אותו מונח בעצמכם"],
    lesson: "cipher", lenses: ["cipher", "reading"],
    next: [["הצופן התנ״כי", "/code"]],
  },
  {
    id: "books", flag: "lock_books", icon: "books", name: "הספרים", match: p => under("/books")(p) || under("/book")(p),
    whatIs: "ספרי המקור, לקריאה בתוך הארמון, עם מדריך פרקים.",
    do: ["לפתוח ספר", "להמשיך מהמקום שבו עצרתם"],
    lesson: "books", lenses: ["fact"],
    next: [["אהבת תורה", "/book/ahavat-torah"]],
  },
  {
    id: "heichal", flag: "lock_heichal", icon: "heichal", name: "ההיכל", match: p => under("/heichal")(p) || under("/היכל")(p),
    whatIs: "אגף המחקר: מעבדות, מקורות, כלים והאוסף שלכם, במקום אחד.",
    do: ["לבחור אגף", "לחפש בתוך ההיכל"],
    lesson: "halls", lenses: ["fact", "gematria"],
    next: [["העולם", "/world"]],
  },
  {
    id: "world", flag: "lock_world", icon: "world", name: "העולם", match: under("/world"),
    whatIs: "מפה של נושאים, אנשים, מספרים ומקורות. כל קשר מוביל חזרה למקור שלו.",
    do: ["לבחור נקודה במפה", "לפתוח ממצא ואת המקור שלו"],
    lesson: "halls", lenses: ["fact", "parallel", "reading"],
    next: [["ממצאים שפורסמו", "/findings"]],
  },
  {
    id: "topic", icon: "graph", name: "דף נושא", match: under("/topic"),
    whatIs: "נושא אחד, וכל המספרים, הפוסטים והמקורות שקשורים אליו.",
    do: ["לקרוא את הסקירה", "לעבור למספרים הקשורים"],
    lesson: "number", lenses: ["fact", "reading"],
    next: [["העולם", "/world"]],
  },
  {
    id: "reality", icon: "signal", name: "זרם המציאות", match: p => under("/reality")(p),
    whatIs: "רגעים, מספרים וסיפורים מהמציאות. כל פריט מוביל אל המקור.",
    do: ["לגלול בתמונות", "לפתוח את המקור כדי להעמיק"],
    lesson: "first", lenses: ["fact", "parallel", "reading"],
    note: "התאריך והצילום הם עובדה; הקשר למספר הוא פרשנות.",
    next: [["מפת המציאות", "/2029/posts?series=reality-map"]],
  },
  {
    id: "findings", icon: "discovery", name: "ממצאים שפורסמו", match: under("/findings"),
    whatIs: "גילויים שפורסמו, עם המקור ומצב הבדיקה של כל אחד.",
    do: ["לבחור ממצא", "לפתוח את המקור"],
    lesson: "halls", lenses: ["fact", "reading"],
    next: [["העולם", "/world"]],
  },
  {
    id: "community", icon: "community", name: "הקהילה", match: under("/community"),
    whatIs: "מקום לשיחה: שאלות, גילויים ותגובות של אנשים, פתוח לכולם.",
    do: ["לחפש בשיחות ובארכיון", "לקרוא שיחה ואת התגובות עליה", "להצטרף ולכתוב, עם מקור כשיש"],
    lesson: "community", lenses: ["reading", "fact"],
    note: "לא כותבים בשיחה סיסמה, טלפון או פרטים אישיים.",
    next: [["מחשבון הגימטריה", "/2029/calculator"], ["כאן מתחילים", "/start"]],
  },
  {
    id: "journey", icon: "journey", flag: "lock_life_journey", name: "מסע החיים", match: p => p === "/2029/journey",
    whatIs: "מסע החיים הוא המרחב הפרטי שלכם. הוא אינו ציבורי ואינו נאסף לדפים הפתוחים.",
    do: ["להתחבר לחשבון", "לקרוא את מה שכבר שמרתם, כשהמרחב פתוח"],
    lenses: ["fact"],
    next: [["כאן מתחילים", "/start"]],
  },
  {
    id: "beit", icon: "study", name: "בית המדרש", match: under("/beit-midrash"),
    whatIs: "לימוד שיטות החישוב, אחת אחת, עם דוגמאות.",
    do: ["לבחור שיטה", "לתרגל על מילה משלכם"],
    lesson: "gematria", lenses: ["gematria"],
    next: [["מחשבון הגימטריה", "/2029/calculator"]],
  },
  {
    id: "orgeula", icon: "video", name: "אור הגאולה", match: under("/or-geula"),
    whatIs: "סרטונים, תמונות ומסרים מתוך ערוץ אור הגאולה, עם המקור והקרדיט שלהם.",
    do: ["לצפות ולקרוא", "לפתוח את המקור"],
    lenses: ["fact", "reading"], lesson: "first",
    next: [["זרם המציאות", "/reality"]],
  },
  {
    id: "lists", icon: "posts", name: "מדף הפוסטים", match: p => ["/post", "/2029/posts", "/posts", "/verified"].includes(p) || under("/category")(p) || under("/tag")(p),
    whatIs: "מאמרים, גילויים וסרטונים, לפי נושא וסדרה.",
    do: ["לבחור פוסט", "לסנן לפי סדרה"],
    lesson: "first", lenses: ["fact", "reading"],
    next: [["כאן מתחילים", "/start"]],
  },
  {
    id: "post", icon: "posts", name: "פוסט", match: p => under("/post")(p) && p !== "/post" || (/^\/[^/]+$/.test(p) && !KNOWN.includes(p.slice(1))),
    whatIs: "מאמר או גילוי מתוך סוד 1820. כדאי לשים לב מה בו חישוב, מה מקור ומה פרשנות.",
    do: ["ללחוץ על מספר כדי לפתוח את דף המספר", "לבדוק את החישוב בעצמכם"],
    lesson: "first", lenses: ["gematria", "fact", "reading"],
    next: [["כאן מתחילים", "/start"], ["מחשבון הגימטריה", "/2029/calculator"]],
  },
]);

export function roomFor(pathname) {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* keep the raw path */ }
  p = p.replace(/\/+$/, "") || "/";
  return ROOMS.find(r => r.match(p)) || null;
}

// ── Guided practice. Steps name a functional identity (identities.js), never a place on the screen.
// «target: "id@rev"» is the capability and the version the step was written for; «{id}» is replaced by the control's
// live name; «ready» names an observation in Companion2029.
export const LESSONS = Object.freeze({
  first: {
    icon: "kingdom", name: "כניסה ראשונה", about: "להכיר את הארמון בדקה", at: "/2029",
    steps: [
      { title: "ברוכים הבאים", text: "זהו הארמון של סוד 1820. אני אאיר לכם רק מה שצריך, ואפשר לעצור בכל רגע." },
      { title: "הסרגל המלווה", text: "{gematria.open} פותחת את המחשבון. {now.open} מראה מה חדש. {more.open} פותחת את כל השערים. בסרגל נמצאים גם {here.open} ו־{raziel.open}. עכשיו ניגש יחד למחשבון.", target: "frame.island@1", go: "/2029/calculator" },
      { title: "ההסבר של החדר", text: "ברוב החדרים יש ליד הכותרת כפתור {page.help}: מה אפשר לעשות כאן ואיך לקרוא את מה שרואים. ומכאן, אל שער ההיכרות.", target: "page.help@1", go: "/start?door=book&leaf=1" },
      { title: "מכאן מתחילים", text: "שער ההיכרות לוקח אתכם מהשאלה הראשונה, ״מה זה 1820?״, עד לגילוי שלכם.", target: "gate.doors@1" },
    ],
  },
  gematria: {
    icon: "calculator", name: "מחשבון הגימטריה", about: "להפוך מילה למספר, ולמצוא למי היא שווה", at: "/2029/calculator",
    steps: [
      { title: "כתבו מילה", text: "כתבו ״אלף״ בשדה. אפשר גם את השם שלכם.", target: "calculator.input@1", ready: "typedHebrew" },
      { title: "הערך מופיע מיד", text: "זה סכום ערכי האותיות בשיטה הרגילה. לחיצה על המספר פותחת את דף המספר, עם הביטויים ששווים לו.", target: "calculator.method.regular@1" },
      { title: "שיטה אחרת, ערך אחר", text: "״מילוי״, ״מסתתר״ ושאר השיטות נותנות ערך אחר. שוויון בשיטה אחת אינו שוויון בשיטה אחרת.", target: "calculator.method.filled@1" },
      { title: "ועכשיו ״פלא״", text: "מחקו וכתבו ״פלא״. אותן אותיות בסדר אחר, אותו מספר.", target: "calculator.input@1", ready: "typedPele" },
    ],
  },
  number: {
    icon: "number", name: "דף המספר ושיטות החישוב", about: "מה מסתתר מאחורי 1820", at: "/number/1820", flag: "lock_number",
    steps: [
      { title: "מספר אחד, הרבה שערים", text: "הגעתם לדף של 1820. בראשו המספר עצמו, ומתחתיו מה שמתחבר אליו.", target: "number.head@1" },
      { title: "כל שיטות החישוב", text: "כאן פותחים את כל שיטות החישוב של המספר. כל שיטה היא קריאה אחרת.", target: "number.methods@1" },
      { title: "ביטויים ששווים לו", text: "כאן הביטויים ששווים ל־1820. לחיצה על אחד פותחת אותו.", target: "number.equal@1" },
      { title: "שמירה, רק אם תרצו", text: "{research.save} מוסיפה את המספר לאוסף שלכם. ההדרכה לא תלחץ במקומכם.", target: "research.save@1" },
    ],
  },
  cipher: {
    icon: "cipher", name: "הצופן התנ״כי והמטריצה", about: "לקרוא טבלת דילוגים אמיתית, ואז לחפש מילה", at: encodeURI("/codes/תורה-50"),
    steps: [
      { title: "צופן שפורסם", text: "התחילו באות ת׳ שבסוף המילה ״בראשית״, וקחו כל אות חמישים: ת, ו, ר, ה. אפשר לספור ולבדוק.", target: "cipher.matrix@1" },
      { title: "מה מסומן בטבלה", text: "המילה ״תורה״ מסומנת בעמודה באדום. בשורה, בירוק, נמצאה לצדה ״קודים אמת״.", target: "cipher.matrix@1" },
      { title: "לבדוק ולפרש", text: "שהאותיות עומדות במקומות האלה, אפשר לבדוק. מה זה אומר, זו כבר פרשנות. גם דירוג הכוכבים הוא הערכה של המנוע ולא הוכחה.", target: "cipher.rating@1" },
      { title: "להיכנס לטבלה", text: "{cipher.matrix.enter} פותחת את הטבלה החיה, לגלילה ולעיון. ועכשיו נלך לחפש מילה.", target: "cipher.matrix.enter@1", go: "/code?mode=classic" },
      { title: "ועכשיו מילה שלכם", text: "כתבו מילה בשדה ולחצו {cipher.search.run}. חיפוש אינו שומר ואינו מפרסם דבר.", target: "cipher.search.input@1" },
    ],
  },
  keep: {
    icon: "save", name: "שמירת ממצאים והמשך", about: "לאסוף, לחזור ולהמשיך", at: "/start?door=book&leaf=7",
    steps: [
      { title: "האוסף שלי", text: "כתבו מילה. {own.save} שומרת אותה במכשיר הזה בלבד, ורק כשלוחצים.", target: "own.field@1", go: "/number/1820" },
      { title: "שמירה בחשבון", text: "בדף המספר, {research.save} שומרת בחשבון שלכם. היא דורשת כניסה, ורק אתם רואים אותה.", target: "research.save@1" },
      { title: "חוזרים", text: "{more.open} מוביל לאזור האישי ולמה ששמרתם, ומשם ממשיכים מהמקום שעצרתם.", target: "more.open@1" },
    ],
  },
  books: {
    icon: "books", name: "הספרים והמסעות", about: "לקרוא במקור ולהמשיך ממקום העצירה", at: "/books", flag: "lock_books",
    steps: [
      { title: "מדף הספרים", text: "ספרי המקור פתוחים לקריאה בתוך האתר.", target: "books.shelf@1" },
      { title: "אהבת תורה", text: "בספר יש מדריך פרקים, והוא מזכיר את משפחת 1820.", target: "books.card.ahavat@1", go: "/book/ahavat-torah" },
      { title: "המסעות", text: "מסעות מודרכים נבנים עכשיו. עד אז, סדרות כמו ״מפת המציאות״ ו״שבילי שפה״ הן הדרך ללכת צעד אחר צעד." },
    ],
  },
  community: {
    icon: "community", name: "הקהילה", about: "לקרוא, למצוא ולהצטרף לשיחה", at: "/community",
    steps: [
      { title: "סטורי אור הגאולה", text: "בראש הקהילה נמצאים פריטים מאור הגאולה. לחיצה על עיגול פותחת אותו.", target: "community.stories@1" },
      { title: "לחפש בשיחות", text: "כאן מחפשים בכל השיחות והתגובות.", target: "community.search@1" },
      { title: "לסדר", text: "אפשר לראות את החדש ביותר, את הישן ביותר או את הכי אהוב.", target: "community.sort@1" },
      { title: "להצטרף", text: "כותבים בעדינות, ועם מקור כשיש. לא כותבים בשיחה סיסמה, טלפון או פרטים אישיים.", target: "community.feed@1" },
    ],
  },
  world: {
    icon: "world", name: "העולם והקשרים", about: "איך קוראים קשר, ואיפה המקור שלו", at: "/world", flag: "lock_world",
    steps: [
      { title: "אוצר המלוכה", text: "בעולם אוספים גילויים, וכל אחד מוביל אל המקור שלו.", target: "world.findings@1" },
      { title: "חישוב, מקור ופרשנות", text: "את החישוב אפשר לבדוק. את המקור אפשר לפתוח. הקשר ביניהם הוא פרשנות של מי שהציע אותו.", target: "world.findings@1" },
      { title: "להמשיך", text: "מכאן אפשר לעבור לדף המספר, לנושא או לחזור אל כאן מתחילים." },
    ],
  },
  journeys: {
    icon: "journey", name: "מסעות צעד אחר צעד", about: "מה אפשר ללכת בו כבר היום", at: "/category/שבילי-שפה",
    steps: [
      { title: "שבילי שפה", text: "סדרת פוסטים על חיבורים בין שפות. קוראים אחד אחד, בקצב שלכם.", go: "/2029/posts?series=reality-map" },
      { title: "מפת המציאות", text: "סדרה שמתחילה ברגע או בסיפור ומובילה אל המקור.", go: "/book/ahavat-torah" },
      { title: "ספר עם מדריך פרקים", text: "באהבת תורה יש מדריך פרקים. מסעות מודרכים נבנים עכשיו, וכשייפתחו הם יופיעו כאן." },
    ],
  },
  halls: {
    icon: "heichal", name: "ההיכל והעולם", about: "איפה נמצאים הכלים ואיפה הקשרים", at: "/heichal", flag: "lock_heichal",
    steps: [
      { title: "ההיכל", text: "אגף המחקר. ארבעה אגפים: מעבדות, מקורות, כלים והמרחב האישי.", target: "heichal.wings@1" },
      { title: "חיפוש בהיכל", text: "אפשר לחפש כלי או מקור בשמו.", target: "heichal.search@1" },
      { title: "העולם", text: "בעולם רואים את הקשרים עצמם: נושאים, מספרים ומקורות.", go: "/world" },
      { title: "חוזרים למקור", text: "כל קשר בעולם מוביל למקור. שם נבדקים הדברים.", target: "world.findings@1" },
    ],
  },
});

// ── Discovery gates: existing content only. Each item opens a real page. ─────────────────────────
export const GATES = Object.freeze([
  { id: "story", icon: "kingdom", name: "הסיפור של סוד 1820", ask: "איך התחיל השם הזה?", line: POSTS.story.quote, hue: "gold",
    items: [["הסרטון: סוד ה׳, מספר הפלא", "/start?door=book&leaf=1"], [POSTS.story.title, POSTS.story.href], [POSTS.boundary.title, POSTS.boundary.href]] },
  { id: "first", icon: "spark", name: "הרמז הראשון שלי", ask: "מה קורה כשמחברים אותיות?", line: "אלף = פלא = 111", hue: "teal",
    items: [["מחשבון לשמות", "/community/calculator"], ["מחשבון הגימטריה", "/2029/calculator"], [POSTS.geula.title, POSTS.geula.href]] },
  { id: "language", icon: "letters", name: "שפת הרמזים", ask: "איך קוראים רמז?", line: "אל תחפש תשובות. חפש קשרים.", hue: "violet",
    items: [[POSTS.remez.title, POSTS.remez.href], [POSTS.layers.title, POSTS.layers.href], [POSTS.languages.title, POSTS.languages.href], [POSTS.methods.title, POSTS.methods.href]] },
  { id: "numbers", icon: "number", name: "המספרים שמספרים סיפור", ask: "למה אותם מספרים חוזרים?", line: "1820 = 70 × 26", hue: "amber",
    items: [["1820", "/number/1820"], ["26, שם ההוויה", "/number/26"], ["111, פלא", "/number/111"], ["358", "/number/358"], ["611, תורה", "/number/611"], ["נושא: 1820 קוד האתר", "/topic/1820"]] },
  { id: "reality", icon: "signal", name: "המציאות מדברת", ask: "מה קורה סביבנו?", line: "רגעים, מספרים וסיפורים.", hue: "azure",
    items: [["זרם המציאות", "/reality"], ["מפת המציאות", "/2029/posts?series=reality-map"], ["אור הגאולה", "/or-geula"]] },
  { id: "found", icon: "discovery", name: "תגליות נבחרות", ask: "מה כבר נמצא?", line: "כל ממצא עם המקור שלו.", hue: "rose",
    items: [["ממצאים שפורסמו", "/findings"], ["ספריית הצפנים", "/codes"], ["העולם", "/world"]] },
  { id: "journeys", icon: "journey", name: "מסעות למתחילים", ask: "מאיפה ממשיכים?", line: "צעד אחר צעד, בקצב שלכם.", hue: "sapphire",
    items: [["שבילי שפה", "/category/שבילי-שפה"], ["אהבת תורה", "/book/ahavat-torah"], ["הספרים", "/books"], ["ההיכל", "/heichal"]] },
  { id: "faq", icon: "help", name: "שאלות ותשובות", ask: "מה שואלים בדרך כלל?", line: "תשובות קצרות, עם מקור.", hue: "gold", faq: true, items: [] },
]);
