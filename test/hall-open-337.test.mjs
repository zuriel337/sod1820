// ZURIEL 25.12.2026: "ההיכל פתוח". The Hall's state comes only from its live switch (lock_heichal); no sentence in the code may announce it closed or under construction.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { publicReadingCapability, publicReadingPath } from "../src/lib/publicReadingRelease2029.js";

const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : /\.(?:js|jsx)$/.test(entry.name) ? [join(dir, entry.name)] : []);

test("no screen carries a fixed sentence that the Hall is closed", () => {
  const stale = /ההיכל (?:סגור|נעול)|heichal: \['\/heichal', '[^']*(?:סגור|בבנייה)/;
  assert.deepEqual(files("src").filter(file => !/\.test\.js$/.test(file) && stale.test(readFileSync(file, "utf8"))), []);
});

test("the Hall has no closed notice of its own, and its address keeps its own shell", () => {
  for (const path of ["/heichal", encodeURI("/היכל")]) {
    assert.equal(publicReadingCapability(path), null);
    assert.equal(publicReadingPath(path), "account");
  }
});
