// Royal Community — the voices (sources) of the stream: label and royal hue. Small and data-free, so the live stream can use it without any frozen snapshot (337, 24.12.2026).
// ── sources: what the visitor reads as the voice, and the hue it is lit in ─────────────────────────────────────────────────────────────────
// hue is one of four royal roles: gold · azure · teal · violet. Gold is a line and a numeral, never a fill.
export const SOURCES = Object.freeze({
  "torat-haremez": Object.freeze({ label: "תורת הרמז", hue: "teal", form: "קבוצה" }),
  "gilui-yomi": Object.freeze({ label: "הגילוי היומי", hue: "gold", form: "קבוצה" }),
  "or-geula": Object.freeze({ label: "אור הגאולה", hue: "gold", form: "ערוץ" }),
  "reality-code": Object.freeze({ label: "קוד המציאות", hue: "violet", form: "ערוץ" }),
  "site-news": Object.freeze({ label: "עדכוני האתר", hue: "azure", form: "ערוץ" }),
  "sod-hachashmal": Object.freeze({ label: "סוד החשמל", hue: "violet", form: "ערוץ" }),
  "reality-stream": Object.freeze({ label: "זרם המציאות", hue: "teal", form: "זרם" }),
  post: Object.freeze({ label: "פוסט", hue: "azure", form: "מאמר" }),
  cipher: Object.freeze({ label: "צופן", hue: "violet", form: "צופן" }),
  convergence: Object.freeze({ label: "התכנסות", hue: "azure", form: "טופיק" }),
  mail: Object.freeze({ label: "מכתב", hue: "violet", form: "מייל" }),
  gematria: Object.freeze({ label: "גימטריה", hue: "gold", form: "מרכז הגילויים" }),
  community: Object.freeze({ label: "הקהילה", hue: "teal", form: "שיחה" }),
});
export const sourceOf = id => SOURCES[id] || SOURCES.community;
