// The open scroll in a real browser (27.12.2026): the body of every Post is open space, at 390 and 1440 pixels and in the three lights, for a research post, an ordinary post and
// an older WordPress post that carry every structure a body draws (test/helpers/openScrollPosts337.mjs). It also proves the way there: with the layer taken out the same page is
// full of boxes, and its words, links and media are the same. The first document and the page that takes over look alike and nothing moves (Speed Law §4).
//   node scripts/build-public-reading-production.mjs && node --test test/post-open-scroll-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { ORDINARY, RESEARCH, WORDPRESS } from "./helpers/openScrollPosts337.mjs";
import { withArticleFirst2029, loadArticleFirstRenderer } from "../public-reading-deploy/api/article-first.js";
import { postArticleProofKey2029 } from "../src/lib/research/postArticlePipeline2029.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the open scroll needs the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const ROWS = [RESEARCH, ORDINARY, WORDPRESS], PATHS = new Map(ROWS.map(row => [row.source === "wordpress" ? `/${row.slug}` : `/post/${row.slug}`, row]));
const pathOf = row => [...PATHS].find(([, value]) => value === row)[0];
await loadArticleFirstRenderer();

async function site({ first = false } = {}, run) {
  const fixture = await startFixture({
    documentFor: ({ path, template }) => { const row = first && PATHS.get(path); if (!row) return null;
      const out = withArticleFirst2029(template, { path, search: "", status: 200, post: row, proven: { [String(row.id)]: postArticleProofKey2029(row) } });
      assert.equal(out.state, "served", row.slug); return out.html; },
    supabase: async ({ url }) => { if (url.pathname !== "/rest/v1/posts" || /order=/.test(url.search)) return null; const row = ROWS.find(value => url.search.includes(value.slug)); return row ? { body: [row] } : null; },
  });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try { await run(browser); } finally { await browser.close(); await fixture.close(); }
}
async function visit(browser, { width, theme, row, forced = false, init = null }) {
  const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow", ...(width < 800 ? { isMobile: true, hasTouch: true } : {}), ...(forced ? { forcedColors: "active" } : {}) });
  await context.addInitScript(value => { try { localStorage.setItem("sod2029:theme-preset", value); localStorage.setItem("sod2029:theme-preset-seeded", "1"); } catch { /* storage closed */ } }, theme);
  if (init) await context.addInitScript(init);
  const page = await context.newPage(), errors = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto(`https://sod1820.co.il${pathOf(row)}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".sod29-reading-source[data-public-post-id] *", { state: "attached", timeout: 45000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
  return { page, errors, close: () => context.close() };
}

// What the body shows: every visible frame, ground and shadow that has no work to do (the marker under an author's yellow words is theirs, and stays), every text with too little contrast, its words, its links and its media.
const LOOK = () => {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1; const paint = canvas.getContext("2d", { willReadFrequently: true });
  const rgba = colour => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = "#000"; paint.fillStyle = colour; paint.fillRect(0, 0, 1, 1); const d = paint.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const contrast = (a, b) => (Math.max(light(a), light(b)) + .05) / (Math.min(light(a), light(b)) + .05);
  const source = document.querySelector(".sod29-reading-source"), ground = rgba(getComputedStyle(source.closest(".sod29-reading-post")).getPropertyValue("--rg-ground"));
  const works = "video,iframe,audio,pre,code,button,a.sod-post-cta,[class*='letter-shade'],th,td,[data-legacy-panel],[data-legacy-tone]";
  const boxes = [], faint = [];
  for (const node of source.querySelectorAll("*")) {
    if (node.closest("svg,style,script,video,audio")) continue;
    const style = getComputedStyle(node), box = node.getBoundingClientRect(); if (box.width < 8 || box.height < 3 || style.visibility === "hidden") continue;
    const edge = ["Top", "Right", "Bottom", "Left"].some(side => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none" && rgba(style[`border${side}Color`])[3] > .04);
    const surface = rgba(style.backgroundColor)[3] > .03 || (/gradient/.test(style.backgroundImage) && !/text/.test(style.backgroundClip) && !/ 1px/.test(style.backgroundSize) && box.height > 3);
    if ((edge || surface || style.boxShadow !== "none") && !node.matches(works)) boxes.push(`${node.localName}.${node.className} ${edge ? "border " : ""}${surface ? "ground " : ""}${style.boxShadow !== "none" ? "shadow" : ""}`);
    if (/text/.test(style.backgroundClip) || ![...node.childNodes].some(child => child.nodeType === 3 && child.data.trim())) continue;
    let under = ground; const layers = []; for (let up = node; up && up !== source.parentElement; up = up.parentElement) layers.push(rgba(getComputedStyle(up).backgroundColor)); for (const colour of layers.reverse()) under = over(colour, under);
    const ratio = contrast(over(rgba(style.webkitTextFillColor || style.color), under), under), large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.6 && +style.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) faint.push(`${ratio.toFixed(2)} ${node.localName}.${node.className} ${node.textContent.trim().slice(0, 24)}`);
  }
  return { boxes, faint, words: source.innerText.replace(/\s+/g, ""), links: [...source.querySelectorAll("a[href],button,summary,[role=button]")].length, media: source.querySelectorAll("video,audio,img,iframe").length, pictures: [...source.querySelectorAll('img')].map(node => { const box = node.getBoundingClientRect(); return box.width > 40 && box.height > 40 && getComputedStyle(node).objectFit !== 'cover'; }), wide: document.documentElement.scrollWidth - innerWidth };
};
const WITHOUT = () => { for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } for (let i = rules.length - 1; i >= 0; i -= 1) if (rules[i].cssText.includes(".sod29-reading-source.sod29-reading-source")) sheet.deleteRule(i); } };

for (const width of [390, 1440]) for (const theme of ["dark", "parchment", "light"]) {
  test(`${width} · ${theme}: the body is open, readable and whole, and its closed parts open`, { timeout: 180000 }, () => site({}, async browser => {
    for (const row of ROWS) {
      const { page, errors, close } = await visit(browser, { width, theme, row });
      const closed = await page.evaluate(LOOK);
      if (row !== RESEARCH) { await page.locator(".sod29-reading-source img").first().scrollIntoViewIfNeeded(); await page.waitForFunction(() => { const node = document.querySelector(".sod29-reading-source img"); return node.complete && node.naturalWidth > 0; }, null, { timeout: 15000 }); }
      await page.evaluate(() => document.querySelectorAll(".sod29-reading-source details").forEach(part => { if (part.open) part.open = false; }));
      for (const summary of await page.locator(".sod29-reading-source details>summary").all()) { const box = await summary.boundingBox(); assert.ok(box.height >= 43.5, `${row.slug}: a summary is ${box.height} high`); await summary.click(); }
      assert.equal(await page.evaluate(() => [...document.querySelectorAll(".sod29-reading-source details")].every(part => part.open)), true, `${row.slug}: every closed part opens`);
      const open = await page.evaluate(LOOK);
      assert.deepEqual([...new Set([...closed.boxes, ...open.boxes])], [], `${row.slug}: no box in the body`);
      assert.deepEqual(open.faint, [], `${row.slug}: contrast`);
      assert.ok(closed.wide <= 0 && open.wide <= 0, `${row.slug}: ${open.wide} px too wide`);
      assert.deepEqual(open.pictures, row === RESEARCH ? [] : [true], `${row.slug}: the picture stands whole`);
      const facts = await page.evaluate(() => { const at = query => { const node = document.querySelector(`.sod29-reading-source ${query}`); return node && getComputedStyle(node); }, before = query => { const node = document.querySelector(`.sod29-reading-source ${query}`); return node && getComputedStyle(node, "::before").backgroundImage; };
        const video = document.querySelector(".sod29-reading-source video"), prose = [...document.querySelectorAll(".sod29-reading-source p")].find(node => node.textContent.length > 100 && !node.closest("blockquote,[style*=center]") && !/center/.test(node.getAttribute("style") || ""));
        return { ornament: before("[data-update-unit]") || before("[data-sod-unit]"), inner: before("[data-sod-unit] [data-sod-unit]"), quiet: before('[data-sod-unit="verse-only"]'), title: at("[data-sod-unit] h2")?.textAlign, prose: prose && getComputedStyle(prose).textAlign, video: video && { controls: video.controls, wide: video.getBoundingClientRect().width } }; });
      if (row !== ORDINARY) { assert.match(facts.ornament, /divider-azure/, "the ornament stands before a unit"); assert.equal(facts.title, "center"); }
      if (row === RESEARCH) assert.doesNotMatch(facts.inner, /divider-azure/, "one ornament, not one inside another");
      if (row === WORDPRESS) assert.doesNotMatch(facts.quiet, /divider-azure/, "a unit without a title stays quiet");
      if (row === ORDINARY) assert.ok(facts.video.controls && facts.video.wide > 200, "the video is there with its controls");
      assert.match(facts.prose, /start|right/, "long text starts from the right");
      // the way there: the same page without the layer
      await page.evaluate(WITHOUT); const was = await page.evaluate(LOOK);
      assert.ok(was.boxes.length >= 3, `${row.slug}: without the layer there are boxes (${was.boxes.length})`);
      assert.deepEqual([open.words, open.links, open.media], [was.words, was.links, was.media], `${row.slug}: the same words, links and media`);
      assert.deepEqual(errors, []); await close();
    }
  }));
}

test("320 pixels and large text: nothing is wider than the page", { timeout: 120000 }, () => site({}, async browser => {
  for (const row of ROWS) for (const zoom of [100, 160]) {
    const { page, close } = await visit(browser, { width: 320, theme: "dark", row });
    await page.evaluate(value => { document.documentElement.style.fontSize = `${value}%`; document.querySelectorAll(".sod29-reading-source details").forEach(part => { part.open = true; }); }, zoom); await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${row.slug} at ${zoom}%`); await close();
  }
}));

test("a system that paints its own colours still tells one unit from the next", { timeout: 60000 }, () => site({}, async browser => {
  const { page, close } = await visit(browser, { width: 390, theme: "dark", row: RESEARCH, forced: true });
  assert.ok(parseFloat(await page.evaluate(() => getComputedStyle(document.querySelector(".research-timeline-stop+.research-timeline-stop")).borderTopWidth)) >= 1); await close();
}));

for (const width of [390, 1440]) test(`${width}: the first document and the page look the same, and nothing in the body moves`, { timeout: 180000 }, () => site({ first: true }, async browser => {
  const watch = () => { window.__moved = []; try { new PerformanceObserver(list => { for (const entry of list.getEntries()) for (const source of entry.sources || []) { const node = source.node?.nodeType === 1 ? source.node : source.node?.parentElement; if (node?.closest?.(".sod29-reading-source")) window.__moved.push([entry.value, node.localName + "." + node.className]); } }).observe({ type: "layout-shift", buffered: true }); } catch { /* unsupported */ }
    const look = () => { const body = document.querySelector('#sod29-ssr-article [data-ssr-body="true"]'); if (body && document.fonts.status === "loaded" && body.getBoundingClientRect().height) window.__first = window.__read(body); if (!document.querySelector(".sod29-reading-source[data-public-post-id]")) requestAnimationFrame(look); };
    window.__read = body => [...body.querySelectorAll("h2,h3,p,blockquote,figure,table,.sod-gematria-box,.research-unit-front,summary")].map(node => { const box = node.getBoundingClientRect(), top = body.getBoundingClientRect().top, style = getComputedStyle(node); return [node.localName, Math.round(box.top - top), Math.round(box.width), Math.round(box.height), style.color, style.fontSize, style.borderTopWidth].join(" "); });
    requestAnimationFrame(look); };
  for (const row of ROWS) {
    const { page, close } = await visit(browser, { width, theme: "dark", row, init: watch });
    await page.waitForFunction(() => window.__sodArticleFirst?.result, null, { timeout: 45000 });
    const seen = await page.evaluate(() => ({ result: window.__sodArticleFirst.result, moved: window.__moved, first: window.__first, now: window.__read(document.querySelector(".sod29-reading-source[data-public-post-id]")) }));
    assert.equal(seen.result, "adopted", row.slug); assert.ok(seen.first?.length, `${row.slug}: the document was read first`);
    assert.deepEqual(seen.moved, [], `${row.slug}: layout shift`); assert.deepEqual(seen.now, seen.first, `${row.slug}: the same places, sizes and colours`);
    await close();
  }
}));
