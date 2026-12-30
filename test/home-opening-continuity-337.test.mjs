// The Home's own opening in its document from the first paint (package 5, owner recording 26.12.2026; scripts/lib/royal-home-opening.mjs).
// The pictures themselves are measured in test/home-opening-continuity-337.browser.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { withHomeOpening2029 } from "../scripts/lib/royal-home-opening.mjs";
import { HOME_OPENING_MARK, withRoutePreloads2029 } from "../public-reading-deploy/route-preload.js";
import { firstWordsHtml2029, withFirstWords2029 } from "../public-reading-deploy/first-words.js";
import { HOME_LIVING_COPY_HE as T } from "../src/lib/homeLivingCopy2029.js";

const shell = await readFile(new URL("../2029.html", import.meta.url), "utf8");
const document = withHomeOpening2029(shell);
const comments = html => html.match(/<!--[\s\S]*?-->/g) || [];

test("the shared document carries the drawing as one inert comment before the root", () => {
  const own = comments(document).filter(comment => comment.startsWith(`<!--${HOME_OPENING_MARK} `));
  assert.equal(own.length, 1);
  assert.equal(document.replace(own[0], ""), shell, "nothing else in the shared document changes");
  assert.ok(document.indexOf(own[0]) + own[0].length === document.indexOf('<div id="root">'));
  assert.throws(() => withHomeOpening2029("<body></body>"), /home_opening_has_no_place/);
});

test("only the Home's own address draws it; an old Post address, a failed answer and every other page do not carry a byte of it", () => {
  const home = withRoutePreloads2029(document, { path: "/", status: 200, search: "?utm_source=x" });
  assert.ok(home.includes('<section class="ho"') && !home.includes(HOME_OPENING_MARK));
  for (const request of [{ path: "/", status: 200, search: "?p=358" }, { path: "/", status: 503 }, { path: "/world", status: 200 }, { path: "/post/a", status: 200 }, { path: "/gematria", status: 200 }])
    assert.equal(withRoutePreloads2029(document, request), shell, JSON.stringify(request));
});

test("the drawing holds real links and the Home's own words, no heading, no progress and no picture to download", () => {
  const home = withRoutePreloads2029(document, { path: "/", status: 200 });
  const drawn = /<section class="ho"[\s\S]*?<\/section>/.exec(home)[0];
  for (const word of [T.gateStart, T.gateLanguage, T.openRooms, T.fresh]) assert.ok(drawn.includes(word), word);
  assert.deepEqual([...drawn.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), ["/start", "/chibur-bein-hasafot-mafteach-lagan", "/number/358?focus=משיח&amp;method=רגיל", "/gematria", "/heichal?lab=gematria"]);
  assert.doesNotMatch(drawn, /<h[1-6]|<img|role="(?:status|progressbar)"|%|2029/);
  assert.doesNotMatch(home.slice(home.indexOf("<style data-royal-home-opening>"), home.indexOf('<section class="ho"')), /url\((?!"data:|%23)/, "the curtains are read from the Home's stylesheet, inside the document");
});

test("the public words, their heading and their links are byte for byte what they were", () => {
  const words = firstWordsHtml2029({ kind: "home" });
  const main = html => /<main class="sod29-first-words"[\s\S]*?<\/main>/.exec(html)?.[0] || /<[a-z]+[^>]*data-first-words="home"[\s\S]*?<\/ul>/.exec(html)[0];
  const before = withFirstWords2029(shell, words).html, after = withRoutePreloads2029(withFirstWords2029(document, words).html, { path: "/", status: 200 });
  assert.equal(main(after), main(before));
  assert.equal((after.match(/<h1\b/g) || []).length, (before.match(/<h1\b/g) || []).length, "one heading");
  assert.doesNotMatch(after.slice(after.indexOf("<style data-royal-home-opening>"), after.indexOf('<section class="ho"')), /first-words[^{}]*\{[^}]*(?:display:none|visibility|opacity:0|clip)/, "never hidden");
});
