// Verses for the closed ticker bar (ZURIEL 23.12.2026: verses only for now; news joins with the community work).
// Text: the site's own Tanakh table (tanach_verses), unvocalized, whole verses, with the Name written ה׳.
// `part` places a verse in the morning or in the evening/night; a verse without it is shown all day.
export const TICKER_VERSES = Object.freeze([
  { text: "ה׳ בקר תשמע קולי בקר אערך לך ואצפה", ref: "תהלים ה, ד", part: "morning" },
  { text: "להגיד בבקר חסדך ואמונתך בלילות", ref: "תהלים צב, ג", part: "morning" },
  { text: "חדשים לבקרים רבה אמונתך", ref: "איכה ג, כג", part: "morning" },
  { text: "בשלום יחדו אשכבה ואישן כי אתה ה׳ לבדד לבטח תושיבני", ref: "תהלים ד, ט", part: "evening" },
  { text: "הנה לא ינום ולא יישן שומר ישראל", ref: "תהלים קכא, ד", part: "evening" },
  { text: "יומם יצוה ה׳ חסדו ובלילה שירה עמי תפלה לאל חיי", ref: "תהלים מב, ט", part: "evening" },
  { text: "קומי אורי כי בא אורך וכבוד ה׳ עליך זרח", ref: "ישעיהו ס, א" },
  { text: "זה היום עשה ה׳ נגילה ונשמחה בו", ref: "תהלים קיח, כד" },
  { text: "גל עיני ואביטה נפלאות מתורתך", ref: "תהלים קיט, יח" },
  { text: "כי אז אהפך אל עמים שפה ברורה לקרא כלם בשם ה׳ לעבדו שכם אחד", ref: "צפניה ג, ט" },
  { text: "אור זרע לצדיק ולישרי לב שמחה", ref: "תהלים צז, יא" },
  { text: "קוה אל ה׳ חזק ויאמץ לבך וקוה אל ה׳", ref: "תהלים כז, יד" },
  { text: "העם ההלכים בחשך ראו אור גדול ישבי בארץ צלמות אור נגה עליהם", ref: "ישעיהו ט, א" },
  { text: "הנה אנכי שלח לכם את אליה הנביא לפני בוא יום ה׳ הגדול והנורא", ref: "מלאכי ג, כג" },
  { text: "ממזרח שמש עד מבואו מהלל שם ה׳", ref: "תהלים קיג, ג" },
  { text: "גול על ה׳ דרכך ובטח עליו והוא יעשה", ref: "תהלים לז, ה" },
]);
// One steady reading pace whatever verses are in the line: about 55 pixels a second.
export const versesSeconds = verses => Math.round(verses.reduce((sum, v) => sum + v.text.length + v.ref.length + 8, 0) * 0.13);

// The visitor's own clock: morning 05:00–11:59, evening and night 18:00–04:59.
export function versesForHour(hour) {
  const part = hour >= 5 && hour < 12 ? "morning" : hour >= 18 || hour < 5 ? "evening" : null;
  return [...TICKER_VERSES.filter(v => v.part && v.part === part), ...TICKER_VERSES.filter(v => !v.part)];
}

// One line about the book "Ahavat Torah" among the verses (ZURIEL 23.12.2026). A press on it leads to the taste of the book on Home, or to the book itself.
export const TICKER_PROMO = Object.freeze({ text: "אהבת תורה · הספר שסופר את התורה, אות אחר אות", ref: "לגלות", after: 3, anchor: "ahavat-torah", to: "/book/ahavat-torah" });

// ZURIEL 28.12.2026: the greeting by the visitor's own clock, in the wording of the earlier ticker.
export function tickerGreeting(hour) {
  if (hour >= 5 && hour < 12) return "🌅 בוקר טוב — יום חדש בדרך לגאולה";
  if (hour >= 12 && hour < 17) return "☀️ צהריים טובים — האור מאיר את המספרים";
  if (hour >= 17 && hour < 21) return "🌇 ערב טוב — שעה טובה להבין רמז";
  return "🌙 לילה טוב — האור עולה מתוך החושך";
}

// ZURIEL 28.12.2026: not every verse all the time. A small group runs, and it is replaced every few days (by the visitor's own calendar).
export const VERSE_SET_DAYS = 3;
export const VERSE_SETS = 3;
export function verseSetForDate(date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return Math.floor(day / VERSE_SET_DAYS) % VERSE_SETS;
}
export function versesForPeriod(date) {
  const set = verseSetForDate(date), all = versesForHour(date.getHours());
  const timed = all.filter(v => v.part), general = all.filter(v => !v.part);
  return [...timed.filter((_, i) => i % VERSE_SETS === set), ...general.filter((_, i) => i % VERSE_SETS === set)];
}
