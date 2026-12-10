import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ACCESS_STATE, CALCULATOR_ELIGIBILITY, ELIGIBILITY_TIER, PREMIUM_GATE_COPY, SERVER_ENTITLEMENT_AVAILABLE, TRIAL_POLICY, accessAllows, calculatorCapabilityProjection, eligibilityOf,
  isPremiumFeature, resolveCalculatorAccess,
} from "../src/lib/research/calculatorEligibility2029.js";
import { EXPERIENCE_CAPABILITY, getExperienceCapabilityContract } from "../src/lib/experienceCapabilities.js";

// PROPOSAL (ZURIEL 10.12.2026, platform_tiers_law v6): the split is a vocabulary plus a pure resolver. Nothing public is locked, no price/quota/billing exists,
// no client value can open a premium capability, and the administrator opens everything to test it.
test("the basics stay open to everyone, the advanced research is the premium candidate", () => {
  for (const key of ["basic_calculation", "numeric_results", "basic_explanations", "number_pages", "product_actions", "existing_public_tools"]) {
    assert.equal(eligibilityOf(key).tier, ELIGIBILITY_TIER.OPEN, key);
    assert.equal(resolveCalculatorAccess(key).state, ACCESS_STATE.OPEN, key);
  }
  for (const key of ["interactive_illustration", "alternative_fill", "research_path", "advanced_comparison"]) assert.equal(isPremiumFeature(key), true, key);
});

test("a guest or a signed-in non-admin sees the gate; nothing runs behind it", () => {
  for (const key of ["interactive_illustration", "alternative_fill", "research_path", "advanced_comparison"]) {
    const access = resolveCalculatorAccess(key, { isAdmin: false });
    assert.equal(access.state, ACCESS_STATE.PREMIUM_REQUIRED);
    assert.equal(accessAllows(access), false);
  }
});

test("the administrator opens everything to test it", () => {
  for (const entry of CALCULATOR_ELIGIBILITY) {
    const access = resolveCalculatorAccess(entry.key, { isAdmin: true });
    assert.equal(accessAllows(access), true, entry.key);
  }
  assert.equal(resolveCalculatorAccess("alternative_fill", { isAdmin: true }).state, ACCESS_STATE.ADMIN_TEST);
});

test("an unresolved identity is neither the gate nor the capability", () => {
  const access = resolveCalculatorAccess("alternative_fill", { authLoading: true });
  assert.equal(access.state, ACCESS_STATE.UNRESOLVED);
  assert.equal(accessAllows(access), false);
});

test("no client value can grant a premium capability while no server path exists", () => {
  assert.equal(SERVER_ENTITLEMENT_AVAILABLE, false);
  for (const claim of ["granted", true, "premium", { tier: "premium" }]) {
    assert.equal(accessAllows(resolveCalculatorAccess("interactive_illustration", { serverEntitlement: claim })), false);
  }
});

test("a trial is a future option with no quota; the gate copy has no price, no billing and no date", () => {
  assert.equal(TRIAL_POLICY.offered, false);
  assert.equal(TRIAL_POLICY.quota, null);
  const copy = JSON.stringify(PREMIUM_GATE_COPY);
  assert.doesNotMatch(copy, /₪|\$|ש״ח|שקל|לחודש|דולר|\d{2,}/);
  assert.match(PREMIUM_GATE_COPY.noBilling, /אין חיוב ואין מחירים/);
});

test("the capabilities extend the existing contract: no flag, no meter, server-side entitlement, pricing not canonical here", () => {
  for (const entry of CALCULATOR_ELIGIBILITY.filter((item) => item.capability)) {
    const contract = getExperienceCapabilityContract(entry.capability);
    assert.equal(contract.availabilityFlag, null, "a flag change needs ZURIEL");
    assert.equal(contract.entitlement, "resolve_server_side");
    assert.deepEqual([...contract.meters], []);
    const projection = calculatorCapabilityProjection(entry.key, resolveCalculatorAccess(entry.key));
    assert.equal(projection.entitlement, "premium_required");
    assert.equal(projection.serverGateRequiredBeforeExpensiveIO, true);
    assert.equal(projection.pricingCanonicalHere, false);
  }
  assert.ok(Object.values(EXPERIENCE_CAPABILITY).includes("calculator_research_path"));
});

test("the proposal introduces no parallel permission system: no subscription store, no price, no network call", () => {
  const source = readFileSync(new URL("../src/lib/research/calculatorEligibility2029.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /fetch\(|supabase|localStorage|sessionStorage|XMLHttpRequest|stripe|paypal|price\s*[:=]/i);
});
