// The first part of the Home's latest updates, drawn from what the unit says (Design V2 §14.20): what is missing leaves no hole and is never replaced by something else.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const outfile = resolve(`.test-home-front-${process.pid}.mjs`);
await build({ entryPoints: ["src/components/experience2029/HomeFront337.jsx"], bundle: true, platform: "node", format: "esm", outfile, external: ["react"], loader: { ".css": "empty", ".js": "jsx" }, jsx: "transform", define: { "import.meta.env": "{}" } });
const { default: Front } = await import(pathToFileURL(outfile));
after(() => rm(outfile, { force: true }));

const model = (id, label, more = {}) => ({ id, title: label, thumb: "https://x.test/cover.jpg", item: { sourceKind: "post", label, ...more } });
const post = { model: model("post:1", "הפוסט החדש", { summary: "על מה הוא" }), at: "2026-12-28T10:00:00Z" }, unit = { model: model("post:2", "הבחירות"), at: "2026-12-29", added: "שם מהמרשם" };
const glance = { id: "u", title: null, equations: [], more: 0, meet: null, verse: null, verseAt: null, text: null, picture: null, video: false };
const draw = props => renderToStaticMarkup(React.createElement(Front, { front: [props.post === null ? null : post, props.unit === null ? null : unit].filter(Boolean), post, unit, glance, words: "תקציר מהמרשם", leadMedia: one => React.createElement("img", { src: one.thumb }), Go: ({ x, updates, children, ...rest }) => React.createElement("a", rest, children), when: x => x.at, by: () => "", ...props }));
const one = (phrase, value, method = null) => ({ phrase, value, method });

test("the newest Post stands first and the unit after it, and the cover of a Post is never the picture of a unit", () => {
  const html = draw({});
  assert.ok(html.indexOf("הפוסט החדש") < html.indexOf("היחידה האחרונה שנוספה"));
  assert.equal(html.match(/<img[^>]*cover\.jpg/g).length, 1);
  assert.equal(draw({ glance: { ...glance, picture: "/own.jpg" } }).match(/<img[^>]*own\.jpg/g).length, 1);
});
test("the Post before the newest one is shown with its own picture too, and only the newest is the lead", () => {
  const second = { model: model("post:3", "הפוסט שלפניו"), at: "2026-12-28T08:00:00Z" }, html = draw({ front: [post, second], second });
  assert.equal(html.match(/<img[^>]*cover\.jpg/g).length, 2); assert.equal(html.match(/data-home-update-lead/g).length, 1);
  assert.ok(html.indexOf("הפוסט החדש") < html.indexOf("הפוסט שלפניו"));
});
test("one shared result is said once and every expression keeps its line; different results each keep their own", () => {
  const meet = draw({ glance: { ...glance, meet: 683, equations: [one("יעקב אשר", 683), one("בנימין נתניהו", 683)] } });
  assert.equal(meet.match(/hf-sum/g).length, 1); assert.equal(meet.match(/hf-word"/g).length, 2);
  assert.match(meet, /aria-label="יעקב אשר = 683, בנימין נתניהו = 683"/);
  const apart = draw({ glance: { ...glance, equations: [one("אור", 207), one("רז", 214, "מילוי")], more: 1 } });
  assert.equal(apart.match(/hf-sum/g).length, 2); assert.match(apart, /מילוי/); assert.match(apart, /ועוד ביטוי אחד/); assert.doesNotMatch(apart, /is-meet/);
});
test("what is missing draws nothing: no empty quote, paragraph, picture or equation", () => {
  assert.doesNotMatch(draw({}), /<blockquote|<p>|hf-pic|hf-eq/);
  assert.match(draw({ glance: { ...glance, video: true } }), /לצפייה בתוך הפוסט/);
  assert.doesNotMatch(draw({ unit: null }), /hf-unit/);
  assert.doesNotMatch(draw({ post: null }), /hf-post/);
});
test("on its way the place is held and says so; not read, the registered name and words are told", () => {
  const held = draw({ glance: undefined });
  assert.match(held, /waiting-line/); assert.match(held, /aria-busy="true"/); assert.doesNotMatch(held, /שם מהמרשם<\/strong>/);
  const words = draw({ glance: null });
  assert.match(words, /שם מהמרשם<\/strong>/); assert.match(words, /<p>תקציר מהמרשם<\/p>/);
});
test("every unit has one form: a longer one is cut at the same place and its rest opens under a button; the way into the Post always stays outside the cut", async () => {
  const html = draw({ glance: { ...glance, text: "מילים ".repeat(200) } }), css = await readFile("src/components/experience2029/homeFront337.css", "utf8"), source = await readFile("src/components/experience2029/HomeFront337.jsx", "utf8");
  assert.match(html, /class="hf-told"[^>]*>.*<\/p><\/div><a class="hf-in"/s); assert.ok(html.includes("מילים ".repeat(199)), "nothing is dropped");
  assert.match(css, /\.hf-told\{[^}]*overflow:hidden;max-block-size:var\(--hf-told\)/); assert.match(css, /\.hf-told\[data-long\]\{max-block-size:calc\(var\(--hf-told\) - 54px\)/); assert.match(css, /\.hf-told\[data-open\]\{max-block-size:none\}/);
  assert.match(source, /aria-expanded=\{open\} aria-controls=\{id\}[^\n]*"הצג פחות" : "הצג עוד"/);
});
test("no words over a picture, no box and no gem; one look is left", async () => {
  const css = await readFile("src/components/experience2029/homeFront337.css", "utf8");
  assert.doesNotMatch(css, /border:\s*[1-9]|box-shadow|margin(-block|-inline)?(-start|-end)?:-[2-9]\d/);
  assert.match(css, /\.is-meet/); assert.doesNotMatch(css, /data-look/);
});
