// Run against the locally served, read-only review artifact. No user session.
// ZURIEL 23.12.2026: one open number of every community message, no extra words; the full figures stay on /stats.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { communityBaseline } from "../src/lib/community/communityStats2029.js";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:["--no-sandbox"] });
try {
  const page = await browser.newPage({ locale:"he-IL", viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  page.setDefaultTimeout(30000);
  const reads = [], errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", res => { if (res.url().includes("/rpc/community_new_message_count_v1")) reads.push(res); });
  await page.goto("http://localhost:3000/community/chat");
  assert.equal(await page.locator('meta[name="community-review-source"]').getAttribute("content"),
    execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim());
  const counter = page.locator(".community-counter:visible");
  await counter.locator("bdi").waitFor();
  assert.equal(await counter.getAttribute("href"),"/stats");
  assert.match((await counter.innerText()).trim(), /^[\d,]+$/);
  assert.ok(Number((await counter.innerText()).replaceAll(",","")) >= communityBaseline.messages);
  for (const width of [320,360,390,1440]) {
    await page.setViewportSize({width,height:900});
    assert.ok(await counter.evaluate(el => document.documentElement.scrollWidth <= innerWidth && el.offsetHeight >= 44));
  }
  assert.equal(reads.length,1);
  assert.deepEqual(errors,[]);
  console.log("PASS • one number of all community messages • 320/360/390/1440 • single read");
} finally {
  await browser.close();
}
