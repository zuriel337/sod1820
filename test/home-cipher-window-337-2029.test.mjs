import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeCipherSplit, HOME_CIPHER_WINDOW } from "../src/lib/homeCipherWindow2029.js";

// ZURIEL 2.12.2026: the three newest ciphers roll in the map's window; the shelf continues after them; nothing shown in "עדכונים אחרונים" is repeated.
const cipher = n => ({ id: `c${n}`, sourceRef: `els_records:c${n}`, href: `/codes/slug-${n}`, title: `צופן ${n}` });
const all = [1, 2, 3, 4, 5, 6, 7, 8].map(cipher);

test("the window is the three newest; the shelf is what comes after; they never overlap", () => {
  const { window, rest } = homeCipherSplit(all, []);
  assert.equal(HOME_CIPHER_WINDOW, 3);
  assert.deepEqual(window.map(item => item.id), ["c1", "c2", "c3"]);
  assert.deepEqual(rest.map(item => item.id), ["c4", "c5", "c6", "c7", "c8"]);
  assert.equal(new Set([...window, ...rest].map(item => item.id)).size, all.length);
});

test("what 'עדכונים אחרונים' already shows is left out of both, by id, by the occurrence or by address", () => {
  const exclude = [{ id: "x", item: { sourceRef: "els_records:c1" } }, { id: "c2" }, { href: "/codes/slug-4" }];
  const { window, rest } = homeCipherSplit(all, exclude);
  assert.deepEqual(window.map(item => item.id), ["c3", "c5", "c6"]);
  assert.deepEqual(rest.map(item => item.id), ["c7", "c8"]);
  assert.deepEqual(homeCipherSplit(null, exclude), { window: [], rest: [] });
});

test("Home wiring: the map card has no sample and carries the window; window and shelf get the same exclusion; other users of the row are unchanged", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.match(home, /const HOME_MAP_SAMPLE = false;/);
  assert.match(home, /slot=\{HOME_MAP_SAMPLE \? null : <Suspense fallback=\{null\}><HomeCipherWindow2029 exclude=\{exclude\} \/><\/Suspense>\}/);
  assert.match(home, /<HomeFlagshipRegion state=\{seriesState\} worldOpen=\{worldOpen\} exclude=\{updatesShown\} \/>/);
  assert.match(home, /LatestCipherRowSlot2029 showLogo exclude=\{updatesShown\}/);
  assert.match(home, /const updatesShown = useMemo\(\(\) => latest\.slice\(0, HOME_LATEST_FIRST\)/);
  const row = readFileSync(new URL("../src/components/experience2029/LatestCipherRow2029.jsx", import.meta.url), "utf8");
  assert.match(row, /fetchPublicLibrary2029\(\{ kind: "codes", collection: "latest", limit: 6, signal: controller\.signal \}\)/, "without `exclude` the row reads its own six exactly as before");
  const view = readFileSync(new URL("../src/components/experience2029/HomeCipherWindow2029.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(view, /style=\{\{/, "no inline look");
  assert.match(view, /prefers-reduced-motion/);
});
