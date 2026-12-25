// Royal Community — STRUCTURE-ONLY sample of the 20A findings answer, for the manager's acceptance preview (337, 24.12.2026). It exists so the connected
// look can be judged before package 20A is applied. The numbers are round placeholders, they are NOT system data, and the screen says so wherever
// they appear. No person is named and no per-researcher number is invented. It is loaded only on demand (?m=sample, manager view) and nowhere else.
export const SAMPLE_FINDINGS_MODEL = Object.freeze({
  scope: "all", ref: null, at: null, latestAt: null, findings: 1000,
  stages: Object.freeze([
    Object.freeze({ id: "intake", label: "נקלטו", count: 1000 }),
    Object.freeze({ id: "calc", label: "החישוב אומת", count: 800 }),
    Object.freeze({ id: "research", label: "אושרו מחקרית", count: 600 }),
    Object.freeze({ id: "tree", label: "שולבו בעץ", count: 200 }),
    Object.freeze({ id: "promo", label: "פורסמו", count: 400 }),
  ]),
  awaiting: 300, noReview: 100, relations: 0, added: Object.freeze({ day: 10, week: 50, month: 200 }),
  sources: Object.freeze([
    Object.freeze({ key: "research", label: "חומרי המחקר", count: 500 }), Object.freeze({ key: "words", label: "מאגר הגימטריות", count: 300 }),
    Object.freeze({ key: "ciphers", label: "ספריית הצפנים", count: 100 }), Object.freeze({ key: "contributions", label: "תרומות חוקרים", count: 200 }),
  ]),
  researchers: Object.freeze([]),
});
