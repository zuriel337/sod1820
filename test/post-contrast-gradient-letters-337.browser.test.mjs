// The live acceptance of a Post reads letters that are filled by their own gradient (the title of the royal gate), and still refuses letters nobody can see.
import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readContrast } from "../scripts/lib/published-post-acceptance-2029.mjs";

test("gradient letters are measured by every stop against the ground behind them, never by the gradient itself", async () => {
  const { chromium } = createRequire(import.meta.url)("playwright"), browser = await chromium.launch(LOCAL_ONLY);
  try {
    const page = await browser.newPage();
    const clip = "-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent";
    await page.setContent(`<main style="background:#ffffff">
      <p id="plain" style="color:#000000">א</p>
      <p id="strong" style="background-image:linear-gradient(color-mix(in srgb,#764717 86%,black),#000000);${clip}">א</p>
      <p id="weak" style="background-image:linear-gradient(#000000,#dddddd);${clip}">א</p>
      <p id="empty" style="background-image:linear-gradient(transparent,transparent);${clip}">א</p>
      <p id="gone" style="background-image:linear-gradient(#000000,#000000);-webkit-text-fill-color:transparent">א</p></main>`);
    const ratios = Object.fromEntries((await readContrast(page.locator("main"), ["#plain", "#strong", "#weak", "#empty", "#gone"])).map(row => [row.selector.slice(1), row.ratio]));
    assert.equal(ratios.plain, 21);
    assert.ok(ratios.strong > 8 && ratios.strong < 21, `the weakest stop decides: ${ratios.strong}`);
    assert.ok(ratios.weak < 1.5, `one pale stop fails the letters: ${ratios.weak}`);
    assert.equal(ratios.empty, 0, "no ink of their own: still a failure");
    assert.equal(ratios.gone, 0, "a transparent fill that is not clipped to the letters: still a failure");
  } finally { await browser.close(); }
});
