#!/usr/bin/env node
// The ten acceptance checks of a book, one procedure for every book that is read by parts, on the built public product (never the live site, never the
// real database): the page, the client and the worker run unmodified and a local fixture answers for them.
//   node scripts/royal-books/accept.mjs <slug> <390|1440> <file of the scan> <walk|use|strain|closed> [folder for pictures]
// The book is opened for the run only, by the answer that its own flag gives here. Nothing is recorded by this script: it prints what was seen.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { startFixture } from "../../test/helpers/authBrowserFixture.mjs";
import { approvedInBuild } from "../../test/helpers/bookApprovals337.mjs";
import { getBookReaderManifest } from "../../src/data/bookReader2029.js";
import { bookPlace } from "../../src/data/bookIntake.js";
import { bookFlag } from "../../src/data/bookRegistrations2029.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const [slug, size, scan, stage, pictures] = process.argv.slice(2), width = Number(size), phone = width < 700, book = getBookReaderManifest(slug), base = `/book/${slug}`, failed = [], seen = {};
const file = readFileSync(scan), note = (id, name, value) => { (seen[id] ||= {})[name] = value; }, state = { open: true, breakPart: false, breakScan: false, blockStore: false, rest: [], scans: [] };
const check = async (id, name, work) => { const began = Date.now(), tell = word => process.env.TRACE && console.error(word, id, name, Date.now() - began); try { const value = await work(); note(id, name, value ?? "ok"); tell("ok"); } catch (error) { tell(`FAILED ${String(error.message).slice(0, 200)}`); failed.push(`${id} · ${name} · ${String(error.message).split("\n")[0].slice(0, 260)}`); } };
const wanted = (row, query) => { const [how, value] = [query.slice(0, query.indexOf(".")), query.slice(query.indexOf(".") + 1)]; return how === "eq" ? row === value : how === "in" ? value.slice(1, -1).split(",").map(x => x.replace(/"/g, "")).includes(row) : how === "like" ? new RegExp(`^${value.replace(/[*%]/g, ".*")}$`).test(row) : true; };
// A book without an approval has no files in the build. The run is of the book as it will be after the approval, so its record gets a simulated one
// and its files answer as the site would give them. Nothing of it is written to the build.
const dist = new URL("../../public-reading-deploy/dist/assets/", import.meta.url), kept = new URL("../../public-reading-deploy/.generated/closed-books/", import.meta.url);
const record = readdirSync(dist).filter(name => name.endsWith(".js")).map(name => [name, approvedInBuild(readFileSync(new URL(name, dist), "utf8"), slug)]).find(([, code]) => code); assert.ok(record, "no record of the books in the build");
const file2 = path => { const to = new URL(decodeURIComponent(path.slice(11)), kept); return path.startsWith(`/book-data/${slug}`) && existsSync(to) ? { type: "application/json", body: readFileSync(to) } : null; };
const site = await startFixture({
  staticAsset: ({ path }) => state.breakPart && path.startsWith(`/book-data/${slug}/`) ? { status: 503, type: "text/plain", body: "down" } : file2(path),
  supabase: ({ url, method, headers }) => {
    if (url.pathname.startsWith("/storage/v1/object/public/gallery/")) {
      state.scans.push(method); if (state.breakScan) return { status: 404, body: {} };
      const range = /^bytes=(\d+)-(\d*)$/.exec(headers.range || ""), all = { "accept-ranges": "bytes", etag: '"scan"', "access-control-expose-headers": "*" };
      if (!range) return { type: "application/pdf", body: method === "HEAD" ? "" : file, headers: { ...all, "content-length": file.length } };
      const from = Number(range[1]), to = Math.min(range[2] ? Number(range[2]) : file.length - 1, file.length - 1);
      return { status: 206, type: "application/pdf", body: file.subarray(from, to + 1), headers: { ...all, "content-range": `bytes ${from}-${to}/${file.length}`, "content-length": to - from + 1 } };
    }
    if (url.pathname === "/rest/v1/site_flags") { const rows = ["lock_books", bookFlag(slug)].map(key => ({ key, enabled: key === "lock_books" ? false : !state.open, mode: "all", updated_at: "2026-12-29T00:00:00Z" })); return { body: rows.filter(row => !url.searchParams.get("key") || wanted(row.key, url.searchParams.get("key"))) }; }
    if (url.pathname.startsWith("/rest/v1/")) state.rest.push(`${method} ${url.pathname}${url.search}`);
    return null;
  },
});
const browser = await chromium.launch({ args: site.chromiumArgs, env: site.browserEnv }), view = { viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone };
const room = async (theme = "dark", extra = {}) => {
  const context = await browser.newContext({ ...view, ...extra }), log = [], errors = [];
  await context.route(`**/assets/${record[0]}`, route => route.fulfill({ contentType: "text/javascript", body: record[1] }));
  await context.addInitScript(([name, block]) => { try { localStorage.setItem("sod2029:theme-preset", name); } catch { /* the storage is off */ } if (block) Object.defineProperty(globalThis, "localStorage", { get() { throw new DOMException("off", "SecurityError"); } });
    window.__cls = 0; new PerformanceObserver(list => list.getEntries().forEach(item => { if (!item.hadRecentInput) window.__cls += item.value; })).observe({ type: "layout-shift", buffered: true }); }, [theme, state.blockStore]);
  const page = await context.newPage(); page.setDefaultTimeout(9000); page.on("request", request => log.push(request)); page.on("pageerror", error => errors.push(error.message.slice(0, 160)));
  return { context, page, log, errors, go: async (address, ready = ".arb29 h1") => { await page.goto(site.origin + address); await page.waitForSelector(ready, { timeout: 20000 }).catch(async error => { throw new Error(`${address}: ${error.message.split("\n")[0]} ${JSON.stringify(errors)} ${(await page.evaluate(() => document.body.innerText)).slice(0, 200)}`); }); }, read: () => page.waitForSelector(".bkp-block", { timeout: 20000 }) };
};
const letters = text => String(text || "").replace(/[^\p{L}\p{N}]/gu, ""), flat = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (page, name, full = false) => { if (pictures) { mkdirSync(pictures, { recursive: true }); await page.screenshot({ path: `${pictures}/${slug}-${width}-${name}.png`, fullPage: full }); } };
const partOf = part => JSON.parse(readFileSync(new URL(`../../public/book-data/${slug}/${part.id}.json`, import.meta.url)));

/** Names, headings, ids, sizes of touch and contrast, computed from what is drawn. */
const inspect = page => page.evaluate(() => {
  const root = document.querySelector(".arb29"), vis = node => node.getClientRects().length && node.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }), canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = value => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = value; canvas.fillRect(0, 0, 1, 1); return canvas.getImageData(0, 0, 1, 1).data; }, lum = data => { const f = [data[0], data[1], data[2]].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const heads = [...root.querySelectorAll("h1,h2,h3,h4")].filter(vis).map(node => Number(node.tagName[1])), act = [...root.querySelectorAll("a,button,input,summary")].filter(vis), low = new Set(), ids = [...document.querySelectorAll("[id]")].map(node => node.id);
  const jumps = heads.filter((level, i) => i && level - heads[i - 1] > 1).length, small = act.filter(node => { const box = node.getBoundingClientRect(); return (box.height < 43.5 || box.width < 23.5) && box.width > 1 && !node.closest("p,dd,small,.bkp-credit"); }).map(node => `${(node.innerText || node.ariaLabel || "").trim().slice(0, 24)}:${Math.round(node.getBoundingClientRect().width)}x${Math.round(node.getBoundingClientRect().height)}`);
  for (const node of root.querySelectorAll("*")) {
    if (!vis(node) || ![...node.childNodes].some(item => item.nodeType === 3 && item.data.trim()) || node.closest(".src-cover,.bkp-leaf,[aria-hidden=true],svg,.bke-stand")) continue;
    let at = node, ground = null, picture = false, stops = null; while (at) { const style = getComputedStyle(at); if (/url\(/.test(style.backgroundImage)) { picture = true; break; }
      // A ground that is a gradient of full colours is measured at its worst colour.
      const all = /gradient/.test(style.backgroundImage) ? (style.backgroundImage.match(/(?:rgba?|color|oklab|oklch|color-mix)\((?:[^()]|\([^()]*\))*\)/g) || []).map(rgb).filter(c => c[3] > 250) : []; if (all.length > 1) { stops = all.map(c => [...c]); ground = stops[0]; break; } const c = rgb(style.backgroundColor); if (c[3] > 250) { ground = c; break; } at = at.parentElement; }
    if (picture || !ground) continue; const style = getComputedStyle(node), a = lum(rgb(style.color)), ratio = Math.min(...(stops || [ground]).map(lum).map(b => (Math.max(a, b) + .05) / (Math.min(a, b) + .05))), big = parseFloat(style.fontSize) >= 24 || parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700;
    if (ratio < (big ? 3 : 4.5)) low.add(`${node.textContent.trim().slice(0, 24)}:${ratio.toFixed(2)}`);
  }
  return { h1: heads.filter(level => level === 1).length, jumps, nameless: act.filter(node => !(node.innerText || node.getAttribute("aria-label") || node.labels?.[0]?.innerText || "").trim()).map(node => node.outerHTML.slice(0, 90)), twice: ids.filter((id, i) => ids.indexOf(id) !== i), small, low: [...low], serif: [...root.querySelectorAll("*")].filter(node => vis(node) && !/Rubik|Noto Sans|Plex/i.test(getComputedStyle(node).fontFamily)).length, cls: Number(window.__cls.toFixed(4)) };
});
const clean = (result, where) => { const bad = Object.entries({ h1: result.h1 !== 1, jumps: result.jumps, nameless: result.nameless.length, twice: result.twice.length, small: result.small.length, low: result.low.length, serif: result.serif, cls: result.cls > .1 }).filter(([, value]) => value).map(([key]) => `${key}=${JSON.stringify(result[key]).slice(0, 160)}`); assert.ok(!bad.length, `${where}: ${bad.join(" ")}`); };

// The whole book, part after part, by the arrow at the end of each part: every page, every word and every explanation that was prepared is on the screen.
const walk = async () => {
  const at = await room("dark"), { page } = at, pages = [], jumps = [], told = new Set(); let passages = 0, notes = 0; await at.go(base);
  await check("function", "from the entrance to the first part", async () => { await page.click('[data-action-id="book.read"]'); await at.read(); assert.equal(await page.textContent(".arb29-title"), book.chapters[0].title); });
  for (const [i, part] of book.chapters.entries()) {
    await check("content", part.id, async () => {
      const data = partOf(part); await page.waitForFunction(title => document.querySelector(".arb29-title")?.textContent === title && document.querySelector(".bkp-block"), part.title, { timeout: 20000 });
      // What a reader meets: the arrival, the way down the page, and an explanation that a hand opens. Only after that the runner opens all of them at once.
      await page.waitForTimeout(400); for (const share of [.5, 1, 0]) { await page.evaluate(at => scrollTo(0, at * document.documentElement.scrollHeight), share); await page.waitForTimeout(120); }
      const fold = page.locator(".arb29 .bkp-block details > summary").first(); if (await fold.count()) { await fold.click(); await page.waitForTimeout(150); }
      jumps.push(await page.evaluate(() => window.__cls));
      await page.evaluate(() => document.querySelectorAll(".arb29 details").forEach(node => { node.open = true; }));
      const said = letters(await page.evaluate(() => document.querySelector(".bkp-pages").textContent)), on = await page.evaluate(() => [...document.querySelectorAll(".bkp-gloss")].map(node => Number(node.id.slice(1))));
      const own = data.blocks.flatMap(block => block.glosses.map(gloss => gloss.page)); assert.deepEqual(on, own); pages.push(...on);
      for (const block of data.blocks) { for (const gloss of block.glosses) { assert.ok(gloss.say || gloss.points, `page ${gloss.page} says nothing`); for (const text of [gloss.say, ...(gloss.points || [])]) assert.ok(said.includes(letters(text)), `page ${gloss.page} is cut`); }
        for (const item of [...block.items, ...(block.more || [])]) { // A unit that only names a section has no words of its own: its name is the title of the page.
          for (const text of [item.words, item.say, item.words || item.say ? item.ask : item.ask?.replace(/^[^:]+: /, "")]) assert.ok(said.includes(letters(text)), `${item.id || item.ask} is cut`); if (item.words) passages++; } }
      for (const text of Object.values(book.intake.words?.said || {})) if (said.includes(letters(text))) told.add(text);
      for (const line of (book.intake.notes || []).filter(item => item.page >= part.from && item.page <= part.to)) { assert.ok(said.includes(letters(line.text)), "a reservation is missing"); notes++; }
      assert.ok(await page.locator(".bkp-credit").count(), "no credit"); assert.ok(await flat(page) <= 0, "the page is wider than the screen"); await page.waitForTimeout(100); await page.evaluate(() => { window.__cls = 0; });
    });
    if (i + 1 < book.chapters.length) await check("navigation", `after ${part.id}`, async () => { await page.click('.arr29-turn [rel="next"]'); await page.waitForURL(`**${base}/${book.chapters[i + 1].id}`); });
  }
  await check("content", "all the pages, each once and in order", () => { const all = [...new Set(pages)]; assert.equal(all.length, pages.length, "a page is said twice"); assert.deepEqual([...all].sort((a, b) => a - b), Array.from({ length: book.pdfPages }, (_, i) => i + 1).filter(n => all.includes(n))); assert.equal(all.length, book.pdfPages, `missing ${Array.from({ length: book.pdfPages }, (_, i) => i + 1).filter(n => !all.includes(n)).slice(0, 12)}`); return `${all.length} pages, ${passages} passages, ${notes} reservations, ${book.chapters.length} parts`; });
  await check("content", "every reservation on the words is said beside them", () => { assert.equal(told.size, Object.keys(book.intake.words?.said || {}).length); return told.size; });
  await check("navigation", "the last part has no way on", async () => assert.equal(await page.locator('.arr29-turn [rel="next"]').count(), 0));
  await check("design", "no jump while reading", () => { const most = Math.max(...jumps); assert.ok(most <= .1, `CLS ${most}`); return most; });
  await check("security", "nothing in the words is run", async () => { assert.equal(await page.locator(".arb29 script,.arb29 iframe,.arb29 [onclick],.arb29 [onerror]").count(), 0); });
  assert.deepEqual(at.errors, []); await at.context.close();
};

const use = async () => {
  const at = await room(phone ? "dark" : "light"), { page, log } = at, middle = book.chapters[Math.floor(book.chapters.length / 2)], inside = Math.min(middle.to, middle.from + 1);
  await at.go(base); await page.waitForTimeout(900); await shot(page, "entrance"); await check("design", "the entrance fits", async () => assert.ok(await flat(page) <= 0));
  await check("content", "the edition, its witness and what is not known of it are said at the entrance", async () => { const said = letters(await page.textContent(".arr29-about")), { line, scan, open } = book.intake.edition; for (const text of [line, scan, open].filter(Boolean)) assert.ok(said.includes(letters(text)), text); return open || "nothing is open"; });
  await check("accessibility", "entrance", async () => clean(await inspect(page), "entrance"));
  await check("function", "the contents lead to every part", async () => { const to = await page.locator('[data-action-id="book.part"]').evaluateAll(all => all.map(node => node.getAttribute("href"))); assert.deepEqual(to, book.chapters.map(part => bookPlace(book, part.from).href)); return to.length; });
  await check("function", "the address of a page", async () => { await at.go(`${base}?page=${inside}`); await at.read(); await page.waitForFunction(id => { const box = document.getElementById(id)?.getBoundingClientRect(); return box && box.top > -40 && box.top < innerHeight * .6; }, `p${inside}`, { timeout: 8000 }); });
  await check("accessibility", "part", async () => { await page.waitForTimeout(500); clean(await inspect(page), middle.id); }); if (book.intake.leaf) await check("function", "the print of the page stands beside its explanation", async () => { await page.waitForFunction(id => [...(document.getElementById(id)?.closest(".bkp-block") || document).querySelectorAll(".bkp-leaf canvas,.bkp-leaf img")].some(node => (node.width || node.naturalWidth) > 100 && node.checkVisibility()), `p${inside}`, { timeout: 15000 }); await page.waitForTimeout(400); }); await shot(page, "part");
  await check("recovery", "after a reload the page is found again", async () => { await page.reload(); await at.read(); await page.waitForFunction(id => { const box = document.getElementById(id)?.getBoundingClientRect(); return box && box.top > -400 && box.top < innerHeight; }, `p${inside}`, { timeout: 8000 }); });
  await check("function", "back to the place", async () => { await at.go(base); assert.match(await page.textContent('[data-action-id="book.read"]'), new RegExp(`להמשיך בעמוד ${inside}`)); await page.click('[data-action-id="book.read"]'); await at.read(); });
  // A word that is really in the text of the book, from the middle of it.
  const text = JSON.parse(readFileSync(new URL(`../../public${book.pageTextUrl}`, import.meta.url))).pages, page2 = text.filter(item => letters(item.text || item.raw_text).length > 200)[Math.floor(text.length / 3)] || text.find(item => letters(item.text || item.raw_text).length > 60), word = (String(page2.text || page2.raw_text).normalize("NFD").replace(/[\u0591-\u05c7]/g, "").match(/(?<![\p{L}״׳"'])[א-ת]{4,8}(?![\p{L}״׳"'])/gu) || [])[3];
  await check("function", "search finds a word of the book and leads to it", async () => { const box = page.locator('[data-action-id="book.find"]'); await box.scrollIntoViewIfNeeded(); await box.fill(word); await page.waitForSelector(".bkp-found button,.bkp-found a", { timeout: 9000 }); const said = await page.textContent(".bkp-found"); assert.match(said, /נמצא/); await shot(page, "search"); await box.press("Enter"); await page.waitForTimeout(700); await at.read(); return `${word}: ${said.slice(0, 22)}`; });
  await check("function", "a word that is not in the book says so", async () => { const box = page.locator('[data-action-id="book.find"]'); await box.fill("קקקקטטטט"); await page.waitForFunction(() => /לא נמצאה/.test(document.querySelector(".bkp-found")?.textContent || "")); });
  await check("privacy", "what was looked for and where one reads leave no trace outside", async () => {
    const out = log.filter(item => !item.url().startsWith("data:") && !item.url().startsWith("blob:")), told = out.filter(item => decodeURIComponent(item.url()).includes(word) || (item.postData() || "").includes(word)); assert.deepEqual(told.map(item => item.url()), []);
    const kept = await page.evaluate(() => Object.keys(localStorage)), book2 = kept.filter(key => /book/.test(key)); assert.ok(book2.every(key => /^sod2029:book-(?:page|place):/.test(key)), book2.join()); assert.deepEqual((await at.context.cookies()).map(item => item.name).filter(name => name !== "sod_id"), [], "a new cookie"); // sod_id is the visitor's cookie of the whole site
    const foreign = [...new Set(out.map(item => new URL(item.url()).host))].filter(host => !["sod1820.co.il", "linswmnnkjxvweumprav.supabase.co"].includes(host)), sent = [...new Set(out.filter(item => !["GET", "HEAD"].includes(item.method())).map(item => `${item.method()} ${new URL(item.url()).pathname}`))];
    assert.ok(!out.some(item => !["GET", "HEAD"].includes(item.method()) && new RegExp(`page=${inside}|"page":${inside}\\b`).test(item.postData() || "")), "the page that is read is sent"); return { kept: book2, foreign, sent }; });
  await check("function", "the scan opens at the page, turns and closes", async () => {
    await page.locator(`[data-action-id="book.page"]`).first().click(); await page.waitForSelector("dialog.arb29-source[open]"); const drawn = () => page.waitForFunction(() => { const c = document.querySelector("dialog.arb29-source canvas"); if (!c || !c.width) return false; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let dark = 0; for (let i = 0; i < d.length; i += 400) if (d[i] < 140 && d[i + 3] > 200) dark++; return dark > 12; }, null, { timeout: 25000 });
    await drawn().catch(async error => { await shot(page, "scan-blank"); throw error; }); const title = () => page.textContent("#arb29-source-title"), one = await title(); await shot(page, "scan"); await page.locator("dialog.arb29-source header button").nth(1).click(); await page.waitForFunction(was => document.querySelector("#arb29-source-title").textContent !== was, one); await page.keyboard.press("Escape"); await page.waitForSelector("dialog.arb29-source", { state: "detached" });
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.actionId), "book.page", "the focus did not come back"); return one.trim(); });
  await check("sharing", "the link of one place is taken and leads to it", async () => { await at.go(`${base}/${middle.id}`); await at.read(); await page.evaluate(() => { window.__sent = []; Object.defineProperty(navigator, "share", { configurable: true, value: async data => { window.__sent.push(data.url); } }); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.__sent.push(text); } } }); });
    const button = page.locator('.bkp-pages :is([aria-label="לשתף את הקטע"],[aria-label="לשתף את העמוד"])').nth(1); await button.scrollIntoViewIfNeeded(); await button.click(); await page.locator('[data-action-id="share.copy"]:visible').first().click(); await page.waitForFunction(() => window.__sent.length > 0); const sent = (await page.evaluate(() => window.__sent)).join(" "), link = /https:\/\/sod1820\.co\.il(\/book\/[^\s?#]+)[^\s#]*#([\w-]+)/.exec(sent); assert.ok(link, sent); assert.equal(link[1], `${base}/${middle.id}`);
    await at.go("/books", "h1"); await at.go(`${link[1]}#${link[2]}`); await at.read(); await page.waitForFunction(id => { const box = document.getElementById(id)?.getBoundingClientRect(); return box && box.top > -20 && box.top < innerHeight; }, link[2]); return `#${link[2]}`; });
  await check("security", "every way out is safe", async () => { const out = await page.locator('.arb29 a[target="_blank"]').evaluateAll(all => all.map(node => [node.href, node.rel])); assert.ok(out.every(([href, rel]) => href.startsWith("https://") && /noreferrer|noopener/.test(rel)), JSON.stringify(out)); return out.length; });
  await check("navigation", "an address that the book does not have", async () => { await at.go(`${base}/no-such-part`); assert.match(await page.textContent(".arb29 h1"), /אין מקום כזה/); await at.go(`${base}?page=99999`); await page.waitForTimeout(400); const said = await page.textContent(".arb29 h1"); await shot(page, "no-place"); await page.locator(".arb29 a.is-primary").click(); await page.waitForSelector("#contents"); return said; });
  await check("navigation", "from a part to the contents of the book", async () => { await at.go(`${base}/${middle.id}`); await at.read(); await page.evaluate(() => [...document.querySelectorAll(".arr29-back a")].at(-1).click()); await page.waitForFunction(() => { const box = document.getElementById("contents")?.getBoundingClientRect(); return box && box.top > -20 && box.top < innerHeight / 2; }); });
  await check("navigation", "back and forward keep the place", async () => { await at.go(`${base}/${middle.id}`); await at.read(); await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(500); const y = await page.evaluate(() => scrollY); await page.evaluate(() => document.querySelector(".arr29-turn a").click()); await page.waitForTimeout(900); await page.goBack(); await at.read(); await page.waitForTimeout(1200); const now = await page.evaluate(() => scrollY); assert.ok(Math.abs(now - y) < 60, `${y} → ${now}`); });
  assert.deepEqual(at.errors, []); await at.context.close();
};

const strain = async () => {
  await check("accessibility", "the other lights", async () => { for (const theme of ["parchment", phone ? "light" : "dark"]) { const at = await room(theme); await at.go(base); await at.page.waitForTimeout(500); clean(await inspect(at.page), `entrance ${theme}`); await at.go(`${base}/${book.chapters[1].id}`); await at.read(); await at.page.waitForTimeout(400); clean(await inspect(at.page), `part ${theme}`); await shot(at.page, `part-${theme}`); await at.context.close(); } });
  await check("accessibility", "keyboard alone", async () => { const at = await room("dark"), { page } = at; await at.go(`${base}/${book.chapters[0].id}`); await at.read(); const order = []; let unseen = 0; for (let i = 0; i < 90; i++) { await page.keyboard.press("Tab"); const now = await page.evaluate(() => { const node = document.activeElement; if (!node?.closest(".arb29")) return null; const s = getComputedStyle(node), box = node.closest(".write337") || node, b = getComputedStyle(box); return [node.dataset.actionId || node.tagName, s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== "none" || b.outlineStyle !== "none" || b.boxShadow !== "none"]; }); if (now) { order.push(now[0]); if (!now[1]) unseen++; } }
    assert.ok(order.includes("book.print") && order.includes("book.find"), order.slice(0, 20).join()); assert.equal(unseen, 0, `${unseen} places without a visible focus`); await page.locator('[data-action-id="book.print"]').focus(); await page.keyboard.press("Enter"); await page.waitForSelector("dialog.arb29-source[open]"); await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => Boolean(document.activeElement.closest("dialog")))); await page.keyboard.press("Escape"); await at.context.close(); return order.length; });
  await check("accessibility", "large text, still motion, forced colours", async () => { const at = await room("dark", { reducedMotion: "reduce", forcedColors: "active" }), { page } = at; await at.go(`${base}/${book.chapters[0].id}`); await at.read(); await page.addStyleTag({ content: "html{font-size:200%!important}" }); await page.waitForTimeout(400); assert.ok(await flat(page) <= 0, `wider by ${await flat(page)}`); assert.equal(await page.evaluate(() => document.getAnimations().filter(item => item.playState === "running" && item.effect.getTiming().iterations === Infinity && item.effect.target?.closest(".arb29")).length), 0); await shot(page, "large"); await at.context.close(); });
  await check("recovery", "a part that did not load is asked again", async () => { state.breakPart = true; const at = await room("dark"), { page } = at; await at.go(`${base}/${book.chapters[0].id}`); await page.getByText("החלק לא נטען.").waitFor({ timeout: 9000 }); await shot(page, "part-failed"); state.breakPart = false; await page.getByRole("button", { name: "לנסות שוב" }).click(); await at.read(); await at.context.close(); });
  await check("recovery", "a scan that does not answer says so and the reading stays", async () => { state.breakScan = true; const at = await room("dark"), { page } = at; await at.go(`${base}/${book.chapters[0].id}`); await at.read(); await page.click('[data-action-id="book.print"]'); await page.waitForFunction(() => /לא ניתן להציג|לא נפתח|לא נטע/.test(document.querySelector("dialog.arb29-source")?.textContent || ""), null, { timeout: 15000 }); const said = await page.textContent("dialog.arb29-source [data-book-pdf-frame]"); await shot(page, "scan-failed"); await page.keyboard.press("Escape"); assert.ok(await page.locator(".bkp-block").count()); state.breakScan = false; await at.context.close(); return said.trim().slice(0, 90); });
  await check("recovery", "without a storage the book is read", async () => { state.blockStore = true; const at = await room("dark"); await at.go(base); await at.page.click('[data-action-id="book.read"]'); await at.read(); assert.deepEqual(at.errors, []); state.blockStore = false; await at.context.close(); });
};
const closed = () => check("security", "a closed book lets no word out", async () => { state.open = false; const before = state.scans.length, at = await room("dark"); await at.page.goto(`${site.origin}${base}/${book.chapters[0].id}`); await at.page.waitForURL("**/books?shelf=*", { timeout: 15000 }); await at.page.waitForTimeout(600); assert.equal(at.log.filter(item => item.url().includes(`/book-data/${slug}/`)).length, 0); assert.equal(state.scans.length, before); await at.context.close(); state.open = true; });

await ({ walk, use, strain, closed })[stage]().catch(error => failed.push(`run · ${String(error.message).slice(0, 300)}`));
note("privacy", "read from the database", [...new Set(state.rest.map(line => line.replace(/\?.*/, "")))]);
await browser.close(); await site.close();
console.log(JSON.stringify({ slug, width, stage, failed, seen }, null, 1));
process.exit(failed.length ? 1 : 0);
