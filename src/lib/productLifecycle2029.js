// The living product (ZURIEL, 24.12.2026): one description of a product, and everything the site says about it is read from there.
// This EXTENDS the Surface Registration / Launch Contract (systemSelfModel2029.js). It is not a store, a flag table, a link list or a second
// status: open / closed stays with site_flags (site_flags_lock_law v3, "one change, whole site"), addresses stay with siteLinkRegistry.js,
// and a percentage is only ever counted from recorded work. Pure functions: no network, no React, no clock.
// What a product passes before it is handed over is the other half: productAcceptance2029.js. A visitor's page never loads it.
// The words the visitor reads when nothing can be counted yet. Never replaced by an estimate.
export const UNMEASURED = "בהכנה — טרם נקבע אחוז השלמה";
const counted = step => step && Number.isInteger(step.total) && step.total > 0 && (step.completed === null || (Number.isInteger(step.completed) && step.completed >= 0 && step.completed <= step.total));

/** What was counted. `percent` stays null until there is something to count; a step that nobody checked is open, never a measured zero.
    One damaged step and nothing is told: a percentage never rests on part of the record. */
export function productProgress(product, preparation) {
  const steps = (product.progress?.source === "books.preparation" ? preparation?.books?.[product.progress.key]?.steps : product.progress?.steps) || [];
  if (!steps.length || !steps.every(counted)) return { percent: null, ready: false, steps: [], done: [], open: [] };
  const full = step => step.completed === step.total, percent = Math.floor(steps.reduce((sum, step) => sum + (step.completed || 0) / step.total, 0) / steps.length * 100);
  return { percent, ready: steps.every(full), steps, done: steps.filter(full), open: steps.filter(step => !full(step)) };
}

/** What the flag of one product says now: open, for members or closed. Without a live row the registered state answers. */
export const flagged = (availability, flags) => {
  const row = availability.flag ? flags?.[availability.flag] : null;
  if (!row) return { state: availability.state === "OPEN" ? "open" : "closed", since: null };
  return { state: !row.enabled ? "open" : row.mode === "anon" ? "members" : "closed", since: row.enabled ? null : String(row.updated_at || "").slice(0, 10) || null };
};

/**
 * Three separate facts about one product: the work, the owner's acceptance and the real opening. None of them is read from another one.
 * A book is open only when two of them stand together: its recorded approval and its own open flag. A flag that was opened for a book nobody approved opens nothing
 * (ZURIEL 30.12.2026, work_log 980966ab, finding 5 of de0c05ee).
 * `label` is what every place on the site says.
 */
export function productState(registration, { flags = null, preparation = null } = {}) {
  const { product, availability } = registration, work = productProgress(product, preparation), awaits = product.parent === "product:books" && !product.approval,
    { state, since } = awaits ? { state: "closed", since: null } : flagged(availability, flags);
  const open = state === "open", partial = work.percent !== null && !work.ready;
  const stage = open ? (partial ? "open_growing" : "open") : state === "members" ? "members" : work.ready ? "complete_waiting" : "preparing";
  const label = { open: work.ready ? "פתוח · הושלם 100%" : "פתוח", open_growing: `פתוח · בהכנה ${work.percent}%`, members: "פתוח לרשומים", complete_waiting: "ההכנה הושלמה · טרם נפתח", preparing: work.percent === null ? UNMEASURED : `בהכנה · ${work.percent}%` }[stage];
  // What a reader is told about a book: whether it can be read. How much of its preparation is done is the managers' to see (ZURIEL 29.12.2026).
  const reading = open ? "פתוח לקריאה" : state === "members" ? "פתוח לרשומים" : "בהכנה";
  return { id: registration.surfaceId, stage, label, reading, work, approved: Boolean(product.approval), open, openedOn: open ? product.opened?.on || since : null };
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
    guide: products.map(item => ({ id: `product:${item.id}`, title: item.title, text: item.guide, state: item.parent === "product:books" ? item.reading : item.label, href: item.reachable ? item.href : null })),
    promo: open.filter(item => item.promoted && item.approved && item.openedOn).sort((a, b) => newest({ on: a.openedOn }, { on: b.openedOn }))[0] || null };
}
