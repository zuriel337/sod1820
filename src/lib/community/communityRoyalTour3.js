// Royal Community tour v3 — shared model (337, 24.12.2026). PREVIEW ONLY. No fetch, no write.
// Looks: three complete royal alternatives. Each one picks a stream, a square and a researcher figure; all three keep the same entries.
import { researchers, tourEntries, communityEntries } from "./communityRoyalTour2029.js";

export const LOOKS = Object.freeze([
  Object.freeze({ id: "hall", label: "היכל הכתר", ask: "זהב וספיר על רצפה פתוחה: נהר אור וכיכר טבעות." }),
  Object.freeze({ id: "dome", label: "כיפת הכוכבים", ask: "לילה עמוק: כל גילוי כוכב, וכל חוקר קבוצת כוכבים." }),
  Object.freeze({ id: "scroll", label: "המגילה המוזהבת", ask: "דף אחד בכל פעם, ורצועת חוקרים שגוללים." }),
]);
export const isLook = id => LOOKS.some(l => l.id === id);
export const DEFAULT_LOOK = "hall";

// Public profile facts, read-only photograph of public.contributors on 24.12.2026 (visibility=public, not locked, active).
// STANDING OF A RESEARCHER (one of four separate marks; the others are: calculation verified, research approved, placed in the one tree).
// "verified" is the profile's own `trusted` flag. ZURIEL approved it for the gold seal on 24.12.2026 "after verifying that it is the canonical field under the existing laws".
// That verification is OPEN: no active rule names `contributors.trusted` as "verified researcher"; code uses it for admission to the World landing (worldContributorLens.js) and for
// automatic visibility of a trusted author's contributions (contributions.js). The seal reads this ONE field through factsOf(); nothing else decides it, so it can be re-pointed in one place.
// A researcher without the seal shows no negative label and still shows every public contribution. A name that is public but not verified is shown, with a quieter mark; nobody is ever shown as verified without it.
export const RESEARCHER_FACTS = Object.freeze({
  "tzvi-opoc": Object.freeze({ verified: true, field: "הצלבות גימטריה · ציר 102" }),
  "zion-siboni": Object.freeze({ verified: true, field: "ציר הזמן והגאולה" }),
  "yaniv-levi": Object.freeze({ verified: true, field: "רמזי גאולה ומציאות" }),
  "shachar-kandro": Object.freeze({ verified: false, field: "הגילוי היומי · רמזי מציאות" }),
  "sali-mor": Object.freeze({ verified: false, field: "רמזים · קוד המציאות" }),
  "lior-shitrit": Object.freeze({ verified: false, field: null }),
  "shimon-haimov": Object.freeze({ verified: false, field: "שפות · נוטריקון · משחקי אותיות" }),
  "neria-deutsch": Object.freeze({ verified: false, field: "הצופן התנכי · דילוגי אותיות" }),
  "mail-source-5ba054ed0f004eceb82b37dd91653f39": Object.freeze({ verified: false, field: null }),
});
export const factsOf = slug => RESEARCHER_FACTS[slug] || Object.freeze({ verified: false, field: null });
export const people = entries => researchers(entries).map(r => Object.freeze({ ...r, ...factsOf(r.slug) }));
export { tourEntries, communityEntries };

// ── relative time ───────────────────────────────────────────────────────────────────────────
const unit = (n, one, two, many) => (n === 1 ? one : n === 2 ? two : `לפני ${n} ${many}`);
export function relTime(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "עכשיו";
  const m = Math.floor(s / 60); if (m < 60) return unit(m, "לפני דקה", "לפני שתי דקות", "דקות");
  const h = Math.floor(m / 60); if (h < 24) return unit(h, "לפני שעה", "לפני שעתיים", "שעות");
  const d = Math.floor(h / 24); if (d < 30) return unit(d, "לפני יום", "לפני יומיים", "ימים");
  if (d < 365) { const mo = Math.floor(d / 30); return unit(mo, "לפני חודש", "לפני חודשיים", "חודשים"); }
  const y = Math.floor(d / 365); return unit(y, "לפני שנה", "לפני שנתיים", "שנים");
}
const FULL = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const DAY = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "long", year: "numeric" });
export const exactTime = iso => (Number.isFinite(Date.parse(iso)) ? FULL.format(new Date(iso)) : "");
export const exactDay = iso => (Number.isFinite(Date.parse(iso)) ? DAY.format(new Date(iso)) : "");
// The event (what happened, or when the source was first written) is not the publication; say so only when they differ by more than a day.
export const differs = (published, occurred) => Number.isFinite(Date.parse(occurred)) && Math.abs(Date.parse(published) - Date.parse(occurred)) > 864e5;
