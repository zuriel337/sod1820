import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { postArticleDocumentHtml2029 } from "../src/lib/research/postArticleDocument2029.js";

const css = readFileSync(new URL("../src/pages/post2029-royal-gate.css", import.meta.url), "utf8").split("/* Royal scroll ·")[1];
const slugs = ["daniel-1335-dome-of-the-rock-2027", "israel-yishmael-safa-shechina", "bennett-balance-14-1400-14000-20261203"];
test("only the three approved source identities opt into the scroll, including the first document", () => {
  const selector = css.slice(css.indexOf(".sod29-reading-post"), css.indexOf("{"));
  const { document } = new JSDOM("").window;
  for (const [i,slug] of [...slugs,"unrelated"].entries()) {
    const row = { id: [5174,5168,5157,1][i], title:"מגילה",slug,content:"<p>מקור</p>" };
    document.body.innerHTML = postArticleDocumentHtml2029(row,{document});
    const post = document.querySelector(".sod29-reading-post");
    assert.equal(post.matches(selector),i<3);
    post.setAttribute("data-architecture-wireframe","");
    assert.equal(post.matches(selector),false);
  }
});
test("open units keep the existing actions, the shared divider and keyboard focus", () => {
  assert.match(css,/divider-azure/);
  assert.match(css,/focus-visible/);
  assert.doesNotMatch(css,/display:\s*none|pointer-events:\s*none|position:\s*fixed|\.sod29-reading-cover|\.sod29-reading-hero/);
});
