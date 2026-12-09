// The five kinds of traffic, each on its own line and never added together (ZURIEL 9.12.2026, item 6; traffic_intelligence_law: human only with
// positive evidence, bot only on a raw bot signal, everything else unidentified). The administrator reads, for each kind: what it counts, in which
// window, and from which source. Pure, so the wording and the rule "no sum" are tested.
export const TRAFFIC_KINDS_2029 = Object.freeze([
  { id: "raw", label: "תנועה גולמית", means: "כל הבקשות לאתר, זחלנים, בקשות שנחסמו ובדיקות. מדד של שרת, לא של אנשים." },
  { id: "human", label: "כניסות אנושיות מאומתות", means: "כניסה נחשבת אנושית רק עם ראיה חיובית: חשבון, חיפוש, שמירה, שימוש, מסע, שיתוף או שהייה של 15 שניות לפחות." },
  { id: "unknown", label: "תנועה שלא זוהתה", means: "אין ראיה חיובית לאדם ואין סימן בוט גולמי. אינה נספרת כאדם ואינה נספרת כבוט." },
  { id: "bots", label: "בוטים וזחלנים", means: "סוכנים שהצהירו על עצמם או שזוהו כאוטומציה. זחלן מורשה (חיפוש, שיתוף) מקבל תוכן ציבורי; מסלולים פרטיים סגורים לו." },
  { id: "ga4", label: "GA4", means: "המדידה של Google, בחלון ובכללי הסינון שלה. אינה מתחברת למדידה הפנימית ואינה מצטרפת לשורות האחרות." },
]);

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;

/** Rows for the panel. Inputs are what the gate already reads; a missing input is a row without a number ("—"), never a zero. */
export function trafficKindRows({ entrances = null, rangeLabel = "", pulse = null, pulseLabel = "", botVisitors = null, botDays = null } = {}) {
  const human = pulse?.totals?.human, unknown = pulse?.totals?.unknown, served = pulse?.crawlers?.served;
  const by = {
    raw: { value: null, unit: "", window: "", source: "Vercel (למטה, בחלון משלו)" },
    human: { value: count(entrances), unit: "כניסות", window: rangeLabel, source: "traffic_daily" },
    unknown: { value: count(unknown?.page_views), unit: "צפיות בדפים", window: pulseLabel, source: "סיווג נקי של Traffic Intelligence" },
    bots: { value: count(served), unit: "דפים שהוגשו לזחלנים", window: pulseLabel, source: "crawl_daily",
      extra: count(botVisitors) != null ? `בנוסף ${count(botVisitors).toLocaleString("he-IL")} מבקרים שסוננו כבוטים${botDays ? ` ב־${botDays} ימים` : ""} (המדידה הפנימית)` : null },
    ga4: { value: null, unit: "", window: "", source: "GA4 (למטה, בחלון משלו)" },
  };
  return TRAFFIC_KINDS_2029.map(kind => ({ ...kind, ...by[kind.id], humanPageViews: kind.id === "human" ? count(human?.page_views) : undefined }));
}
