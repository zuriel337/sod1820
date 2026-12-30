const GALLERY_ROOT = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/Book";

function freezeChapter(chapter) {
  return Object.freeze({
    ...chapter,
    points: Object.freeze(chapter.points || []),
  });
}

function freezeManifest(manifest) {
  return Object.freeze({
    ...manifest,
    readingKeys: Object.freeze(manifest.readingKeys || []),
    chapters: Object.freeze((manifest.chapters || []).map(freezeChapter)),
    intake: manifest.intake ? Object.freeze({ ...manifest.intake, subjects: Object.freeze(manifest.intake.subjects || []), edition: Object.freeze({ ...manifest.intake.edition }), printed: Object.freeze((manifest.intake.printed || []).map(Object.freeze)) }) : null,
    experience: manifest.experience ? Object.freeze(manifest.experience) : null,
  });
}

// `intake` is the one record that a book is received with (bookIntake.js reads it, test/books-intake-2029.test.mjs holds it): the identity of the source, its
// place on the shelf, the edition as its own title page says it, and the printed numbering against the pages of the scan, where it was looked at.
// `status`: verified = place and printing were read on the title page (`page`); partial or open = what is not known is said in `open`, never guessed.
// `record`: the scan in the catalogue of the library that made it, shown to the reader as a link.
// `registered`: the book has its own record in the site's tree. `rooms`: the book has research rooms of its own.
// `journey`: a journey on the site that leaves from the book. `letters` in `printed`: the page numbers are printed in letters.
// `pdfPending`: the file is not in the storage of the site yet, so the step "source" of the preparation is not counted.
// `subjects`: what the book is tied to in that tree ("number:1820"), copied from a tie that is already there and never guessed.
const BOOK_READER_MANIFESTS = Object.freeze({
  "ahavat-torah": freezeManifest({
    slug: "ahavat-torah",
    title: "אהבת תורה",
    author: "ר׳ פנחס זלמן הלוי סג״ל איש הורוויץ",
    language: "עברית",
    pdfPages: 99,
    pdfUrl: `${GALLERY_ROOT}/Hebrewbooks_org_5635.pdf`,
    pdfRenderer: "controlled_page",
    pdfSha256: "895e9a720d984adf8ea453b644e3f6d0864e101238f348f418aa5fafa20e9c8b",
    pdfBytes: 2078469, largestImage: 5896000,
    pageTextUrl: "/book-data/ahavat-torah.page-text.json",
    commentaryUrl: "/book-data/ahavat-torah.commentary.json",
    intake: { identity: "book:hebrewbooks:5635", shelf: ["flagship", 1], registered: true, subjects: ["number:1820"], rooms: "/book/ahavat-torah/museum",
      edition: { line: "פודגורזה שליד קרקוב, תרס״ה (1905)", scan: "הצילום מ־HebrewBooks", record: { id: "5635", url: "https://hebrewbooks.org/5635" }, status: "verified", page: 1 },
      printed: [{ from: 6, to: 43, first: 1, run: "חלק א׳" }, { from: 46, to: 99, first: 1, run: "חלק ב׳" }] },
    introduction: "ספר מחקרי־מספרי רחב הבוחן את התורה דרך ספירות אותיות ותיבות, משפחות מספרים, מסורות מניין וטבלאות. כדאי לקרוא אותו כמפת מאגרים: כל טבלה היא יחידה בפני עצמה, ולא כל תוצאה זהה נוצרת באותה שיטה.",
    readingKeys: ["לזהות בכל עמוד מה נספר ומהי יחידת הספירה", "להפריד בין טבלת מקור לבין חישוב או פרשנות", "להשתמש במפת המאגרים כדי לחזור לעמוד המדויק"],
    chapters: [
      { id: "opening", title: "שער הספר והנחת היסוד", from: 1, to: 8, guide: "הפתיחה מציגה את זהות הספר ואת משפחת 1820 כציר מרכזי. זהו המקום להבין כיצד המחבר עובר משמות ומילים אל מבנים מספריים.", points: ["זהות הספר והמחבר", "שם ה׳ ומשפחת 1820", "הבדל בין מקור לחישוב"] },
      { id: "number-families", title: "משפחות מספרים ודוברים", from: 9, to: 24, guide: "כאן מתחילה הצטברות של אוכלוסיות ספירה שונות. מספר שחוזר אינו בהכרח אותו מאגר; צריך לקרוא את הכותרת, היחידה וההקשר של כל טבלה.", points: ["1820 לעומת 1830", "דוברים ואוכלוסיות", "סכום זהה אינו שיטה זהה"] },
      { id: "roots", title: "שורשים, מסורות וייחוסים", from: 25, to: 34, guide: "החטיבה קושרת בין מסורות, ייחוסים ורשימות שורשים. מומלץ לעקוב אחרי השאלה מי מיוחס למה ואיזה מניין נטען בכל יחידה.", points: ["אוריין תליתאי", "רשימות שורשים", "ייחוס לעומת ספירה"] },
      { id: "letters", title: "אותיות לפי פרשה וספר", from: 35, to: 43, guide: "זהו לב הטבלאות הגדולות: עשרים ושתיים אותיות נבחנות לאורך פרשות וספרים, ולאחר מכן מופיעים סיכומי תיבות ואותיות.", points: ["טבלת כ״ב אותיות", "תיבות לפי פרשה", "סכומי תורה ומגילות"] },
      { id: "systems", title: "מערכות מניין והשוואה", from: 44, to: 68, guide: "הקריאה כאן עוברת בין מערכות שונות. לפני כל מספר יש לזהות את בסיס הנתונים, את דרך האיסוף ואת גבול הטענה של המחבר.", points: ["אוכלוסיות שונות", "השוואות בין טבלאות", "שמירת ההקשר של כל מספר"] },
      { id: "moses-mitzvot", title: "משה, מצוות ושרשראות", from: 69, to: 80, guide: "החטיבה מרכזת מניינים סביב משה, מצוות ומסורות רצף. היא שימושית במיוחד להבנת המעבר ממניין מקומי לטענה על מכלול.", points: ["משה · 647", "עשה · 248", "מסורות ושרשראות"] },
      { id: "closing", title: "חטיבות הסיום ולוח התיקונים", from: 81, to: 99, guide: "הסיום כולל יחידות נוספות ולוח תיקונים. לוח התיקונים הוא חלק מן המקור: הוא מראה היכן המחבר או העורך סימנו צורך בבדיקה חוזרת.", points: ["יחידות הסיום", "לוח תיקונים בעמוד 99", "חזרה לעמוד המקור לפני מסקנה"] },
    ],
    experience: { label: "פתח את מערכת אהבת תורה", href: "/2029/control?surface=ahavat-torah-system" },
  }),
  "daat-tevunot": freezeManifest({
    slug: "daat-tevunot", pdfSha256: "3c0520d819875f62ace6bf5b55b5074cabbe62a5a9331ca64a1e58d2ac73935c", pdfBytes: 344322, largestImage: 0,
    title: "דעת תבונות",
    author: "רבי משה חיים לוצאטו (הרמח״ל)",
    language: "עברית",
    pdfPages: 99,
    pdfUrl: `${GALLERY_ROOT}/daat-tevunot-site-edition.pdf`,
    pageTextUrl: "/book-data/daat-tevunot.page-text.json",
    commentaryUrl: "/book-data/daat-tevunot.commentary.json",
    internalMapUrl: "/book-data/daat-tevunot.internal-map.json",
    intake: { identity: "book:daat-tevunot", shelf: ["wisdom", 1], registered: true,
      edition: { line: "מהדורת האתר, 195 סעיפים", scan: "הוקלד ועומד באתר, ואינו צילום של דפוס", typed: true, status: "open", page: 1, open: "המהדורה ההיסטורית שעליה נשען הנוסח עוד לא נקבעה" },
      parts: true,
      words: { site: "ויקיטקסט", page: "דעת תבונות שלם", revision: "https://he.wikisource.org/w/index.php?oldid=2904949", date: "20.2.2025", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.he",
        changed: ["הדברים חולקו לפסקאות", "הוסרו סימני עיצוב", "בסעיף קסז הושמט מן הקריאה משפט אחד, והוא מוצג לידה", "מסוף סעיף מב הוסרה כותרת של קובץ שמע, והיא רשומה שם בהערת מקור"],
        said: { s42: "בדף המקור כתובות אחרי הסעיף המילים ״דעת תבונות מג-מו״. הן כותרת של קובץ שמע ואינן מדברי הספר, ולכן אינן מוצגות בקריאה. בעמודי המהדורה הן אינן מופיעות.", s146: "הפסקה המסומנת, על המצב החמישי, נמצאת בוויקיטקסט ואינה מופיעה בעמודי המהדורה.", s167: "המשפט הזה מופיע אחרי דברי הנשמה גם בוויקיטקסט וגם בעמודי המהדורה, ובסופו האות B. לא נקבע אם הוא מדברי הספר או הערה של עורך, ולכן הוא מוצג כאן ולא בתוך הדברים.", s195: "אחרי סוף הספר נדפסה במהדורה הערה של העורך." } } },
    introduction: "דיאלוג שיטתי בין הנשמה לשכל על תכלית האדם, הנהגת הייחוד, גוף ונשמה, הסתר וגילוי, הנהגת המשפט ונבואה. הדרך הקלה לקרוא היא לעקוב אחרי תשעת ענפי השיחה ולא לנסות לפתור את כל 195 הסעיפים בבת אחת.",
    readingKeys: ["מי מדבר עכשיו — הנשמה או השכל", "לאיזה ענף הנהגה שייך הסעיף", "מהו הכלל שהסעיף מוסיף למהלך הכולל"],
    chapters: [
      { id: "opening", title: "השאלה הגדולה", from: 1, to: 7, guide: "הספר נפתח בבקשה להבין את יסודות האמונה וההשגחה. הנשמה מבקשת כללים שיאפשרו לחיות עם השאלות בלי להעמיד פנים שכל פרט כבר פתור.", points: ["תכלית האדם", "חיסרון ושלמות", "מה בדיוק מבקשת הנשמה להבין"] },
      { id: "unity", title: "הנהגת הייחוד", from: 8, to: 24, guide: "לצד המשפט הנראה לעין פועל מהלך כולל: הבריאה אינה נשארת מפורדת והרע אינו בעל קיום עצמאי ונצחי.", points: ["גילוי הייחוד", "מקום הרע", "הכיוון הכולל של ההיסטוריה"] },
      { id: "body-soul", title: "גוף, נשמה ותחיית המתים", from: 25, to: 33, guide: "הגוף והנשמה שותפים לעבודה ולשכר, והקשר ביניהם משתנה בשלבים עד להשלמת האדם כולו.", points: ["עבודת הגוף והנשמה", "זיכוך וגמול", "תחיית המתים"] },
      { id: "concealment", title: "הסתר, הארה ומדרגות", from: 34, to: 38, guide: "הסתר והארה הם אופני הנהגה המעצבים את מצבי האדם. הספר ממפה מעבר הדרגתי בין מדרגות, ולא קפיצה אחת מחושך לאור.", points: ["הסתר פנים", "הארת פנים", "מדרגות שליטת הנשמה"] },
      { id: "influence", title: "שפע, טוב ורע", from: 39, to: 46, guide: "הדיון מבדיל בין יצירת הטוב לבין הופעת הרע ומתאר כיצד השפעה, צמצום והעדר מולידים מצבים שונים.", points: ["השפעה וקבלה", "חיסרון והפסד", "הרע אינו מקור מקביל"] },
      { id: "repair", title: "מבנה הבריאה וסדר התיקון", from: 47, to: 60, guide: "חלקי הבריאה נקראים כמבנה מקושר. התיקון הוא תהליך בעל גבולות, סדר ותכלית כוללת.", points: ["הפרט והכלל", "גבולות הרע", "המעבר מקלקול לתיקון"] },
      { id: "judgment", title: "הנהגת המשפט", from: 61, to: 89, guide: "זהו הענף הרחב של שכר ועונש, מידות ההנהגה, זמן ותיקון כללי. אפשר להבין את הכללים בלי לטעון שיודעים את הסיבה הנסתרת לכל מאורע פרטי.", points: ["שכר ועונש", "מצב המקבל והזמן", "משפט בתוך מהלך כללי"] },
      { id: "prophecy", title: "נבואה, דמות ומראה", from: 90, to: 96, guide: "המראה הנבואי הוא אמצעי של השגה. צריך להבחין בין הדמות הנראית, הלבוש והסמל לבין המציאות שהם מייצגים.", points: ["מראה ונמשל", "צורה ולבוש", "מדרגת משה"] },
      { id: "closing", title: "סוד הבריאה והחתימה", from: 97, to: 99, guide: "הסיום מבחין בין אופן הפעולה האלוהית שאינו בידינו לבין הסדר, התכלית והיחסים שאפשר לחקור.", points: ["יש מאין", "גבול הידיעה", "חתימת המסע"] },
    ],
    experience: { label: "פתח את עץ דעת תבונות", href: "/2029/control?surface=daat-tevunot-tree" },
  }),
  "sefer-yetzirah": freezeManifest({
    slug: "sefer-yetzirah", pdfSha256: "2cc0710667dde3db94745b4f652d4b2e3eb8ea9c64424ab52f1f2ce44281c13a", pdfBytes: 51714643, largestImage: 1227000, pdfMapUrl: "/book-data/sefer-yetzirah.pdf-map.json",
    title: "ספר יצירה",
    author: "מיוחס לאברהם אבינו ע״ה",
    language: "עברית",
    pdfPages: 220,
    pdfUrl: `${GALLERY_ROOT}/Sefer%20Yetsirah.pdf`,
    pageTextUrl: "/book-data/sefer-yetzirah.page-text.json",
    commentaryUrl: "/book-data/sefer-yetzirah.commentary.json",
    intake: { identity: "book:sefer-yetzirah-9perushim", shelf: ["foundation", 1], registered: true, parts: true, leaf: 0.818,
      edition: { line: "ורשה, דפוס האחים לעווין־עפשטיין", scan: "הצילום מספריית האוניברסיטה ע״ש סנקנברג, פרנקפורט", record: { id: "9020718", url: "https://sammlungen.ub.uni-frankfurt.de/judaicaffm/content/titleinfo/9020718" }, status: "partial", page: 5, open: "שנת ההדפסה אינה כתובה בשער. הספרייה משערת: סביב 1884" },
      printed: [{ from: 5, to: 152, first: 1, run: "מניין ראשון" }, { from: 153, to: 216, first: 1, run: "מניין שני" }] },
    introduction: "כרך משולב של ספר יצירה עם תשעה קולות פרשניים, ספר חכמוני, פירושי הגר״א ופרי יצחק, לוחות שערים ונספחים. המקור אינו טקסט יחיד רציף בלבד; בכל טווח צריך לזהות איזה חיבור ואיזה מפרש נמצאים מול העיניים.",
    readingKeys: ["עשר ספירות וכ״ב אותיות הן שני צירים משלימים", "שלוש אמות, שבע כפולות ושתים־עשרה פשוטות בונות את מפת האותיות", "יש להבחין בין נוסח הספר לבין כל אחד מן הפירושים"],
    chapters: [
      { id: "cover", title: "מעטפת הכרך והשער", from: 1, to: 6, guide: "הכריכה והשער מציגים את זהות הכרך ואת ריבוי הפירושים שבתוכו.", points: ["זהות המהדורה", "רשימת המפרשים", "מפת הכרך"] },
      { id: "prefaces", title: "הקדמות הראב״ד ובוטריל", from: 7, to: 28, guide: "שתי הקדמות מכינות את שפת הקריאה לפני תחילת הגוף המשולב של המשניות והמפרשים.", points: ["שפת היצירה", "הכנה לגוף המשולב", "שני קולות פתיחה"] },
      { id: "sefirot", title: "פרק ראשון · עשר ספירות", from: 29, to: 75, guide: "הגוף המשולב נפתח בעשר ספירות בלימה, בעומקים וביחס שבין ספר, ספר וסיפור.", points: ["עשר ולא תשע", "עומק ראשית ואחרית", "נוסח ופירושים במקביל"] },
      { id: "letters", title: "פרקים ב׳–ו׳ · מערכת האותיות", from: 76, to: 124, guide: "האותיות נעשות מערכת: קול ופה, צירוף והמרה, שלוש אמות, שבע כפולות, שתים־עשרה פשוטות וחתימת המהלך.", points: ["כ״ב אותיות יסוד", "אמ״ש · בג״ד כפר״ת · פשוטות", "עולם · שנה · נפש"] },
      { id: "chachmoni", title: "ספר חכמוני", from: 125, to: 152, guide: "ר׳ שבתי דונולו פותח באדם כעולם קטן וממשיך בפירוש שיטתי לששת פרקי ספר יצירה.", points: ["האדם כמיקרוקוסמוס", "פירוש רציף", "תלי · גלגל · לב"] },
      { id: "gra", title: "הגר״א ופרי יצחק", from: 153, to: 203, guide: "מהדורה מקבילה עם שני פירושים, ליקוטים ולוח רל״א השערים. זהו טווח מרכזי לקריאה מבנית וחזותית.", points: ["ל״ב נתיבות", "שני פירושים מקבילים", "רל״א שערים"] },
      { id: "appendices", title: "דיאגרמות, נתיבות ונוסחה ישנה", from: 204, to: 220, guide: "הסיום מרכז דיאגרמות, נתיבות, חיבורים קצרים ונוסחה ישנה. יש לקרוא כל יחידה כנספח נפרד ולא כהמשך אוטומטי של אותו קול.", points: ["דיאגרמות ספירות ושערים", "פירוש המיוחס לאר״י", "נוסחה ישנה וחתימת הכרך"] },
    ],
    experience: { label: "פתח את עולם ספר יצירה", href: "/2029/control?surface=sefer-yetzirah-world" },
  }),
  "sefer-raziel-hamalach": freezeManifest({
    slug: "sefer-raziel-hamalach", pdfSha256: "7baadad4a953ba676219000943dcfb4d37e95df6a1fcd587688a70f686154bd6", pdfBytes: 5913576, largestImage: 9811413,
    title: "ספר רזיאל המלאך",
    author: "כרך קבלי רב־שכבתי",
    language: "עברית",
    pdfPages: 90,
    pdfUrl: `${GALLERY_ROOT}/Hebrewbooks_org_23968.pdf`,
    pageTextUrl: "/book-data/sefer-raziel-hamalach.page-text.json",
    commentaryUrl: "/book-data/sefer-raziel-hamalach.commentary.json",
    intake: { identity: "book:hebrewbooks:23968", shelf: ["foundation", 3], registered: true,
      edition: { line: "אמסטרדם, תס״א (1701)", scan: "הצילום מ־HebrewBooks", record: { id: "23968", url: "https://hebrewbooks.org/23968" }, status: "verified", page: 1 },
      printed: [{ from: 1, to: 90, first: 1, leaf: true }] },
    introduction: "אוסף רב־שכבתי העוסק בשמות, אותיות וקולות, מלאכים, זמן, כיוונים, מזלות, קוסמולוגיה וחומר מעשי. המפתח להבנה הוא לאחד את המפה — אך לא להשטיח את היחידות השונות לקול מחבר אחד.",
    readingKeys: ["לזהות באיזה חיבור פנימי נמצאים", "להבדיל בין רשימת שמות לבין הליך הפקה", "לקרוא תרשים או קמע כייצוג חזותי המחובר לעמודו"],
    chapters: [
      { id: "opening", title: "שער ומבנה האוסף", from: 1, to: 3, guide: "עמודי הפתיחה מכניסים לכרך מורכב המאגד כמה שכבות וחיבורים פנימיים.", points: ["זהות הדפוס", "אוסף ולא קול יחיד", "מפת החיבורים"] },
      { id: "time-angels", title: "זמן, כיוונים ומחנות", from: 4, to: 13, guide: "טבלאות וקשרים בין תקופות, חודשים, ימים, מזלות, כוכבי לכת, רוחות ושמות מלאכים.", points: ["זמן ומזל", "כיוונים ורוחות", "מחנות ושמות"] },
      { id: "letters-voices", title: "אותיות וקולות", from: 14, to: 23, guide: "האותיות והקולות נקראים כמנגנון צירוף. בעמוד 20 מופיע מוקד 174 הקולות.", points: ["אותיות פשוטות וכפולות", "ניקוד וקול", "קע״ד · 174 קולות"] },
      { id: "inner-works", title: "החיבורים הפנימיים", from: 24, to: 46, guide: "טווח מעבר בין שכבות האוסף. יש להיעזר בכותרות הפנימיות ולשמור את זהות כל יחידה בזמן הקריאה.", points: ["ספר המלבוש", "סודי רזיא", "מעשה בראשית ושיעור קומה"] },
      { id: "names", title: "שמות ע״ב, מ״ב וכ״ב", from: 47, to: 58, guide: "הכרך מציג מערכי שמות לצד דרכי גזירה וסידור. הרשימה וההליך הם שתי שכבות שונות של אותו מקור.", points: ["72 שלשות", "שם מ״ב", "שם כ״ב"] },
      { id: "procedures", title: "הליכים וייצוגים", from: 59, to: 66, guide: "חישוב, חיבור, ציור, חילוף, היפוך וניקוד מופיעים כמשפחות פעולה סביב אותיות ושמות.", points: ["חילוף והיפוך", "ציור וסידור", "הליך לעומת תוצאה"] },
      { id: "cosmos", title: "קוסמולוגיה וחומר מסיים", from: 67, to: 90, guide: "הסיום חוזר אל רקיעים, שערים ומבנים קוסמולוגיים ומשלב חומר מעשי ושמות. כל תרשים נשאר קשור לעמוד המקור שלו.", points: ["רקיעים ושערים", "חומר מעשי", "חתימת הכרך"] },
    ],
  }),
  "sefer-hapliah": freezeManifest({
    slug: "sefer-hapliah", pdfSha256: "92cb911c36cb1b9c2b3e80607c36455178ae89e3831611bf31da042f5d54bf08", pdfBytes: 11476309, largestImage: 5896000,
    title: "ספר הפליאה",
    author: "מקור קבלי קדום",
    language: "עברית",
    pdfPages: 327,
    pdfUrl: `${GALLERY_ROOT}/Hebrewbooks_org_6355.pdf`,
    pageTextUrl: "/book-data/sefer-hapliah.page-text.json",
    commentaryUrl: "/book-data/sefer-hapliah.commentary.json",
    intake: { identity: "book:hebrewbooks:6355", shelf: ["foundation", 4], registered: true,
      edition: { line: "פשמישל, תרמ״ד (1883), הדפסה שנייה אחרי קוריץ", scan: "הצילום מ־HebrewBooks", record: { id: "6355", url: "https://hebrewbooks.org/6355" }, status: "verified", page: 1 },
      printed: [{ from: 10, to: 179, first: 1, leaf: true, run: "מניין ראשון" }, { from: 180, to: 327, first: 1, leaf: true, run: "מניין שני" }] },
    introduction: "כרך רחב שבו לשון, אותיות, צורות ופעולות מחקריות חוזרות בהקשרים רבים. מפת הקריאה הנוכחית מכוונת להתמצא בכרך ולזהות משפחות של ייצוגים ופעולות; היא אינה מחליפה תוכן עניינים מדעי מלא.",
    readingKeys: ["לזהות את הטקסט או האות שעליהם מתבצעת הפעולה", "לשאול האם מדובר במילוי, חילוץ, צירוף או סידור", "להפריד בין פעולת המקור לבין הפרשנות שניתנת לה"],
    chapters: [
      { id: "witness", title: "מעטפת העד והקדמות", from: 1, to: 9, guide: "שער העותק, ההסכמות והקדמות המהדורה מובילים אל גוף החיבור. אלה שכבות של העד המודפס, ולכן קוראים אותן בנפרד מדברי הספר.", points: ["זהות העד והמהדורה", "הסכמות והקדמות", "המעבר אל גוף הספר"] },
      { id: "bereshit", title: "״ברא אלהים״ — אותיות, שמות וספירות", from: 10, to: 83, guide: "גוף הספר נפתח בעמוד 10 במילים ״ברא אלהים״ ומפרק את לשון בראשית לאותיות, שמות, מידות ויחסי השפעה.", points: ["לשון הפסוק", "אותיות ושמות", "ספירות ויחסי השפעה"] },
      { id: "light", title: "אור, יום ולילה", from: 84, to: 92, guide: "הדיון עובר אל פעולת הבריאה, האור והחושך, היום והלילה וסדר הערב והבוקר.", points: ["אור וחושך", "יום, לילה, ערב ובוקר", "דין ורחמים"] },
      { id: "palaces", title: "היכלות, כיסא, גלגלים ומחנות", from: 93, to: 101, guide: "המקור מתאר כיסא, היכלות, רקיעים, גלגלים ומחנות. המפה מסדרת את רצף התיאור ואינה מוסיפה מבנה שאינו בדף.", points: ["כיסא והיכלות", "גלגלים ורקיעים", "מחנות וסדרי השפעה"] },
      { id: "creation-days", title: "ימי הבריאה — מים, ארץ ומאורות", from: 102, to: 107, guide: "מן היום השני ועד בריאת התנינים ונפש החיה, הספר קורא את ימי הבריאה דרך מים ואש, קווים, מאורות וברואים.", points: ["מים ואש", "ימי הבריאה", "מאורות וברואים"] },
      { id: "human-image", title: "בריאת האדם, צלם וגוף", from: 108, to: 179, guide: "מן האמירה על בריאת האדם ועד ״ויכלו השמים״, הדיון קושר צלם, גוף, נפש ואיברים למבנה העולם.", points: ["צלם האדם", "גוף, נפש ואיברים", "אדם כעולם קטן"] },
      { id: "generations-heaven-earth", title: "״אלה תולדות השמים והארץ״", from: 180, to: 219, guide: "יחידה חדשה נפתחת בעמוד 180 בפסוק ״אלה תולדות השמים והארץ״ וממשיכה אל יצירת האדם, גן עדן והיחס בין איש לאשה.", points: ["תולדות שמים וארץ", "יצירת האדם וגן עדן", "איש ואשה"] },
      { id: "torah-law", title: "פסוק, הלכה ומידות הדין", from: 220, to: 276, guide: "רצף הדרשות מחבר בין פסוקי בראשית, מצוות, קל וחומר, גזרה שווה וכללי דיון הלכתיים כחלק ממהלך הביאור.", points: ["פסוק והלכה", "כללי לימוד", "דין, מצווה ומידה"] },
      { id: "serpent", title: "האדם, האשה, העץ והנחש", from: 277, to: 292, guide: "מ״ויהיו שניהם ערומים״ אל הנחש ועץ הדעת, הספר קורא את הסיפור כמהלך של חיבור, בחירה ופירוד.", points: ["אדם ואשה", "הנחש ועץ הדעת", "חיבור, פירוד ובחירה"] },
      { id: "cain-abel", title: "קין, הבל ודין המעשה", from: 293, to: 309, guide: "הדיון עובר ללידת קין והבל, לקרבנות, לרצח ולבירור הדין והאחריות סביב המעשה.", points: ["קין והבל", "קרבן ורצח", "דין ואחריות"] },
      { id: "adam-noah", title: "תולדות אדם, חנוך ונח — חתימה", from: 310, to: 327, guide: "תולדות האדם, דמות חנוך ולידת נח מובילות אל חתימת פרשת בראשית ואל איסוף מהלכי הספר.", points: ["תולדות אדם", "חנוך ונח", "חתימת פרשת בראשית"] },
    ],
  }),
  "sefer-habahir": freezeManifest({
    slug: "sefer-habahir", pdfSha256: "b099f2298525c71e7abd45e6132610525fef7ccb8a8f3be338cf4e2404a57067", pdfBytes: 4362696, largestImage: 21663744,
    title: "ספר הבהיר",
    author: "מיוחס לרבי נחוניא בן הקנה · עם פירוש אור הגנוז",
    language: "עברית",
    pdfPages: 48,
    pdfUrl: `${GALLERY_ROOT}/Sefer_HaBahir_1883.pdf`,
    pageTextUrl: "/book-data/sefer-habahir.page-text.json",
    commentaryUrl: "/book-data/sefer-habahir.commentary.json",
    intake: { identity: "book:sefer-habahir-1883", shelf: ["foundation", 2], registered: true,
      edition: { line: "וילנה, דפוס ראם, תרמ״ג (1883), עם פירוש אור הגנוז", scan: "הצילום של הספרייה הלאומית עם Google, מעותק שהיה בספריית הקהילה היהודית בברלין", status: "verified", page: 3, open: "תנאי השימוש בצילום השלם של העותק הזה עוד לא אושרו" },
      printed: [{ from: 5, to: 44, first: 1 }] },
    introduction: "ספר קצר ודחוס הבנוי ממאמרים ומשלים, ולצדו פירוש אור הגנוז במהדורה הזאת. הדרך הקלה לקריאה היא להתקדם ביחידות קצרות, לזהות את המשל ואת הנמשל, ולשמור בנפרד את לשון הבהיר ואת דברי הפירוש.",
    readingKeys: ["לקרוא מאמר אחד בכל פעם", "להפריד בין גוף הבהיר לפירוש אור הגנוז", "לזהות מתי מספר, אות או דמות משמשים כמבנה רעיוני"],
    chapters: [
      { id: "opening", title: "פתיחת ספר הבהיר", from: 1, to: 8, guide: "עמודי הפתיחה מכניסים אל שפת המאמרים הקצרים, השאלות והמשלים.", points: ["יחידות קצרות", "שאלה ותשובה", "משל ונמשל"] },
      { id: "light-letters", title: "אור, אותיות ומאמרים", from: 9, to: 16, guide: "הקריאה מתמקדת בדימויי אור ובתפקידן של אותיות ומילים בבניית המשמעות.", points: ["אור והסתר", "אותיות", "מעבר מלשון למבנה"] },
      { id: "numbers-measures", title: "מספרים, מידות ומבנים", from: 17, to: 24, guide: "מספרים ומידות מופיעים כדרך לארגן יחסים. יש לקרוא אותם בתוך המאמר ולא כמילון מנותק.", points: ["עשר ול״ב", "מידות ויחסים", "הקשר המאמר"] },
      { id: "commentary", title: "גוף הספר ופירוש אור הגנוז", from: 25, to: 43, guide: "בעמודים אלה גוף הספר והפירוש הנלווה מופיעים יחד. הטקסט המרכזי וההגהות הדחוסות הם שתי שכבות קריאה שונות.", points: ["לשון הבהיר", "אור הגנוז בשוליים", "שתי שכבות באותו עד"] },
      { id: "ending", title: "קולופון, עורך וחתימה", from: 44, to: 48, guide: "עמודי הסיום מוסיפים את דבר העורך, נתוני העדות והקולופון. הם חיוניים להבנת המהדורה שממנה קוראים.", points: ["דבר אל הקורא", "זהות המהדורה", "קולופון ופרטי העותק"] },
    ],
  }),
  "maamar-esther": freezeManifest({
    slug: "maamar-esther", pdfSha256: "13d7f49433628f75b91742fb44a38e0d848fed468ccc46f0ff7e71111e658e72", pdfBytes: 5102096, largestImage: 8039778,
    title: "מאמר אסתר",
    author: "רבי שלמה קלוגר",
    language: "עברית",
    pdfPages: 84,
    pdfUrl: `${GALLERY_ROOT}/Hebrewbooks_org_33050.pdf`,
    pageTextUrl: "/book-data/maamar-esther.page-text.json",
    commentaryUrl: "/book-data/maamar-esther.commentary.json",
    internalMapUrl: "/book-data/maamar-esther.internal-map.json",
    intake: { identity: "book:hebrewbooks:33050", shelf: ["wisdom", 2], registered: false,
      edition: { line: "ברודי, תרע״ב", scan: "הצילום מ־HebrewBooks", record: { id: "33050", url: "https://hebrewbooks.org/33050" }, status: "verified", page: 1, open: "עמודים 56, 57, 60 ו־61 של הדפוס חסרים בצילום" },
      printed: [{ from: 9, to: 63, first: 1 }, { from: 64, to: 65, first: 58 }, { from: 66, to: 84, first: 62 }] },
    introduction: "פירוש רציף למגילת אסתר מאת רבי שלמה קלוגר, הערוך לפי סדר עשרת פרקי המגילה. המחבר פותח בקושיה על פסוק או מאמר חז״ל, משווה מקורות ומפתח מהלך למדני שמחבר בין פשט, מדרש והלכה.",
    readingKeys: ["לזהות תחילה את הפסוק או מאמר חז״ל שעליו נפתח הדיון", "לעקוב אחר הקושיה, המקורות והתשובה כשלבים נפרדים", "לשמור את מהלך הפירוש בתוך פרק המגילה והעמוד המדויק"],
    chapters: [
      { id: "edition", title: "שער, הקדמות ודברי המהדיר", from: 1, to: 4, guide: "שער דפוס ברודי תרע״ב, הקדמת בן המחבר ודברי המהדיר מציגים את זהות הספר, את דרך הוצאתו ואת היחס לכתבי רבי שלמה קלוגר.", points: ["זהות החיבור והמחבר", "ברודי תרע״ב", "קול המוציא לאור והמהדיר"] },
      { id: "opening", title: "פתיחה למאמר אסתר", from: 5, to: 8, guide: "פתיחה למדנית מכינה את הקריאה במגילה דרך מרדכי, המן, מחצית השקל, העומר ומאמרי חז״ל שעליהם ייבנה הפירוש.", points: ["מפת המקורות", "מרדכי והמן", "דרך הקושיה והתשובה"] },
      { id: "chapter-1", title: "פרק א׳ · אחשורוש, המשתה וושתי", from: 9, to: 24, guide: "הפירוש עוקב אחר מלכות אחשורוש, המשתה, כלי המקדש, ושתי ועצת ממוכן, ומשלב מדרשים ודיונים הלכתיים בתוך סדר הפסוקים.", points: ["מלכות אחשורוש", "המשתה וכלי המקדש", "ושתי ועצת ממוכן"] },
      { id: "chapter-2", title: "פרק ב׳ · אסתר בבית המלך", from: 25, to: 36, guide: "בחירת אסתר, יחסיה עם מרדכי, הסתרת המולדת ופרשת בגתן ותרש נקראים כמהלך אחד של השגחה, בחירה והכנה להצלה.", points: ["לקיחת אסתר", "מרדכי ואסתר", "בגתן ותרש"] },
      { id: "chapter-3", title: "פרק ג׳ · עליית המן והגזירה", from: 37, to: 42, guide: "עליית המן, סירוב מרדכי להשתחוות, הפור והאיגרות להשמדת היהודים נבחנים דרך שאלת המניע, הזמן והאחריות.", points: ["גדולת המן", "מרדכי לא יכרע", "הפור והגזירה"] },
      { id: "chapter-4", title: "פרק ד׳ · הצום ושליחות אסתר", from: 43, to: 50, guide: "אבלו של מרדכי, חילופי הדברים עם אסתר, כינוס היהודים והכניסה אל המלך מציבים את המתח בין סכנה, חובה והצלה.", points: ["אבל וצעקה", "לך כנוס את כל היהודים", "ובכן אבוא אל המלך"] },
      { id: "chapter-5", title: "פרק ה׳ · אסתר לפני המלך ועצת זרש", from: 51, to: 55, guide: "אסתר נכנסת אל המלך, מזמינה את אחשורוש והמן למשתים, ואילו המן וזרש מכינים את העץ למרדכי.", points: ["הושטת השרביט", "משתי אסתר", "עצת זרש והעץ"] },
      { id: "chapter-6", title: "פרק ו׳ · נדודי השינה וכבוד מרדכי", from: 56, to: 61, guide: "ספר הזיכרונות הופך את המהלך: המן בא לבקש לתלות את מרדכי ונדרש דווקא להוליכו בכבוד ברחוב העיר.", points: ["נדדה שנת המלך", "ספר הזיכרונות", "ככה יעשה לאיש"] },
      { id: "chapter-7", title: "פרק ז׳ · חשיפת המן ונפילתו", from: 62, to: 64, guide: "במשתה השני אסתר חושפת את הגזירה ואת זהות הצר; המן נופל והעץ שהכין למרדכי נעשה מקום תלייתו.", points: ["המשתה השני", "איש צר ואויב", "תליית המן"] },
      { id: "chapter-8", title: "פרק ח׳ · בית המן והאיגרות השניות", from: 65, to: 69, guide: "בית המן עובר לאסתר, מרדכי מקבל את טבעת המלך ונכתבות איגרות חדשות המאפשרות ליהודים לעמוד על נפשם.", points: ["בית המן", "טבעת המלך", "האיגרות השניות"] },
      { id: "chapter-9", title: "פרק ט׳ · ההצלה וקביעת פורים", from: 70, to: 82, guide: "המלחמה, הניצחון, ימי המשתה והמשלוח, כתיבת המגילה וקביעת פורים לדורות נקראים כמעבר מסכנה לזיכרון מחייב.", points: ["ונהפוך הוא", "משתה ומשלוח מנות", "קביעת ימי הפורים"] },
      { id: "chapter-10", title: "פרק י׳ · חתימת המגילה", from: 83, to: 84, guide: "המס והפסוקים האחרונים מרכזים את גדולת אחשורוש ומרדכי וחותמים את שאלת הנהגת המלכות וטובת העם.", points: ["מס המלך", "גדולת מרדכי", "דורש טוב לעמו"] },
    ],
  }),
  "bentov-brief-tour-higher-consciousness": freezeManifest({
    slug: "bentov-brief-tour-higher-consciousness",
    title: "סיור קצר בתודעה גבוהה",
    author: "יצחק בנטוב",
    language: "אנגלית",
    pdfPages: 127,
    pdfUrl: "https://avalonlibrary.net/ebooks/Itzhak%20Bentov%20-%20Brief%20Tour%20of%20Higher%20Consciousness.pdf",
    pageTextUrl: "/book-data/bentov-brief-tour-higher-consciousness.page-text.json",
    commentaryUrl: "/book-data/bentov-brief-tour-higher-consciousness.commentary.json",
    intake: { identity: "book:bentov:brief-tour-higher-consciousness", shelf: ["mind", 2], registered: true,
      edition: { line: "Destiny Books, מהדורה שנייה, 2000", scan: "הקובץ נקרא מאתר חיצוני", status: "partial", open: "זכויות היוצרים אצל המוציא לאור, והקובץ אינו אצלנו" } },
    introduction: "מסע רעיוני וחזותי מן היקום והגלים אל מערכות מקוננות, התפתחות, חוויות תודעה ושאלת העצמי. דברי הספר באנגלית נשארים פתוחים, ולצדם הסבר נלווה בעברית.",
    readingKeys: ["להבחין בין דימוי חזותי, מודל וטענה", "לעקוב אחר הגדלת קנה המידה מן הגוף אל הקוסמוס", "לשאול בכל פרק מי הוא המתבונן בתוך המודל"],
    chapters: [
      { id: "front", title: "שערים, תוכן והקדמות", from: 1, to: 23, guide: "עמודי הפתיחה מציגים את האדם שמאחורי הספר ואת הדרך שבה חוויה, הנדסה ודמיון נעשים מודלים.", points: ["מפת חמשת החלקים", "בנטוב כממציא וחוקר", "מודל כתחנה בחקירה"] },
      { id: "intro", title: "מבוא · שפת המסע", from: 24, to: 31, guide: "המבוא מכין לשילוב בין שפת מערכות, מטפורות, ישויות וחוויות תודעה.", points: ["תיאור לעומת מודל", "שפה הנדסית", "שפה מטפיזית"] },
      { id: "universe", title: "חלק ראשון · היקום והפוטנציאל", from: 32, to: 42, guide: "הספר בונה יקום מחזורי ועובר מן המוחלט ומן האפשרי אל צורה ותנועה.", points: ["מחזוריות וזרימה", "שקט ופוטנציאל", "רטט וצורה"] },
      { id: "entities", title: "חלק שני · תודעות ויוצרים", from: 43, to: 60, guide: "הדיון עובר מרמות ארגון בגוף אל מערכות גדולות המתוארות כישויות ואל סיפור של יצירה מתוך קוטביות.", points: ["רמות תודעה", "מערכת כשלם", "קוטביות יוצרת"] },
      { id: "cosmos", title: "חלק שלישי · מעבר ליקום", from: 61, to: 84, guide: "המודל מתרחב לקוסמוס ולמערכות בתוך מערכות, ושואל כיצד מידע, צורה והתפתחות נקשרים זה לזה.", points: ["קני מידה מקוננים", "צורה כנושאת מידע", "התפתחות ומשמעות"] },
      { id: "nirvana", title: "חלק רביעי · סיור בנירוונה", from: 85, to: 95, guide: "הספר נע לסיפור מסע הבוחן אושר, שירות, ריבוי נקודות מבט והמתח בין ממשי לאידיאלי.", points: ["שומרי סף", "חמלה ושירות", "הפרדוקס המוחלט"] },
      { id: "self", title: "חלק חמישי · העצמי הגבוה", from: 96, to: 103, guide: "אחרי הרחבת היקום חוזרים אל המתבונן: שכבות הזהות והקשר בין העצמי היומיומי לתמונה הרחבה.", points: ["מי רואה", "שכבות של זהות", "איסוף המסע"] },
      { id: "appendices", title: "נספחים והקשר קוסמולוגי", from: 104, to: 127, guide: "הנספחים מסבירים הולוגרמה, מציבים את הקוסמולוגיה של בנטוב בהקשר ומסיימים בסיפור חייו.", points: ["הולוגרמה", "מודלים קוסמולוגיים", "המחבר והמשך הקריאה"] },
    ],
    experience: { label: "פתח את ממצאי בנטוב", href: "/2029/control?surface=bentov-findings-product" },
  }),
});

export function getBookReaderManifest(slug) {
  return BOOK_READER_MANIFESTS[String(slug || "")] || null;
}

export function getAllBookReaderManifests() {
  return Object.values(BOOK_READER_MANIFESTS);
}

export function chapterForBookPage(manifest, page) {
  if (!manifest?.chapters?.length) return null;
  const safePage = Math.max(1, Math.min(manifest.pdfPages, Number(page) || 1));
  return manifest.chapters.find(chapter => safePage >= chapter.from && safePage <= chapter.to)
    || manifest.chapters[0];
}

export function clampBookPage(manifest, page) {
  return Math.max(1, Math.min(manifest?.pdfPages || 1, Math.round(Number(page) || 1)));
}
