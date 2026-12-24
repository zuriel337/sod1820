// The living product (ZURIEL, 24.12.2026): one description of a product, and everything the site says about it is read from there.
// This EXTENDS the Surface Registration / Launch Contract (systemSelfModel2029.js). It is not a store, a flag table, a link list or a second
// status: open / closed stays with site_flags (site_flags_lock_law v3, "one change, whole site"), addresses stay with siteLinkRegistry.js,
// and a percentage is only ever counted from recorded work. Pure functions: no network, no React, no clock.
import { bookPreparation } from "../data/bookPreparation2029.js";

// The words the visitor reads when nothing can be counted yet. Never replaced by an estimate.
export const UNMEASURED = "בהכנה — טרם נקבע אחוז השלמה";

// What a product passes before it is handed over (each according to its kind). `connected` is never recorded by hand: it is checked.
export const ACCEPTANCE_CHECKS = Object.freeze({
  content: "תוכן", function: "תפקוד", design: "עיצוב", accessibility: "נגישות", privacy: "פרטיות",
  security: "אבטחה", performance: "ביצועים", navigation: "ניווט", sharing: "שיתוף", recovery: "שחזור",
});
const TIERS = new Set(["hall", "item"]), DAY = /^\d{4}-\d{2}-\d{2}$/, UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FIELDS = new Set(["title", "line", "tier", "parent", "linkId", "href", "visual", "shown", "progress", "acceptance", "approval", "opened", "renewed", "promo", "guide"]);
const text = value => typeof value === "string" && value.trim().length > 0;
const count = value => Number.isInteger(value) && value >= 0;
const record = value => value && DAY.test(value.on || "") && UUID.test(value.decision || "");

/** The errors of one `product` description. An empty list means that the lifecycle can carry it. */
export function inspectProduct(product) {
  if (!product || typeof product !== "object" || Array.isArray(product)) return ["product must be an object"];
  const errors = Object.keys(product).filter(key => !FIELDS.has(key)).map(key => `product.${key} is not part of the lifecycle`);
  if (!text(product.title)) errors.push("product.title is required");
  if (!text(product.line)) errors.push("product.line is required: one sentence that a visitor understands");
  if (!TIERS.has(product.tier)) errors.push("product.tier must be hall or item");
  if (product.tier === "item" && !text(product.parent)) errors.push("an item names the product that holds it (product.parent)");
  if (!text(product.linkId) && !text(product.href)) errors.push("product.linkId or product.href is required: a product without an address cannot be reached");
  if (product.linkId && product.href) errors.push("a registered link already owns the address: product.href must be left out");
  if (!record(product.shown)) errors.push("product.shown must point to the owner's recorded decision to show it");
  if (product.approval != null && !record(product.approval)) errors.push("product.approval must point to the owner's recorded acceptance");
  if (product.opened != null && !record(product.opened)) errors.push("product.opened must carry the day and the record of the opening");
  const { progress } = product;
  if (progress != null && !(progress.source === "books.preparation" && text(progress.key)) && !(progress.source === "milestones" && Array.isArray(progress.steps) && progress.steps.length > 0
    && progress.steps.every(step => text(step.label) && Number.isInteger(step.total) && step.total > 0 && (step.completed === null || (count(step.completed) && step.completed <= step.total && (step.completed === 0 || text(step.evidence)))))))
    errors.push("product.progress must name counted work with its evidence, or be null");
  for (const [id, check] of Object.entries(product.acceptance || {})) {
    if (!ACCEPTANCE_CHECKS[id]) errors.push(`unknown acceptance check: ${id}`);
    else if (check != null && !(DAY.test(check.on || "") && (text(check.evidence) || text(check.notNeeded)))) errors.push(`product.acceptance.${id} needs a day and its evidence, or the reason it is not needed`);
  }
  for (const item of product.renewed || []) if (!record(item) || !text(item.text)) errors.push("product.renewed entries need a day, a sentence and the record of the release");
  if (product.promo && !product.approval) errors.push("product.promo waits for the owner's acceptance");
  return errors;
}

/** What was counted. `percent` stays null until there is something to count; a step that nobody checked is open, never a measured zero. */
export function productProgress(product, preparation) {
  const steps = product.progress?.source === "books.preparation" ? bookPreparation(preparation?.books?.[product.progress.key]).steps : product.progress?.steps || [];
  if (!steps.length) return { percent: null, ready: false, steps: [], done: [], open: [] };
  const full = step => step.completed === step.total, percent = Math.floor(steps.reduce((sum, step) => sum + (step.completed || 0) / step.total, 0) / steps.length * 100);
  return { percent, ready: steps.every(full), steps, done: steps.filter(full), open: steps.filter(step => !full(step)) };
}

const flagged = (availability, flags) => {
  const row = availability.flag ? flags?.[availability.flag] : null;
  if (!row) return { state: availability.state === "OPEN" ? "open" : "closed", since: null };
  return { state: !row.enabled ? "open" : row.mode === "anon" ? "members" : "closed", since: row.enabled ? null : String(row.updated_at || "").slice(0, 10) || null };
};

/**
 * Three separate facts about one product: the work, the owner's acceptance and the real opening. None of them is read from another one.
 * `label` is what every place on the site says.
 */
export function productState(registration, { flags = null, preparation = null } = {}) {
  const { product, availability } = registration, work = productProgress(product, preparation), { state, since } = flagged(availability, flags);
  const open = state === "open", partial = work.percent !== null && !work.ready;
  const stage = open ? (partial ? "open_growing" : "open") : state === "members" ? "members" : work.ready ? "complete_waiting" : "preparing";
  const label = { open: "פתוח", open_growing: `פתוח · בהכנה ${work.percent}%`, members: "פתוח לרשומים", complete_waiting: "ההכנה הושלמה · טרם נפתח", preparing: work.percent === null ? UNMEASURED : `בהכנה · ${work.percent}%` }[stage];
  return { id: registration.surfaceId, stage, label, work, approved: Boolean(product.approval), open, openedOn: open ? product.opened?.on || since : null };
}

/** Ready for hand-over: every check that its kind needs is recorded, and the lifecycle can carry it to every place. */
export function productAcceptance(registration, model) {
  const { product } = registration, checks = Object.entries(ACCEPTANCE_CHECKS).map(([id, label]) => { const record = product.acceptance?.[id] || null; return { id, label, passed: Boolean(record), evidence: record?.evidence || record?.notNeeded || null }; });
  const missing = inspectProduct(product);
  if (model && product.parent && !model[product.parent]) missing.push(`product.parent is not registered: ${product.parent}`);
  return { connected: missing.length === 0, missing, checks, passed: checks.filter(check => check.passed).length, ready: missing.length === 0 && checks.every(check => check.passed) };
}

const newest = (a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0);

/**
 * Every place that speaks about products, derived from the same registrations and the same live flags:
 * `news` (opened or renewed, newest first), `open`, `preparing`, `menu` (halls only, so that a small product never loads the main menu),
 * `shelves` (items under the product that holds them), `guide`, and `promo` (one, the newest opening that the owner chose to promote).
 */
export function projectProducts(registrations, context = {}, linkOf = () => null) {
  const products = registrations.filter(item => item.product).map(registration => {
    const { product } = registration, state = productState(registration, context), link = product.linkId ? linkOf(product.linkId) : null, href = link?.href || product.href || null;
    return { ...state, title: product.title, line: product.line, tier: product.tier, parent: product.parent || null, visual: product.visual || null, linkId: product.linkId || null, href, reachable: state.open || state.stage === "members",
      renewed: product.renewed || [], promoted: Boolean(product.promo), guide: product.guide || product.line };
  });
  const open = products.filter(item => item.open), of = item => ({ id: item.id, title: item.title, href: item.href });
  const news = open.flatMap(item => [...(item.openedOn ? [{ ...of(item), kind: "opened", on: item.openedOn, text: item.line }] : []), ...item.renewed.map(entry => ({ ...of(item), kind: "renewed", on: entry.on, text: entry.text, ...(entry.href ? { href: entry.href } : {}) }))]).sort(newest);
  const shelves = {}; for (const item of products) if (item.parent) (shelves[item.parent] ??= []).push(item);
  return { products, news, open, preparing: products.filter(item => !item.open), menu: open.filter(item => item.tier === "hall").map(of), shelves,
    guide: products.map(item => ({ id: `product:${item.id}`, title: item.title, text: item.guide, state: item.label, href: item.reachable ? item.href : null })),
    promo: open.filter(item => item.promoted && item.approved && item.openedOn).sort((a, b) => newest({ on: a.openedOn }, { on: b.openedOn }))[0] || null };
}
