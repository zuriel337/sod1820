// The picture of the newest Post on the Home stays inside its frame, whatever its shape (a portrait picture covered the rows under it, 29.12.2026).
// The real rules of the page, drawn alone: node --test test/home-post-picture-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const dir = "src/components/experience2029/";
const css = ["homeSince.css", "homeFront337.css"].filter(name => existsSync(dir + name)).map(name => readFileSync(dir + name, "utf8")).join("\n");
const shape = (w, h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="navy"/></svg>`)}`;
const SHAPES = { portrait: [900, 1600], square: [1000, 1000], landscape: [1600, 900] };
const picture = src => `<span class="hs337-pic"><img src="${src}" alt="" width="640" height="360"></span>`;
const lead = (src, kind) => `<a class="hs337-lead ${kind}" href="#">${picture(src)}<span><strong>שם הפוסט</strong><small>תאריך</small></span></a>`;

test("a portrait, square or landscape picture never leaves its frame", async () => {
  const browser = await chromium.launch(LOCAL_ONLY);
  try {
    await Promise.all([320, 390, 1100, 1440].map(async width => {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      for (const [name, [w, h]] of Object.entries(SHAPES)) for (const look of [null, "meet", "light", "page"]) {
        const src = shape(w, h);
        await page.setContent(`<html dir="rtl"><style>*{box-sizing:border-box}${css}</style><section class="hs337"><div class="hs337-path">${look ? `<div class="hf337" data-look="${look}">${lead(src, "hf-post")}</div>` : lead(src, "") + lead(src, "hs337-beyond")}</div></section>`);
        await page.waitForFunction(() => [...document.images].every(one => one.complete && one.naturalWidth));
        const out = await page.evaluate(() => [...document.querySelectorAll(".hs337-pic")].map(frame => { const a = frame.getBoundingClientRect(), b = frame.firstChild.getBoundingClientRect(); return { frame: [a.width, a.height].map(Math.round), img: [b.width, b.height].map(Math.round), inside: b.top >= a.top - 1 && b.bottom <= a.bottom + 1 && b.left >= a.left - 1 && b.right <= a.right + 1, seen: b.width > 20 && b.height > 20 }; }));
        for (const one of out) assert.ok(one.inside && one.seen, `${name} ${width} ${look || "list"}: ${JSON.stringify(one)}`);
      }
      await page.close();
    }));
  } finally { await browser.close(); }
});

test("the open rooms keep their height when the Hall is closed and its door leaves", async () => {
  const rules = readFileSync(`${dir}royalHome337.css`, "utf8"), font = readFileSync("public/fonts/Rubik-Hebrew-Common.woff2").toString("base64"); // the lines break by the real letters
  const door = (label, what) => `<a class="palace-door337" href="#"><div class="symbol337"></div><strong>${label}</strong><span>${what}<b> ←</b></span></a>`;
  const browser = await chromium.launch(LOCAL_ONLY);
  try {
    const page = await browser.newPage();
    for (const width of [320, 360, 390, 398, 430, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.setContent(`<html dir="rtl" data-palace337="1" data-study="ink"><style>@font-face{font-family:Rubik;font-weight:300 900;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0 12px;font-family:Rubik,Arial,sans-serif}${rules}</style><div id="root"><div class="sod29-root royal-shell surface-home" data-entry="yes" data-light="dark"><div class="passages337">${door("דף המספר", "לחקירת משיח")}${door("מחשבון גימטריה", "לשם או ביטוי")}${door("מעבדת האותיות", "מילויים וחתכים")}</div></div></div>`);
      await page.evaluate(() => document.fonts.load("550 17px Rubik", "א").then(() => document.fonts.ready));
      const [open, closed] = await page.evaluate(() => { const box = document.querySelector(".passages337"), before = box.offsetHeight; box.lastElementChild.remove(); return [before, box.offsetHeight]; });
      assert.ok(open > 90, `the real rules apply at ${width}: ${open}`);
      assert.ok(open - closed <= 1, `${width}: ${open} became ${closed}`);
    }
  } finally { await browser.close(); }
});
