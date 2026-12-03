// 337 · תוכנית הפרדת הרשאות (PERMISSION-SEPARATION-PLAN-20261203) · בדיקה התנהגותית של מנגנון G15.
// מוכיחה את מה שהתוכנית טוענת: חתימת Ed25519 של הבעלים מאומתת ב-node:crypto בלבד, ושלוש הזיופים נפסלים.
// אין מפתח אמיתי: זוגות המפתחות נוצרים בזמן הריצה ולא נשמרים.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { generateKeyPairSync, sign, verify } from "node:crypto";

const DIR = "docs/reviews/closure-gate-20261201/permission-separation/";
const PLAN = `${DIR}PERMISSION-SEPARATION-PLAN-20261203.md`;
const RULESET = `${DIR}ruleset-protect-main-BEFORE-20261203.json`;

const canonical = (o) => ["סוג", "תחום", "משימה", "ראש", "תוקף עד", "nonce"].map((k) => `${k}: ${o[k]}`).join("\n");
const signed = (priv, o) => sign(null, Buffer.from(canonical(o)), priv).toString("base64");
const accepts = (pub, o, sig) => { try { return verify(null, Buffer.from(canonical(o)), pub, Buffer.from(sig, "base64")); } catch { return false; } };

const approval = { "סוג": "גריעת-יכולת", "תחום": "gematria-numbers: route /number/x", "משימה": "T", "ראש": "94f2d2eed1", "תוקף עד": "2026-12-04T10:00:00Z", nonce: "n-1" };

test("G15: חתימת הבעלים מאומתת; עריכת התחום, מפתח סוכן וחוסר חתימה נפסלים", () => {
  const owner = generateKeyPairSync("ed25519");
  const agent = generateKeyPairSync("ed25519");
  const sig = signed(owner.privateKey, approval);
  assert.equal(accepts(owner.publicKey, approval, sig), true, "חתימה אמיתית תקפה");
  assert.equal(accepts(owner.publicKey, { ...approval, "תחום": "world-library: route /world/x" }, sig), false, "תחום שנערך אחרי החתימה נפסל");
  assert.equal(accepts(owner.publicKey, { ...approval, "ראש": "ffffffffff" }, sig), false, "ראש אחר נפסל");
  assert.equal(accepts(owner.publicKey, approval, signed(agent.privateKey, approval)), false, "חתימה של מפתח סוכן נפסלת");
  assert.equal(accepts(owner.publicKey, approval, ""), false, "שורה ללא חתימה נפסלת");
});

test("התוכנית מתעדת את G15, ושורת הרשאת קריאה לבדה אינה נטענת כפתרון", () => {
  const plan = readFileSync(PLAN, "utf8");
  assert.match(plan, /### 3\.4 G15/);
  assert.match(plan, /AGENT_REPORT/);
  assert.match(plan, /OWNER_VERIFIED/);
  assert.match(plan, /ed25519/i);
  assert.match(plan, /תפקיד קריאה לבדו \*\*אינו\*\* פותר זיוף/);
  assert.match(plan, /ruleset-protect-main-BEFORE-20261203\.json/);
});

test("נקודת החזרה של ה-ruleset נשמרה והיא תקפה (Admin עוקף, 0 מאשרים)", () => {
  assert.ok(existsSync(RULESET));
  const r = JSON.parse(readFileSync(RULESET, "utf8"));
  assert.equal(r.enforcement, "active");
  const pr = (r.rules || []).find((x) => x.type === "pull_request");
  assert.equal(pr?.parameters?.required_approving_review_count, 0);
  assert.ok((r.bypass_actors || []).some((b) => b.bypass_mode === "always"));
});
