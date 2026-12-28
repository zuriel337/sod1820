// Run against the locally served, read-only review artifact. No user session.
import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { communityMetrics, communityLifetime } from "../src/lib/community/communityStats2029.js";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath:process.env.CHROMIUM_PATH, args:["--no-sandbox"] });
try {
  const page = await browser.newPage({ locale:"he-IL", viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  page.setDefaultTimeout(30000);
  const responses = {}, errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", res => {
    const name = new URL(res.url()).pathname.split("/rpc/")[1];
    if (["research_pulse_2029","discovery_center_stats_v1","discovery_center_feed_v1"].includes(name)
        && res.request().method() === "POST") (responses[name] ??= []).push(res);
  });
  await page.goto("http://localhost:3000/community/chat");
  assert.equal(await page.locator('meta[name="community-review-source"]').getAttribute("content"),
    execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim());
  const strip = page.locator(".community-stats:visible");
  const button = strip.locator("button");
  const detail = page.locator("#community-stats-detail");
  const switcher = page.locator(".group-toggle:visible");
  async function shot(name) {
    if (!process.env.SHOTS) return;
    await strip.evaluate(el => window.scrollBy({top:el.getBoundingClientRect().top - 110, behavior:"instant"}));
    await page.waitForTimeout(250);
    await strip.screenshot({path:process.env.SHOTS + "/" + name + ".png"});
  }
  await button.locator("bdi").nth(1).waitFor();
  assert.equal(await button.getAttribute("aria-expanded"),"false");
  assert.equal(await detail.isVisible(),false);
  const week = await responses.research_pulse_2029[0].json();
  const expected = communityMetrics({week});
  assert.equal(await button.locator("bdi").nth(1).textContent(),expected.views.toLocaleString("he-IL"));
  for (const width of [320,360,390,1440]) {
    await page.setViewportSize({width,height:900});
    assert.ok(await button.evaluate(el => document.documentElement.scrollWidth <= innerWidth
      && el.lastElementChild.getBoundingClientRect().left > el.getBoundingClientRect().left + 4
      && el.offsetHeight >= 44 && el.scrollWidth <= el.clientWidth + 1
      && [...el.querySelectorAll("span")].every(node => node.scrollWidth <= node.clientWidth + 1)));
    await shot("bar-" + width);
  }
  await page.setViewportSize({width:390,height:844});
  await button.focus();
  await page.keyboard.press("Enter");
  await detail.waitFor();
  await detail.getByText("צפנים ציבוריים בספרייה").waitFor();
  await detail.getByText("גילויים חדשים השבוע").waitFor();
  const stats = await responses.discovery_center_stats_v1[0].json();
  const feed = await responses.discovery_center_feed_v1[0].json();
  const model = communityMetrics({stats,feed,week});
  assert.equal(await button.locator("bdi").first().textContent(), (communityLifetime(stats) ?? 134856).toLocaleString("he-IL"));
  const rows = await detail.locator("dd").allTextContents();
  assert.deepEqual(rows,[model.added,model.writers,model.ciphers,model.discoveries,model.attachments,model.research,model.replies]
    .filter(n => n !== null).map(n => n.toLocaleString("he-IL")));
  assert.equal(await detail.locator(".community-stats-link").getAttribute("href"),"/stats");
  await shot("details");
  await switcher.click();
  await page.locator(".group-message:visible").first().waitFor();
  assert.equal(await detail.count(),1);
  assert.equal(await detail.isVisible(), true);
  await button.click();
  await shot("remez");
  await switcher.click();
  await page.locator(".sod29-community-intro:visible").waitFor();
  assert.equal(await button.getAttribute("aria-expanded"),"false");
  assert.equal(await detail.count(),1);
  for (const [rpc, calls] of Object.entries(responses)) assert.equal(calls.length,1,rpc);
  assert.deepEqual(errors,[]);
  console.log("PASS • chat & Remez • 320/360/390/1440 • live aggregate parity • keyboard • single reads", model);
} finally {
  await browser.close();
}
