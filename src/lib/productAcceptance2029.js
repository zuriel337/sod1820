// The living product (ZURIEL, 24.12.2026), the side of the work: what a product description must hold, and what it passes before it is handed over.
// Read by the contract (systemSelfModel2029.js), by the tests and by the acceptance check. The visitor's side is productLifecycle2029.js.

// What a product passes before it is handed over (each according to its kind). `connected` is never recorded by hand: it is checked.
export const ACCEPTANCE_CHECKS = Object.freeze({
  content: "תוכן", function: "תפקוד", design: "עיצוב", accessibility: "נגישות", privacy: "פרטיות",
  security: "אבטחה", performance: "ביצועים", navigation: "ניווט", sharing: "שיתוף", recovery: "שחזור",
});
const TIERS = new Set(["hall", "item"]), DAY = /^\d{4}-\d{2}-\d{2}$/, UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FIELDS = new Set(["title", "line", "tier", "parent", "linkId", "href", "visual", "shown", "progress", "acceptance", "approval", "opened", "renewed", "promo", "guide", "subjects"]);
// What a product is tied to in the site's tree, in the words the follow engine already knows.
export const PRODUCT_SUBJECT = /^(?:number:[1-9]\d{0,5}|(?:cat|author):\S.*)$/;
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
  if (product.subjects != null && !(Array.isArray(product.subjects) && product.subjects.length > 0 && product.subjects.every(subject => PRODUCT_SUBJECT.test(subject)))) errors.push("product.subjects names ties of the tree: number:, cat: or author:");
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

/** Ready for hand-over: every check that its kind needs is recorded, and the lifecycle can carry it to every place. */
export function productAcceptance(registration, model) {
  const { product } = registration, checks = Object.entries(ACCEPTANCE_CHECKS).map(([id, label]) => { const record = product.acceptance?.[id] || null; return { id, label, passed: Boolean(record), evidence: record?.evidence || record?.notNeeded || null }; });
  const missing = inspectProduct(product);
  if (model && product.parent && !model[product.parent]) missing.push(`product.parent is not registered: ${product.parent}`);
  return { connected: missing.length === 0, missing, checks, passed: checks.filter(check => check.passed).length, ready: missing.length === 0 && checks.every(check => check.passed) };
}
