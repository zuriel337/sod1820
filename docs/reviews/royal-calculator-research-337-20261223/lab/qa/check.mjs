// Browser checks for the previews. Usage: BASE=http://localhost:4821 node qa/check.mjs <group>
import { createRequire } from "node:module";
const { chromium } = createRequire("/")("playwright");
const BASE = process.env.BASE || "http://localhost:4821";
const group = process.argv[2] || "all";
const ROOMS = ["whole", "line", "knot", "body", "leaf"];
const results = [];
const ok = (name, pass, detail = "") => { results.push(pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail !== "" ? `  ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`); };
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const open = async (room, { w = 390, h = 844, ...ctx } = {}) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "dark", ...ctx });
  const p = await c.newPage(); p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  p.outside = []; p.on("request", (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) p.outside.push(r.url()); });
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(`${BASE}/#${room}`); await p.waitForSelector("main"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
  return p;
};
const total = (p) => p.locator(".total").innerText().then((t) => t.replace(/[^\d]/g, ""));
const tests = {
  async line() {
    const p = await open("line");
    ok("line: opens with a real value", (await total(p)) === "358", await total(p));
    for (const [text, want] of [["אהבה", "13"], ["מָשִׁיחַ", "358"], ["ביאת המשיח", "776"], ["שלום!", "376"], ["", "0"], ["hello", "0"], ["בראשית ברא אלהים את השמים ואת הארץ", "2701"]]) {
      await p.fill("#expression", text); await p.waitForTimeout(60);
      ok(`line: ${text || "(empty)"}`, (await total(p)) === want, await total(p));
    }
    ok("line: long phrase is read word by word", (await p.locator(".words li").count()) === 7);
    await p.fill("#expression", "חדש לגמרי"); await p.waitForTimeout(60);
    ok("line: unknown expression is marked instant", /חישוב מיידי/.test(await p.locator(".cutrow").innerText()));
    await p.locator(".tapebox .all").click();
    const atbach = p.locator(".tape button", { has: p.locator('span:text-is("אטבח")') });
    ok("line: אטבח is never guessed", /…/.test(await atbach.innerText()), (await atbach.innerText()).replace(/\n/g, " "));
    await atbach.click(); ok("line: waiting method explains itself", /רק במנוע השרת/.test(await p.locator(".plumbs").innerText()));
    await p.locator(".tapebox .all").click();
    await p.fill("#expression", "משיח"); await p.locator(".tape button").first().click(); await p.waitForTimeout(400);
    const box = await p.locator(".plumbs").boundingBox(); const at = async (i) => { const b = await p.locator(".plumb").nth(i).boundingBox(); return b.x + b.width / 2; };
    await p.mouse.move(await at(1), box.y + 60); await p.mouse.down(); await p.mouse.move(await at(2), box.y + 60, { steps: 5 }); await p.mouse.up();
    let row = (await p.locator(".cutrow").innerText()).replace(/\s+/g, " ");
    ok("line: drag cuts שי = 310, 48 remain", /שי/.test(row) && /310/.test(row) && /48 נשארים/.test(row), row);
    await p.evaluate(() => { const f = document.querySelector("#expression"); f.focus(); f.setSelectionRange(0, 2); }); await p.waitForTimeout(120);
    row = (await p.locator(".cutrow").innerText()).replace(/\s+/g, " ");
    ok("line: selecting text cuts מש = 340", /340/.test(row), row);
    await p.locator('.plumb[tabindex="0"]').focus(); await p.keyboard.press("Escape"); await p.locator(".plumb").first().focus(); await p.keyboard.press("ArrowLeft"); await p.keyboard.press("Shift+ArrowLeft"); await p.keyboard.press("Shift+ArrowLeft"); await p.waitForTimeout(80);
    row = (await p.locator(".cutrow").innerText()).replace(/\s+/g, " ");
    ok("line: keyboard cut שיח = 318", /318/.test(row), row);
    await p.keyboard.press("Escape"); ok("line: Escape clears the cut", !/בחיתוך/.test(await p.locator(".cutrow").innerText()));
    await p.locator(".tape [aria-checked=true]").focus(); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(80);
    ok("line: arrow moves to מילוי 878", (await total(p)) === "878", await total(p));
    ok("line: number link", /\/number\/878\?focus=.*&method=/.test(await p.locator(".total a").getAttribute("href")));
    await p.fill("#expression", "שלום"); await p.locator(".tapebox .all").click(); await p.locator(".tape button", { has: p.locator('span:text-is("גדול")') }).click(); ok("line: final letter opens גדול", (await total(p)) === "936", await total(p));
    await p.fill("#expression", "אהבה"); await p.waitForTimeout(80); ok("line: גדול folds back into רגיל", (await total(p)) === "13" && /רגיל/.test(await p.locator(".tape [aria-checked=true]").innerText()));
    ok("line: no page errors", !p.errors.length, p.errors.join("|")); ok("line: no outside request", !p.outside.length, p.outside.join("|"));
  },
  async knot() {
    const p = await open("knot", { w: 1000 });
    await p.fill("#loom-a", "אהבה"); await p.fill("#loom-b", "אחד"); await p.waitForTimeout(80);
    ok("knot: אהבה ואחד", /3 מספרים/.test(await p.locator(".verdict").innerText()) && (await p.locator(".knot").count()) === 3, await p.locator(".verdict").innerText());
    await p.locator(".swap").click(); ok("knot: swap", (await p.inputValue("#loom-a")) === "אחד");
    await p.fill("#loom-a", "משיח"); await p.fill("#loom-b", "חישמ"); await p.waitForTimeout(50); ok("knot: same letters are not a discovery", /אותן אותיות/.test(await p.locator(".verdict").innerText()) && !(await p.locator(".chance").count()));
    await p.fill("#loom-b", "דעת"); await p.waitForTimeout(50); const v = await p.locator(".verdict").innerText(); ok("knot: cross method is marked", (await p.locator(".knot.cross").count()) >= 1, v);
    await p.locator(".mate .expr").first().click(); ok("knot: partner loads", (await p.inputValue("#loom-b")) === "נחש", await p.inputValue("#loom-b"));
    await p.fill("#loom-b", ""); ok("knot: empty state", /שני ביטויים/.test(await p.locator(".verdict").innerText()));
    ok("knot: no page errors", !p.errors.length, p.errors.join("|"));
  },
  async body() {
    const p = await open("body"); await p.waitForSelector(".stage canvas");
    for (let i = 0; i < 5; i += 1) {
      await p.locator(".shapes button").nth(i).click(); await p.locator("#blade").fill("2"); await p.waitForTimeout(80);
      const t = Number((await p.locator(".shapes button").nth(i).locator("b").innerText()).replace(/,/g, ""));
      const h = (await p.locator(".half b").allInnerTexts()).map((x) => Number(x.replace(/,/g, "")));
      ok(`body: halves add up in ${await p.locator(".shapes button").nth(i).locator("span").innerText()}`, h.length === 2 && h[0] + h[1] === t, `${h.join(" + ")} = ${t}`);
    }
    await p.waitForTimeout(1200);
    const frames = await p.evaluate(async () => { let n = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { n += 1; return raf(f); }; await new Promise((r) => setTimeout(r, 700)); window.requestAnimationFrame = raf; return n; });
    ok("body: nothing is drawn while still", frames === 0, `${frames} frames in 700ms`);
    ok("body: no page errors", !p.errors.length, p.errors.join("|"));
    const b2 = await chromium.launch({ args: ["--disable-gpu", "--disable-3d-apis"] }); const q = await b2.newPage(); await q.goto(`${BASE}/#body`); await q.waitForTimeout(900);
    ok("body: flat fallback without WebGL", (await q.locator(".flat span").count()) === 4); await b2.close();
  },
  async leaf() {
    const p = await open("leaf", { w: 1280, h: 900 });
    await p.locator(".kin .expr").first().click(); await p.waitForTimeout(80);
    ok("leaf: page turns and remembers the trail", (await p.locator(".trail .expr").innerText()) === "משיח", await p.inputValue("#leaf-expression"));
    await p.locator(".trail .expr").first().click(); ok("leaf: trail returns", (await p.inputValue("#leaf-expression")) === "משיח" && !(await p.locator(".trail").count()));
    const m = await open("leaf"); await m.locator(".sidetabs button").nth(2).click(); await m.waitForTimeout(700);
    const vis = await m.locator(".archive").boundingBox(); ok("leaf: phone margin opens", Math.abs(vis.x - 16) < 6, vis);
    ok("leaf: no page errors", !p.errors.length && !m.errors.length, [...p.errors, ...m.errors].join("|"));
  },
  async whole() {
    const p = await open("whole");
    const y0 = (await p.locator("#expression").boundingBox()).y;
    for (let i = 0; i < 4; i += 1) { await p.locator(".gates button").nth(i).click(); await p.waitForTimeout(150); ok(`whole: depth ${i + 1} opens`, (await p.locator("#depth > *").count()) === 1); }
    await p.evaluate(() => scrollTo(0, 0)); ok("whole: the word never moves", Math.abs((await p.locator("#expression").boundingBox()).y - y0) < 1);
    await p.locator(".gates button").nth(3).click(); ok("whole: closes", (await p.locator("#depth > *").count()) === 0);
    const word = await p.locator(".discovery .expr").nth(1).innerText(); await p.locator(".discovery .expr").nth(1).click(); await p.waitForTimeout(100); ok("whole: discovery opens the knot with the word that was pressed", word.length > 1 && (await p.inputValue("#loom-b")) === word, await p.locator(".verdict").innerText());
    ok("whole: no page errors", !p.errors.length, p.errors.join("|"));
  },
  async fit() {
    await Promise.all([320, 360, 390, 720, 1440].map(async (w) => { for (const room of ROOMS) for (const text of ["משיח", "בראשית ברא אלהים את השמים"]) {
      const p = await open(room, { w }); const f = p.locator("#expression,#loom-a,#body-expression,#leaf-expression").first(); await f.fill(text); await p.waitForTimeout(150);
      const o = await p.evaluate(() => { const W = document.documentElement.clientWidth; const out = [...document.querySelectorAll("main *:not(.sr)")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1) && !e.closest(".tape,.margins,svg,.sr") && getComputedStyle(e).visibility !== "hidden"; }).map((e) => e.className || e.tagName).slice(0, 4); return { sw: document.documentElement.scrollWidth, W, out }; });
      if (o.sw > o.W || o.out.length) ok(`fit ${w} ${room} ${text}`, false, o); await p.context().close(); } ok(`fit: ${w}px, five rooms, short and long`, true); }));
  },
  async access() {
    const axe = process.env.AXE;
    await Promise.all(["dark", "light", "parchment"].map(async (theme, t) => { for (const room of ROOMS) {
      const p = await open(room); await p.locator(".palettes button").nth(["dark", "light", "parchment"].indexOf(theme)).click();
      if (room === "whole") await p.locator(".gates button").nth(0).click(); await p.waitForTimeout(150);
      const low = await p.evaluate(() => {
        const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const rgb = (s) => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data; };
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const page = lum(rgb(getComputedStyle(document.body).backgroundColor)); const bad = {};
        for (const e of document.querySelectorAll("body *")) { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.closest(".sr,.mirror,script,style")) continue; const s = getComputedStyle(e); const l = lum(rgb(s.color)); const k = (Math.max(l, page) + 0.05) / (Math.min(l, page) + 0.05); if (k < 4.5) bad[`${e.className || e.tagName}`] = k.toFixed(2); }
        return bad;
      });
      ok(`contrast ${theme} ${room}`, !Object.keys(low).length, Object.keys(low).length ? low : "");
      if (axe) { await p.addScriptTag({ path: axe }); const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] })).violations.map((x) => `${x.id}:${x.nodes.length} ${x.nodes[0].target}`)); ok(`axe ${theme} ${room}`, !v.length, v.join(" | ")); }
      if (!t) { const small = await p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll("a,button,input,textarea")) { if (e.closest(".gloss,.sr")) continue; e.scrollIntoView({ block: "center", inline: "center" }); const r = e.getBoundingClientRect(); if (!r.width) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; const hits = [[0, -21], [0, 21], [-11, 0], [11, 0]].every(([dx, dy]) => { const h = document.elementFromPoint(x + dx, y + dy); return h && (h === e || e.contains(h)); }); if (!hits) bad.push(`${e.className || e.tagName} ${Math.round(r.width)}x${Math.round(r.height)} ${e.textContent.slice(0, 14)}`); } return bad; }); ok(`touch ${room}`, !small.length, small.slice(0, 6).join(" | ")); }
      await p.context().close(); } }));
    const r = await open("whole", { reducedMotion: "reduce" }); ok("reduced motion: no transitions", await r.evaluate(() => getComputedStyle(document.querySelector(".bob")).transitionDuration.split(",").every((x) => parseFloat(x) === 0)));
    const f = await open("line", { forcedColors: "active" }); ok("forced colours: plumbs stay visible", await f.evaluate(() => getComputedStyle(document.querySelector(".cord")).backgroundColor !== "rgba(0, 0, 0, 0)")); if (process.env.SHOTS) await f.screenshot({ path: `${process.env.SHOTS}/forced.png` });
  },
  async speed() {
    // real key presses: the page may not move by itself while someone types (contract: 0.1)
    for (const w of [390, 1440]) { const p = await open("whole", { w }); await p.click("#expression"); await p.keyboard.press("Control+A"); await p.keyboard.type("צירוף מקרים", { delay: 120 }); await p.waitForTimeout(700); const c = await p.evaluate(() => window.__cls); ok(`cls while typing, ${w}`, c <= 0.05, c.toFixed(4)); }
    const run = async (w, throttle) => { const p = await open("whole", { w }); const s = await p.context().newCDPSession(p); await s.send("Emulation.setCPUThrottlingRate", { rate: throttle }); await p.focus("#expression");
      const t = await p.evaluate(async () => { const f = document.querySelector("#expression"); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set; const out = []; const words = ["צ", "צי", "ציר", "צירו", "צירוף", "צירוף ", "צירוף מ", "צירוף מק", "צירוף מקר", "צירוף מקרי", "צירוף מקרים", "אור", "אור ה", "אור הג", "אור הגא", "אור הגאו", "אור הגאול", "אור הגאולה"]; for (const v of words) { const a = performance.now(); set.call(f, v); f.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => requestAnimationFrame(() => { const ch = new MessageChannel(); ch.port1.onmessage = r; ch.port2.postMessage(0); })); out.push(performance.now() - a); } out.sort((x, y) => x - y); return { p50: out[out.length >> 1], p95: out[Math.floor(out.length * 0.95)] }; });
      return t; };
    const fast = await run(1440, 1), slow = await run(390, 4);
    ok("speed: key to painted result, 1440", fast.p95 < 100, fast); ok("speed: key to painted result, 390 with 4x slower CPU", slow.p95 < 200, slow);
    for (const room of ROOMS) { const p = await open(room); await p.waitForTimeout(900); const c = await p.evaluate(() => window.__cls); ok(`cls ${room}`, c <= 0.02, c.toFixed(4)); if (room === "whole") { const js = await p.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name.split("/").pop())); ok("speed: three.js is not loaded before it is asked for", !js.some((n) => /scene/.test(n)), js.join(" ")); const y = await p.evaluate(() => { const r = document.querySelector(".total").getBoundingClientRect(); return { answer: Math.round(r.bottom), field: Math.round(document.querySelector("#expression").getBoundingClientRect().top), page: document.documentElement.scrollHeight }; }); ok("fold: answer and field are high on a phone", y.answer < 200, y); } }
  },
};
for (const name of group === "all" ? Object.keys(tests) : group.split(",")) { try { await tests[name](); } catch (e) { ok(`${name} crashed`, false, e.message.slice(0, 400)); } }
await browser.close();
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
