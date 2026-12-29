import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { /* Optional browser, like the gallery reader tests. */ }
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : chromium?.executablePath());
const skip = (!chromium || !executablePath || !existsSync(executablePath)) && "Chromium unavailable";
const css = [
  "components/experience2029/canonicalMediaImage2029", "pages/gallery2029",
  ...["realityRiver", "realityTreasury", "realityPalace", "realityEvents", "worldRealm"].map(n => "components/research/" + n + "2029")
].map(file => readFileSync(new URL("../src/" + file + ".css", import.meta.url), "utf8")).join("\n");

// Exercise actual cascade and replaced-image geometry without contacting the site or fetching any media.
test("a tall image keeps its first and last lines clear of dates and the river tray", { skip }, async () => {
  const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    const image = '<img class="sod29-canonical-media-image" alt="" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22500%22 height=%221500%22/%3E">';
    const date = '<span class="g29-image-date"><span>עדכון</span><time>27.12.2026</time></span>';
    await page.setContent(`<html dir="rtl"><style>* {box-sizing:border-box}${css}</style>
      <div class="g29-gallery">
        <div class="g29-catalog-cover"><span class="g29-image-surface">${image}${date}</span></div>
        <a href="#original" class="g29-canvas"><span class="g29-image-surface">
          ${image.replace('image"', 'image is-primary"')}<span class="g29-image-date is-unknown">תאריך עדכון לא צוין</span>
        </span></a>
      </div>
      <div data-gallery-entry-stream><div class="r29-river"><div class="r29-stage">
        <aside class="r29-detail"></aside><div class="r29-window">
          <article class="r29-picture is-current"><a class="r29-picture-frame"><span class="r29-image-surface">
            ${image}<span class="r29-image-date"><time>27.12.2026</time><span>נוסף לזרם</span></span>
          </span></a></article>
        </div><div class="r29-rod"></div>
      </div></div></div>
      <div class="tr29"><div class="re29-event"><a class="tp29-picture">${image}</a></div>
        <div class="tr29-eye"><a class="tr29-picture">${image}</a></div></div>
      <div class="wr29-rooms" data-one="yes"><div class="wr29-pictures">
        <a class="tr29-doc-open">${image}</a><a class="tr29-doc-open">${image}</a>
      </div></div></html>`);
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
    // Before decode, reserve a block for the image. The tall source below must
    // still take its own ratio once it is available.
    await page.setViewportSize({width:390,height:844});
    for (const sel of [".g29-canvas img", ".tr29-picture img"]) {
      const ratio = await page.locator(sel).evaluate(img => getComputedStyle(img).aspectRatio);
      assert.match(ratio, /^auto [0-9.]+ \/ [0-9.]+$/);
    }
    for (const width of [320, 390, 740, 1366]) {
      await page.setViewportSize({width, height:width === 740 ? 360 : 844});
      const rect = selector => page.locator(selector).first().boundingBox();
      for (const sel of [".g29-catalog-cover", ".g29-canvas", ".r29-picture"]) {
        const img = await rect(sel + " img"), stamp = await rect(sel + " time, " + sel + " .is-unknown");
        assert.ok(stamp.y >= img.y + img.height - 1, sel + " date clear at " + width);
      }
      if (width > 760) continue;
      const track = await rect(".r29-window"), tray = await rect(".r29-detail");
      assert.ok(track.y + track.height <= tray.y + 1, "scrollable area ends before details");
      for (const sel of [".g29-canvas", ".g29-catalog-cover", ".tp29-picture", ".tr29-picture", ".wr29-pictures", ".r29-image-surface"]) {
        const img = await rect(sel + " img"), host = await rect(sel);
        assert.ok(img.width >= host.width - 12 && img.width <= host.width + 1, sel + " uses available width");
        assert.ok(Math.abs(img.height / img.width - 3) < .16, sel + " retains the tall aspect ratio");
      }
    }
  } finally {
    await browser.close();
  }
});
