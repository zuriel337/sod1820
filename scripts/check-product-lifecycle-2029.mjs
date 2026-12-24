#!/usr/bin/env node
// The acceptance gate of the living product (productLifecycle2029.js): one command for every product and every agent.
//   node scripts/check-product-lifecycle-2029.mjs                       every product: its state, its counted work, what is missing
//   node scripts/check-product-lifecycle-2029.mjs --product <id>        one product, check by check. Ends with 1 while it is not ready for hand-over
// The gate reads records. It approves nothing, opens nothing and never replaces the owner's acceptance or the release gates.
import { existsSync, readFileSync } from "node:fs";
import { ALL_PRODUCT_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { productAcceptance } from "../src/lib/productAcceptance2029.js";
import { projectProducts } from "../src/lib/productLifecycle2029.js";
import { siteLinkById } from "../supabase/functions/_shared/siteLinkRegistry.js";

const root = new URL("../", import.meta.url), preparation = JSON.parse(readFileSync(new URL("public/book-data/books.preparation.json", root), "utf8"));
const model = Object.fromEntries(ALL_PRODUCT_REGISTRATIONS.map(item => [item.surfaceId, item])), seen = projectProducts(ALL_PRODUCT_REGISTRATIONS, { preparation }, siteLinkById);
/** Everything that still stands between one product and its hand-over, in words. */
export function gate(id) {
  const registration = model[id], state = seen.products.find(item => item.id === id); if (!registration || !state) return { id, ready: false, blockers: ["אינו רשום במנגנון מחזור החיים"] };
  const checks = productAcceptance(registration, model), blockers = checks.missing.map(text => `חיבור למנגנון: ${text}`);
  if (!state.href) blockers.push("חיבור למנגנון: אין כתובת רשומה");
  for (const path of registration.acceptanceFixtures) if (path.startsWith("test/") && !existsSync(new URL(path, root))) blockers.push(`הבדיקה הרשומה אינה קיימת: ${path}`);
  if (state.work.percent !== null) for (const step of state.work.open) if (step.id !== "reader") blockers.push(`העבודה: ${step.label}, ${step.completed ?? 0} מתוך ${step.total}`);
  for (const check of checks.checks) if (!check.passed) blockers.push(`בדיקת קבלה ללא ראיה: ${check.label}`);
  return { id, title: state.title, label: state.label, ready: !blockers.length, approved: state.approved, open: state.open, checks: checks.checks, blockers };
}
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const at = process.argv.indexOf("--product"), one = at > 0 ? gate(process.argv[at + 1]) : null;
  if (one) {
    console.log(`${one.title || one.id} · ${one.label || "לא רשום"}`);
    for (const check of one.checks || []) console.log(`  ${check.passed ? "✓" : "·"} ${check.label}${check.evidence ? `: ${check.evidence}` : ""}`);
    for (const line of one.blockers) console.log(`  חסר: ${line}`);
    console.log(one.ready ? `מוכן למסירה. אישור הבעלים: ${one.approved ? "רשום" : "טרם ניתן"}. פתוח באתר: ${one.open ? "כן" : "לא"}.` : "עדיין אינו מוכן למסירה.");
    process.exitCode = one.ready ? 0 : 1;
  } else for (const { id } of seen.products) { const item = gate(id); console.log(`${item.ready ? "מוכן" : "בעבודה"}\t${item.label}\t${item.title}\t${id}\tחסרים ${item.blockers.length}`); }
}
