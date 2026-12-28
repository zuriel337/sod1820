// ROYAL FOUNDATION · the one list of the palace's shared parts (ZURIEL 337, 23.12.2026; package 16).
// DATA ONLY: no React, no colour value, no import of a component. It says WHO OWNS a part, what it means and how to extend it.
// The live library (src/components/foundation2029) draws this list with the real components; no product build imports either of them.
//
//   kind: "shared"  one behaviour and one meaning in every room; extend the owner, do not copy it
//         "room"    the art of one room; registered so others know it exists, never a template that others must follow
//   on:   "main"    the owner file is on main
//         a branch  the part is still being built by the session that owns that branch; nothing is taken from it here
//
// The law of the open palace (Design V2 §14.17) stays above this file: the MEANING, the NAME and the BEHAVIOUR are shared. The form is free.

export const FOUNDATION_FAMILIES = Object.freeze([
  ["shell", "מעטפת", "מה שמחזיק כל חדר: אור, חלוניות, תנועה והתקדמות"],
  ["content", "תוכן", "מה שקוראים ולוחצים: כפתור, תגית, שורה, ביטוי ומספר"],
  ["data", "נתונים", "מה שמראה מידע: ציר זמן, מד, טבעת, נהר"],
  ["discovery", "גילוי", "מה שמוביל הלאה: עץ, מסע, מצפן, אוצר"],
].map(([id, name, about]) => Object.freeze({ id, name, about })));

// Colour is a ROLE. The value of each role in each theme lives only in src/lib/paletteTokens2029.js.
// `text: true` marks a role that carries words, so it must keep 4.5:1 on the page and on the panel in all three themes.
export const COLOR_ROLES = Object.freeze([
  ["brandGold", "--s29-brand-gold", "זהב הכתר", "זהות, מסגרת דקה, מספר חשוב", true],
  ["brandSapphire", "--s29-brand-sapphire", "ספיר", "זכוכית כחולה, עומק של משטח", false],
  ["accent", "--s29-accent", "כחול פעולה", "הפעולה הראשית במסך", false],
  ["accentText", "--s29-accent-text", "תכלת", "קישור וכותרת משנה", true],
  ["accentSecondary", "--s29-accent-secondary", "סגול", "סדרה, רמז ורזיאל", true],
  ["accentDiscovery", "--s29-discovery", "טורקיז", "גילוי חדש והתקדמות", true],
  ["warmAccent", "--s29-warm-accent", "ענבר", "חום, עדכון והדגשה שקטה", true],
  ["successText", "--s29-success", "ירוק", "הצליח ונשמר", true],
  ["dangerText", "--s29-danger", "אדום", "נכשל, או פעולה שאין ממנה חזרה", true],
  ["ink", "--s29-ink", "דיו", "כל טקסט רגיל", true],
  ["inkSoft", "--s29-muted", "דיו שקט", "הסבר והקשר", true],
  ["card", "--s29-panel", "משטח", "רקע של חלונית", false],
  ["pageBg", "--s29-page", "קרקע", "הרקע שמתחת לתמונת החדר", false],
].map(([key, token, name, use, text]) => Object.freeze({ key, token, name, use, text })));

// One action has one name, one symbol and one meaning everywhere. Its place and its shape are free.
// `id` is the functional identity that guidance and tests hold on to (the frame's own ids are in docs/site-action-map-2029.json).
export const ACTIONS = Object.freeze([
  ["gematria.open", "calculator", "גימטריה", "פותחת את חלונית הגימטריה מעל הדף"],
  ["number.open", "number", "דף המספר", "פותחת את המספר בחלונית. מעבר לדף הוא צעד נפרד"],
  ["search.open", "search", "חיפוש", "מחפשת באתר כולו"],
  ["raziel.ask", "conversation", "רזיאל", "שואלת על מה שמוצג עכשיו"],
  ["research.save", "save", "שמירה", "שומרת לאזור האישי. נכשלה? אומרים, ולא מציגים הצלחה"],
  ["research.path", "journey", "הוספה למסע", "מוסיפה תחנה למסע מחקר קיים"],
  ["follow.item", "signal", "מעקב", "מודיעה כשיש חדש. לחיצה נוספת מבטלת"],
  ["share.item", "share", "שיתוף", "משתפת את מה שרואים, עם התמונה שלו"],
  ["copy.text", "copy", "העתקה", "מעתיקה ואומרת שהועתק"],
  ["view.expand", "expand", "הרחבה", "אותו תוכן, יותר מקום"],
  ["view.filter", "filter", "סינון", "מצמצמת, ואומרת כמה נשאר"],
  ["learn.open", "help", "מה זה?", "מסבירה במקום, בלי לצאת מהדף"],
  ["history.back", "back", "חזרה", "חוזרת לאותה נקודה בדיוק"],
  ["issue.report", "issue", "דיווח", "שולחת דיווח על תקלה"],
].map(([id, icon, name, meaning]) => Object.freeze({ id, icon, name, meaning })));

// The states every action and every part must be able to say, in the same words.
export const STATES = Object.freeze([
  ["ready", "מוכן", "אפשר ללחוץ"],
  ["pressed", "נבחר", "הבחירה פעילה. מסומן גם לקורא מסך"],
  ["busy", "בפעולה", "רואים שלב אמיתי ושניות. הכפתור לא זז"],
  ["success", "הצליח", "רק אחרי שהשרת אישר"],
  ["error", "נכשל", "אומרים מה קרה ומה אפשר לעשות"],
  ["locked", "נעול", "השרת סגר. אומרים למה, בלי כפתור מת"],
  ["building", "בבנייה", "היכולת עוד לא נפתחה"],
  ["members", "לחברים", "דורש כניסה לחשבון. אחרי הכניסה חוזרים לכאן"],
  ["empty", "ריק", "אין עדיין חומר, ומה אפשר לעשות במקום"],
].map(([id, name, rule]) => Object.freeze({ id, name, rule })));

// BEHAVIOURS (ZURIEL 337, 24.12.2026): what a person does in every room of the palace. The logic, the words, the keys and the way out are one; the form is free.
//   owner null: no shared owner yet. The rooms keep what they have until one is accepted; nothing is copied from here into a room.
//   Which room already uses the owner is docs/reviews/royal-foundation-library-337-20261223/behaviours.json (read from the code, not from a browser).
export const BEHAVIOURS = Object.freeze([
  ["focus", "focus", "מיקוד במספר", "בוחרים ביטוי אחד, וכל הדף מדבר עליו", "src/lib/research/numberExpressionFocus.js",
    ["המספר נשאר. רק ההקשר מתחלף", "לחיצה נוספת או Esc מבטלות", "המיקוד נשמר במעבר ובחזרה"]],
  ["select", "combinations", "בחירה", "בוחרים אחד מתוך כמה, והתוצאה מתחלפת מיד", "src/components/gematria2029/RoyalMethods2029.jsx",
    ["תמיד יש בחירה אחת פעילה", "חיצים במקלדת מחליפים", "הבחירה מסומנת גם בלי צבע"]],
  ["step", "journey", "קדימה ואחורה", "עוברים בין תחנות באותה סדרה", null,
    ["אחורה מימין, קדימה משמאל", "רואים איפה עומדים וכמה נשאר", "בקצה אומרים שזה הקצה"]],
  ["return", "back", "חזרה מדויקת", "חוזרים בדיוק למקום שממנו יצאנו", "src/components/experience2029/ContextReturnAction2029.jsx",
    ["אותה גלילה ואותו פריט", "הכפתור אומר לאן חוזרים", "המיקוד חוזר לשורה שנפתחה"]],
  ["learn", "help", "מה זה?", "מקבלים הסבר קצר בלי לצאת מהדף", "src/components/experience2029/LearnMark2029.jsx",
    ["אותו שם בכל חדר: מה זה?", "Esc סוגר ומחזיר למקום", "משפט או שניים, ואז דרך להעמיק"]],
  ["guide", "discovery", "הדרכה", "מלווים אדם חדש, תחנה אחר תחנה", null,
    ["לא נפתחת מעצמה", "יוצאים בכל רגע", "זוכרת איפה עצרנו"]],
  ["share", "share", "שיתוף", "רואים מה יישלח, ובוחרים לאן", "src/components/ShareActions.jsx",
    ["רואים את ההודעה לפני ששולחים", "הקישור פותח את אותו מצב", "אומרים כשהועתק"]],
  ["save", "save", "שמירה", "שומרים לאזור האישי, ויודעים אם הצליח", "src/lib/research/usePersonalSave2029.js",
    ["״נשמר״ רק אחרי שהשרת אישר", "נכשל? אומרים, ואותו כפתור מנסה שוב", "גם לאורח נשמר, במכשיר שלו"]],
  ["research", "journal", "מחקר", "לוקחים ממצא להמשך: למסע, להצמדה או להעמקה", "src/components/experience2029/ResearchActions2029.jsx",
    ["שלושה יעדים, אותם שמות", "אומרים לאן זה נכנס", "אפשר לבטל את הפעולה האחרונה"]],
  ["dimension", "depth", "מעבר בין מימדים", "אותו ביטוי, ממבט אחר", "src/components/experience2029/SurfaceMapBar2029.jsx",
    ["הביטוי שנבחר נשאר", "רואים באיזה מימד נמצאים", "חוזרים לאותו מימד"]],
].map(([id, icon, name, does, owner, same]) => Object.freeze({ id, icon, name, does, owner, same: Object.freeze(same) })));

const X = "src/components/experience2029/";
const part = (id, family, kind, name, owner, use, extend, more = {}) =>
  Object.freeze({ id, family, kind, name, owner, on: "main", use, extend, ...more });

export const FOUNDATION_PARTS = Object.freeze([
  // shell
  part("color", "shell", "shared", "צבע לפי תפקיד", "src/lib/paletteTokens2029.js", "כל צבע באתר, בשלוש הערכות", "תפקיד חדש נוסף רק כאן"),
  part("room-light", "shell", "shared", "אור החדר", `${X}royalShell2029.css`, "התמונה והגוון שמבדילים חדר מחדר", "חדר חדש מוסיף ערכים, לא רקע משלו"),
  part("materials", "shell", "shared", "חומרים: אולם, זכוכית, חוט זהב", `${X}royal2029.css`, "משטח, קו ומסגרת", "גוון נבחר בתפקיד, לא בצבע חופשי. אמנות חדשה נכנסת דרך src/lib/royalArtKit2029.js ומחוברת לפי חדר"),
  part("sheet", "shell", "shared", "חלונית", `${X}RoyalSheet2029.jsx`, "כל שאלה או בחירה שנפתחת מעל הדף", "התוכן משתנה. הפתיחה, הסגירה והחזרה קבועות"),
  part("progress", "shell", "shared", "התקדמות", "src/components/CanonicalProgress.jsx", "כל פתיחה, חיפוש ושמירה שנמשכים", "שולחים שלב אמיתי. אין אחוז בלי מדידה"),
  part("waitingLine", "shell", "shared", "פס המתנה", "src/components/WaitingLine.jsx", "חלק של חדר שעדיין מגיע, בשורה אחת", "כותבים מה נטען. הפס והשניות נוספים לבד ואינם מוסיפים גובה"),
  part("reveal", "shell", "shared", "כניסה לתצוגה", `${X}useReveal2029.js`, "הופעה עדינה פעם אחת", "חדר בוחר צורה. המנוע ומצב בלי תנועה משותפים"),
  part("motion", "shell", "shared", "מנוע התנועה של הארמון", `${X}RoyalMotion2029.jsx`, "אור, כנפיים ומעבר בין חדרים", "מנוע אחד לכל האתר"),
  part("symbols", "shell", "shared", "סמלים", `${X}NavigationIcon2029.jsx`, "סמל אחד לכל משמעות", "סמל חדש נכנס לקטלוג עם שם והסבר"),
  // content
  part("button", "content", "shared", "כפתור", `${X}royal2029.css`, "פעולה", "ראשי, זהב ושקט. לא ממציאים רביעי בחדר"),
  part("chip", "content", "shared", "בחירה", `${X}royal2029.css`, "סינון ובחירה מתוך כמה", "גוון לפי סוג התוכן"),
  part("badge", "content", "shared", "תגית", `${X}royal2029.css`, "חדש, עודכן, נעוץ, סוג", "מילה אחת"),
  part("medal", "content", "shared", "מדליון", `${X}royal2029.css`, "סמל, אדם או מקור", "טבעת זהב אחת לכולם"),
  part("coin", "content", "shared", "מטבע", `${X}royal2029.css`, "מספר שעומד לבד", "תמיד לחיץ כשהוא ערך גימטריה"),
  part("field", "content", "shared", "שדה וסימון", `${X}royal2029.css`, "כתיבה ובחירה בטופס", "כותרת גלויה, לא רק רמז בתוך השדה"),
  part("gem", "content", "shared", "ביטוי ומספר", `${X}GemOperand2029.jsx`, "כל גימטריה שמופיעה בטקסט", "שני פקדים, חלונית אחת. המראה נשאר של החדר"),
  part("tile", "content", "shared", "אריח", `${X}RoyalTile2029.jsx`, "כניסה למקום", "כשצריך. לא מיכל חובה לכל תוכן"),
  part("row", "content", "shared", "שורה", `${X}RoyalRow2029.jsx`, "רשימת יעדים עם מצב", "שורה סגורה אומרת למה"),
  part("share", "content", "shared", "שיתוף", "src/components/ShareActions.jsx", "שיתוף של כל דבר", "מאפיינים בלבד"),
  part("reaction", "content", "shared", "תגובה מהירה", "src/components/ReactionBar.jsx", "לב ותגובה", "מאפיינים בלבד"),
  part("person", "content", "shared", "חותם אדם ודרגה", "src/components/contributor2029/ContributorPersonMedallion2029.jsx", "חוקר, כותב או תורם", "על המדליון המשותף"),
  part("closed", "content", "shared", "הודעת סגור", `${X}FeatureClosedNotice2029.jsx`, "אזור שהשרת סגר", "המצב מגיע מהשרת בלבד"),
  part("issue", "content", "shared", "דיווח תקלה", "src/components/IssueReport.jsx", "דיווח מכל מקום", "מאפיינים בלבד"),
  // data
  part("timeline", "data", "shared", "ציר זמן", `${X}Timeline2029.jsx`, "מה קרה ומתי", "תאריך שלא ידוע נכתב כך. העיצוב קשור היום לדף המספר ולפוסט, וחדר שלישי יצטרך להרחיב אותו כאן"),
  part("method-symbol", "data", "shared", "סמל שיטה", "src/components/gematria2029/RoyalMethods2029.jsx", "כל שיטת גימטריה", "הסמל והגוון לפי משפחת השיטה"),
  part("number-sky", "data", "room", "רקיע המספר", "src/components/number2029/RoyalHeroArt2029.jsx", "גוף המספר בדף המספר", "צורה של דף המספר"),
  part("rings", "data", "room", "מצפן החומרים", "src/components/research/ResearchOrbit2029.jsx", "סוגי החומר סביב מרכז אחד", "בשימוש בעולם ובמספר. מועמד למשותף"),
  part("reality-river", "data", "room", "זרם המציאות", "src/components/research/RealityRiver2029.jsx", "תיעודים לפי זמן", "צורה של העולם"),
  part("matrix", "data", "room", "מטריצת האותיות", `${X}ElsRotatingMatrixCard2029.jsx`, "כניסה לצופן", "צורה של הצופן. בדף הבית היא להמחשה בלבד"),
  part("observatory", "data", "room", "חדר התצפית", "src/components/admin2029/room/Observatory2029.jsx", "ניהול: כדורי אור ונהרות", "צורה של הניהול. הכדור והנהר מועמדים למשותף", { on: "claude/blissful-cannon-ef7on8" }),
  // discovery
  part("tree", "discovery", "room", "העץ המלכותי", `${X}RoyalTree337.jsx`, "מעבר בין משפחות, נושאים ומקורות", "צורה של העולם. מועמד לעץ המשותף"),
  part("heichal-tree", "discovery", "room", "עץ ההיכל", "src/components/heichal/HeichalTreeEvidence2029.jsx", "ראיות בתוך ההיכל", "צורה של ההיכל"),
  part("story-river", "discovery", "room", "נהר 16", `${X}River16Story2029.jsx`, "סיפור לאורך תחנות", "צורה של העולם. אותו מנוע לנהרות הבאים"),
  part("palace-me", "discovery", "room", "הארמון שלי", `${X}MyPalace2029.jsx`, "החדרים האישיים", "צורה של האזור האישי"),
]);

// The room keeps its own form. `form` is the art; `open` says what is still free to be designed.
export const ROOMS = Object.freeze([
  ["home", "בית", 0, "אופק ושערים", "רקיע רחב, וכל שער מוביל לחדר פתוח", "main"],
  ["world", "העולם", 3, "עץ אחד ומצפן", "גזע, משפחות ונהרות זמן", "claude/wonderful-pascal-fgxmvz"],
  ["number", "דף המספר", 0, "גוף המספר", "רקיע שנולד מהמספר, והחומר סביבו", "claude/intelligent-keller-isz5c8"],
  ["calculator", "מחשבון", 0, "כתב יד ושולחן עבודה", "המחשבון החדש נבנה בסשן נפרד ואינו כאן", "claude/kind-gates-r0u9j2"],
  ["posts", "פוסטים", 0, "טור קריאה וחוט זהב", "שער מלכותי, ואז קריאה שקטה", "claude/royal-post-hero-337-1798025726"],
  ["heichal", "היכל", 1, "אולם, שערים ועץ", "כל מעבדה היא חדר בתוך האולם", "main"],
  ["els", "צופן", 1, "לוח אותיות", "המטריצה היא החדר עצמו", "main"],
  ["books", "ספרים", 2, "ספר נפתח", "שערי אבן, כריכה ודף אמיתי", "claude/funny-hawking-pk6xrc"],
  ["community", "קהילה", 0, "אנשים וזרם שיחה", "כיכר, נהר ורשת", "claude/royal-community-hub-337-1797618461"],
  ["journey", "מסע החיים", 1, "דרך אישית", "פרטי תמיד. לא מופיע בגוגל", "main"],
  ["me", "האזור שלי", 0, "הארמון שלי", "החדרים שהאדם פתח לעצמו", "main"],
  ["raziel", "רזיאל", 1, "נקודת אור סגולה", "נוכחות אחת בכל האתר, לא עוד חדר", "main"],
  ["control", "ניהול", 0, "חדר תצפית", "ליד כל המחשה יש מסלול ישיר בלי תנועה", "claude/blissful-cannon-ef7on8"],
].map(([id, name, light, form, note, on]) => Object.freeze({ id, name, light, form, note, on })));

// The systems of the World (plan 37, C.1 to C.3). Each one has an owner and an entry. The form belongs to the World session.
const W = "claude/wonderful-pascal-fgxmvz";
export const WORLD_SYSTEMS = Object.freeze([
  ["one-tree", "עץ האחד", "world", "src/components/experience2029/RoyalTree337.jsx", "main", "העץ כתמונה קיים בתצוגת בעלים. הגזע המחבר נבנה בענף העולם"],
  ["families", "משפחות מספרים", "graph", "src/lib/research/worldCapabilityNavigation2029.js", "main", "כל משפחה נפתחת מהמספר ומהעולם"],
  ["series", "סדרות", "signal", "src/components/research/WorldRealm2029.jsx", W, "מוצגות לראשונה בענף העולם"],
  ["topics", "נושאים", "layers", "src/pages/World2029Page.jsx", "main", "נושא נפתח במקום, וחוזרים לאותה נקודה"],
  ["atlas", "אטלס היסטורי", "map", "src/components/research/MapUnitTimeline2029.jsx", "main", "יש ציר אירועים. אטלס כשכבה בעולם עדיין לא הוגדר"],
  ["smart-meter", "המד החכם", "focus", null, null, "אין לו עדיין רכיב. הצורה פתוחה"],
  ["community", "קהילה", "community", "src/components/community2029/communityRoyal2029.css", W, "מתחבר דרך חבילה 18"],
  ["treasury", "אוצר הגלריות", "gallery", "src/components/research/RealityTreasury2029.jsx", W, "אותה תמונה, אותה זהות, בכל מקום"],
  ["reality", "זרם המציאות", "now", "src/components/research/RealityRiver2029.jsx", "main", "העיצוב העליון נעול. הנהר שמתחתיו פתוח"],
  ["hint-river", "נהר הרמזים", "discovery", "src/components/experience2029/River16Story2029.jsx", "main", "נהר 16 חי. הנהרות הבאים על אותו מנוע"],
  ["journeys", "מסעות", "journey", "src/pages/World2029Page.jsx", "main", "החיבור למסעות המחקר שבחשבון מגיע בחבילה 12"],
].map(([id, name, icon, owner, on, note]) => Object.freeze({ id, name, icon, owner, on, note })));
