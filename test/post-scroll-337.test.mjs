// The open scroll (27.12.2026: the body of EVERY Post speaks the open royal language, not three examples): the layer is chosen by the structure of the body and by the
// traits of what an author drew, never by the address of a Post, and it hides nothing. The look itself is measured in test/post-open-scroll-337.browser.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { postArticleDocumentHtml2029 } from "../src/lib/research/postArticleDocument2029.js";
import { ORDINARY, RESEARCH, WORDPRESS } from "./helpers/openScrollPosts337.mjs";

const sheet = readFileSync(new URL("../src/pages/post2029-royal-gate.css", import.meta.url), "utf8");
const at = sheet.indexOf("The open scroll");
const layer = sheet.slice(sheet.lastIndexOf("/*", at)).replace(/\/\*[\s\S]*?\*\//g, "");
const SCOPE = ".sod29-reading-post[data-post-gate][data-post-character]:not([data-architecture-wireframe]) .sod29-reading-source.sod29-reading-source";
const parts = list => { let depth = 0, from = 0; const out = []; for (let i = 0; i <= list.length; i += 1) { if (list[i] === "(") depth += 1; else if (list[i] === ")") depth -= 1; else if (i === list.length || (list[i] === "," && !depth)) { out.push(list.slice(from, i).trim()); from = i + 1; } } return out; };
const selectors = [...layer.matchAll(/([^{}]+)\{/g)].map(match => match[1].trim()).filter(text => !text.startsWith("@media"));

test("one language for every kind of Post: a research post, an ordinary one, an older WordPress one and one that is not written yet", () => {
  assert.ok(at > 0, "the layer lives in the gate's stylesheet, the last one of the reader");
  const { document } = new JSDOM("").window;
  for (const row of [RESEARCH, ORDINARY, WORDPRESS, { id: 1, title: "פוסט", slug: "any-new-address", content: "<p>מקור</p>" }]) {
    document.body.innerHTML = postArticleDocumentHtml2029(row, { document });
    const source = document.querySelector(".sod29-reading-source");
    assert.ok(source?.matches(SCOPE), `${row.slug}: the first document is in the scope`);
    source.closest(".sod29-reading-post").setAttribute("data-architecture-wireframe", "true");
    assert.equal(source.matches(SCOPE), false, "a wireframe keeps its own look");
  }
});

test("chosen by structure and by authored traits, never by an address, a number or a name of a Post", () => {
  for (const part of selectors.flatMap(parts)) assert.ok(part.includes(SCOPE), `outside the body of a Post: ${part.slice(0, 120)}`);
  assert.doesNotMatch(layer, /data-post-slug|data-ssr-path|data-public-post-id|data-ssr-post|\[id=|#[a-z]/i);
  for (const trait of ["[data-sod-unit]", ".research-reading", ".sod-gematria-box", "blockquote", "[data-map-depth]", '[style*="border"]', "figure", "table"]) assert.ok(layer.includes(trait), trait);
});

test("the colours are roles of the palace, the ornament is the shared one, and a control keeps its focus ring and its size", () => {
  assert.doesNotMatch(layer, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, "no colour of its own");
  assert.match(layer, /var\(--art-rule-azure,url\("\/royal337\/art\/divider-azure\.webp"\)\)/);
  assert.match(layer, /:focus-visible\{outline:2px solid/); assert.match(layer, />summary\{[^}]*min-block-size:44px/);
  assert.match(layer, /@media\(forced-colors:active\)/, "units stay apart when a system paints its own colours");
});

test("nothing is hidden, moved out of the page or made silent, and the opening is not touched", () => {
  assert.doesNotMatch(layer, /display:\s*none|visibility|pointer-events|position:\s*(?:fixed|absolute)|opacity:\s*0|clip-path|text-indent|line-clamp|overflow:\s*hidden|object-fit/);
  assert.doesNotMatch(layer, /\.sod29-reading-(?:cover|hero)|sod29-gate|sod29-post-actions/);
  const silent = [...layer.matchAll(/([^{}]+)\{[^}]*content:none[^}]*\}/g)].flatMap(match => parts(match[1].trim()));
  assert.ok(silent.length);
  for (const part of silent) assert.match(part, /::(?:before|after)\s*$/, "only a drawn line of an old frame is removed, never words");
  assert.doesNotMatch(silent.join(), /gematria-box/, "the words before a claim stay");
});

test("a frame stays where it works: players, code, the action at the end of a Post, and the ground that carries an author's words", () => {
  for (const kept of [/(?:^|[,(\s])(?:pre|code|button|input|audio)[,):\s{]/m, /sod-post-cta/, /letter-shade/]) assert.doesNotMatch(layer.replace(/:not\([^{]*?\)/g, "").replace(/:has\([^)]*\)[^)]*\)/g, ""), kept);
  assert.match(layer, /\[data-theme-2029="dark"\] [^{]*\[data-legacy-panel="dark"\]:not\(video,iframe,img\)/);
  assert.match(layer, /\[data-theme-2029="parchment"\]\) [^{]*\[data-legacy-panel="light"\]:not\(video,iframe,img,a\)/);
});
