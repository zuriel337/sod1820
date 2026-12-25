import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const hook = readFileSync(new URL("../src/components/experience2029/useGuestNewsletterInvite2029.js", import.meta.url), "utf8");
test("the guest newsletter invitation is time-based only: half a minute on a visible page, no scroll/pixel trigger", () => {
  assert.match(hook, /GUEST_NEWSLETTER_DWELL_MS = 30000/);
  assert.doesNotMatch(hook, /scrollY|addEventListener\("scroll"/);
  assert.match(hook, /document\.hidden/);
});
test("the site does not ask for now (ZURIEL 24.12.2026): the frame's invitation waits for one owner switch, and the forms a reader opens stay", () => {
  const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  assert.match(hook, /export const GUEST_NEWSLETTER_ASKS = false;/);
  assert.match(read("components/experience2029/SystemFrame2029.jsx"), /eligible: GUEST_NEWSLETTER_ASKS && !authLoading && !user/);
});
