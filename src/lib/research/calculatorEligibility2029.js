// The proposed eligibility split of the Royal calculator (ZURIEL 10.12.2026, task 337; platform_tiers_law v6, EXTEND_EXISTING).
//
// PROPOSAL ONLY. This is a vocabulary and a pure resolver, not an entitlement engine, a subscription system, a price list, a quota or a billing hook. It changes no live
// permission and locks nothing that is public today: the BASIC capabilities below stay open to everyone, and the entitlement of a premium one is resolved on the
// server-authoritative path the law names (platform_tiers_law v6 §15) once that path exists. Until then the interface can only DISPLAY the gate; the administrator
// opens everything to test it. Premium changes depth and access, never the truth or the numeric correctness of a result (§16).
import { EXPERIENCE_CAPABILITY, composeCapabilityProjection } from "../experienceCapabilities.js";

export const ELIGIBILITY_TIER = Object.freeze({ OPEN: "open", PREMIUM: "premium" });
export const ACCESS_STATE = Object.freeze({
  OPEN: "open",                    // a basic capability, open to everyone
  ADMIN_TEST: "admin_test",        // premium capability opened for the administrator to test it fully
  GRANTED: "granted",              // premium capability granted by the server-resolved entitlement
  PREMIUM_REQUIRED: "premium_required", // premium capability: the royal gate is displayed
  UNRESOLVED: "unresolved",        // identity not yet known: show neither the gate nor the capability as final
});

/** There is no server-resolved premium entitlement for the calculator yet: nothing on the client may grant it. Flip only when that path is live and approved. */
export const SERVER_ENTITLEMENT_AVAILABLE = false;
/** A limited trial is a FUTURE option (ZURIEL 10.12.2026): no quota is set, nothing is offered, and the gate says so honestly. */
export const TRIAL_POLICY = Object.freeze({ offered: false, quota: null });

const C = EXPERIENCE_CAPABILITY;
const ENTRY = (key, label, tier, extra = {}) => Object.freeze({ key, label, tier, capability: null, ...extra });

/** The split. Order is the reading order of the proposal. */
export const CALCULATOR_ELIGIBILITY = Object.freeze([
  // — open to everyone (stays exactly as it is) —
  ENTRY("basic_calculation", "חישוב בסיסי בכל השיטות", ELIGIBILITY_TIER.OPEN, { reason: "ליבת המנוע הדטרמיניסטי; אינה נעולה לעולם." }),
  ENTRY("numeric_results", "התוצאות המספריות", ELIGIBILITY_TIER.OPEN, { reason: "אמת מספרית אינה נמכרת." }),
  ENTRY("basic_explanations", "הסברים בסיסיים (מה השיטה עושה, צעדי החישוב)", ELIGIBILITY_TIER.OPEN, { reason: "הסבר דטרמיניסטי מהמנוע, בלי קריאת מודל." }),
  ENTRY("number_pages", "דפי המספרים וחלונית המספר", ELIGIBILITY_TIER.OPEN, { reason: "תוכן ציבורי הפתוח לאינדוקס (חוק אינדוקס פתוח)." }),
  ENTRY("product_actions", "פעולות על תוצר השיטה: העברה לשורת הקלט, העתקה, דף המספר, חזרה", ELIGIBILITY_TIER.OPEN, { reason: "תוצר ברירת המחדל הקנוני; דרישת הקבלה של חוזה המחשבון." }),
  ENTRY("existing_public_tools", "הכלים הציבוריים הקיימים (עדשה, פתיחה מצטברת, השוואה בין שני ביטויים)", ELIGIBILITY_TIER.OPEN, { reason: "יכולות קיימות אינן ננעלות." }),
  // — premium candidates (advanced research) —
  ENTRY("interactive_illustration", "המחשות אינטראקטיביות ופתיחות מתקדמות", ELIGIBILITY_TIER.PREMIUM, { capability: C.CALCULATOR_INTERACTIVE_ILLUSTRATION, reason: "עומק ההמחשה של החישוב, לא התוצאה." }),
  ENTRY("alternative_fill", "נוסחי מילוי חלופיים מזוהים", ELIGIBILITY_TIER.PREMIUM, { capability: C.CALCULATOR_ALTERNATIVE_FILL, reason: "מחקר עומק על אותו ביטוי; אינו שיטה רשומה." }),
  ENTRY("research_path", "מסלולי חקירה (מסלול החישובים והחזרה לכל שלב)", ELIGIBILITY_TIER.PREMIUM, { capability: C.CALCULATOR_RESEARCH_PATH, reason: "המשכיות מחקר בין חישובים." }),
  ENTRY("advanced_comparison", "השוואות מתקדמות (נוסח מול ברירת מחדל, שרשרת תוצרים)", ELIGIBILITY_TIER.PREMIUM, { capability: C.CALCULATOR_ADVANCED_COMPARISON, reason: "השוואה מעבר לרשימת הערכים הבסיסית." }),
]);

const BY_KEY = new Map(CALCULATOR_ELIGIBILITY.map((entry) => [entry.key, entry]));
export const eligibilityOf = (key) => BY_KEY.get(key) || null;
export const isPremiumFeature = (key) => eligibilityOf(key)?.tier === ELIGIBILITY_TIER.PREMIUM;

/**
 * The access state of ONE calculator feature for ONE reader. Pure: it reads nothing, writes nothing and calls no server.
 * `serverEntitlement` is accepted only as the server's own "granted" and only once SERVER_ENTITLEMENT_AVAILABLE is true; a client value can never open a premium feature.
 */
export function resolveCalculatorAccess(featureKey, { isAdmin = false, authLoading = false, serverEntitlement = null } = {}) {
  const entry = eligibilityOf(featureKey);
  if (!entry) return Object.freeze({ feature: featureKey, state: ACCESS_STATE.PREMIUM_REQUIRED, entry: null, reason: "unknown_feature" });
  if (entry.tier === ELIGIBILITY_TIER.OPEN) return Object.freeze({ feature: featureKey, state: ACCESS_STATE.OPEN, entry, reason: "open" });
  if (isAdmin === true) return Object.freeze({ feature: featureKey, state: ACCESS_STATE.ADMIN_TEST, entry, reason: "admin_test" });
  if (authLoading) return Object.freeze({ feature: featureKey, state: ACCESS_STATE.UNRESOLVED, entry, reason: "auth_loading" });
  if (SERVER_ENTITLEMENT_AVAILABLE && serverEntitlement === "granted") return Object.freeze({ feature: featureKey, state: ACCESS_STATE.GRANTED, entry, reason: "server_granted" });
  return Object.freeze({ feature: featureKey, state: ACCESS_STATE.PREMIUM_REQUIRED, entry, reason: "premium_required" });
}

/** True when the feature's own content may be shown (and its work started). A locked or unresolved feature never runs behind the lock (platform_tiers_law v6 §15). */
export const accessAllows = (access) => access?.state === ACCESS_STATE.OPEN || access?.state === ACCESS_STATE.ADMIN_TEST || access?.state === ACCESS_STATE.GRANTED;

/** The canonical capability projection of a premium feature, composed from already-resolved states (the composer never queries anything). */
export function calculatorCapabilityProjection(featureKey, access) {
  const entry = eligibilityOf(featureKey);
  if (!entry?.capability) return null;
  return composeCapabilityProjection(entry.capability, {
    availability: "building",
    entitlement: access?.state === ACCESS_STATE.ADMIN_TEST || access?.state === ACCESS_STATE.GRANTED ? "granted" : "premium_required",
    budget: "not_metered",
  });
}

/** The words of the royal gate: what is premium and what stays open. No price, no quota, no billing, no promise of a date. */
export const PREMIUM_GATE_COPY = Object.freeze({
  title: "מחקר מתקדם · למנויי פרימיום",
  lead: "החישוב בכל השיטות, התוצאות המספריות, ההסברים הבסיסיים ודפי המספרים נשארים פתוחים לכולם. כאן נפתח העומק.",
  open: "פתוח לכולם: חישוב בכל השיטות · התוצאות · הסברים בסיסיים · דפי המספרים · העברת התוצר לשורת הקלט",
  trial: "התנסות מוגבלת תיבחן בהמשך. עדיין לא נקבעו היקף, מכסה או מחיר.",
  adminNote: "מצב מנהל: מלוא היכולות פתוחות לבדיקה.",
  noBilling: "אין חיוב ואין מחירים בשלב זה.",
});
