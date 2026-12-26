// PREVIEW BRANCH ONLY, never merged. Runs on a GitHub runner: serves the built preview on this machine, opens every room as a guest with the public content,
// and photographs it in both looks. The preview's own worker refuses every write and every count.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";
const dist = resolve("public-reading-deploy/dist"), out = resolve("essence-look"), page0 = readFileSync("public-reading-deploy/.generated/2029.html", "utf8"); mkdirSync(out, { recursive: true });
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webmanifest": "application/manifest+json" };
const server = createServer((req, res) => { const path = decodeURIComponent(new URL(req.url, "http://x").pathname), file = resolve(dist, "." + path), type = TYPE[extname(path)];
  if (path.startsWith("/api/")) { res.writeHead(404, { "content-type": "application/json" }); return res.end("{}"); }
  if (type && file.startsWith(dist + "/")) try { const body = readFileSync(file); res.writeHead(200, { "content-type": type, "service-worker-allowed": "/" }); return res.end(body); } catch { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPE[".html"], "cache-control": "no-store" }); res.end(page0); });
await new Promise(done => server.listen(4180, "127.0.0.1", done));
const ROOMS = { home: "/", hall: "/heichal", number: "/number/1820", calculator: "/gematria", code: "/code", world: "/world", topic: "/topic/1237", books: "/books", community: "/community", stats: "/stats", posts: "/posts", post: "/post/flydubai-fz1073-363-14000-remzei-geula", geula: "/or-geula", gallery: "/gallery", timeline: "/timeline", contact: "/contact" };
const OVERRULED = readFileSync(new URL("./essence-preview-overruled.js", import.meta.url), "utf8").replace(/^\/\/.*\n/, "");
const VIEWS = [["dark", 390, 844], ["dark", 1440, 900], ["parchment", 390, 844], ["light", 390, 844], ["parchment", 1440, 900], ["light", 1440, 900]];
// The words of every part whose paint changed, measured on the real pixels behind them, in both looks: the darkest and the brightest tenth of the ground against the colour of the words.
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b), ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
async function words(page, reader, look) {
  await page.evaluate(look => { dispatchEvent(new CustomEvent("royal-look", { detail: look })); }, look); await page.waitForTimeout(500);
  const list = await page.evaluate(() => { const seen = new Set(), found = []; let n = 0;
    for (const el of document.querySelectorAll(".sod29-content :is(.r29-btn,.sod29-action,.r29-medal,.r29-chip)")) { const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: at => at.data.trim() ? 1 : 2 }), at = walk.nextNode(); if (!at || !el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue;
      const key = el.tagName.toLowerCase() + "." + String(el.className).trim().split(/\s+/).join(".") + (el.disabled || el.getAttribute("aria-disabled") === "true" ? ":off" : "") + (el.getAttribute("aria-pressed") === "true" ? ":on" : ""); if (seen.has(key)) continue; seen.add(key); el.dataset.look = ++n; const css = getComputedStyle(at.parentElement);
      found.push({ key, n, color: css.color, size: parseFloat(css.fontSize), weight: Number(css.fontWeight) }); if (n > 24) break; } return found; });
  const out = {};
  for (const one of list) { const box = await page.evaluate(n => { const el = document.querySelector(`[data-look="${n}"]`), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: at => at.data.trim() ? 1 : 2 }), range = document.createRange(); range.selectNodeContents(walk.nextNode()); el.scrollIntoView({ block: "center", behavior: "instant" });
      const style = document.createElement("style"); style.id = "look-ink"; style.textContent = `[data-look="${n}"],[data-look="${n}"] *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;transition:none!important}[data-look="${n}"] svg{opacity:0!important}`; document.head.append(style);
      const r = range.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, one.n);
    try { if (box.width < 2 || box.height < 2) continue; const png = await page.screenshot({ clip: box, animations: "disabled" });
      const [ink, ...ground] = await reader.evaluate(async ([data, color]) => { const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 1; x.fillStyle = color; x.fillRect(0, 0, 1, 1); const ink = [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
        const img = new Image(); img.src = "data:image/png;base64," + data; await img.decode(); c.width = img.width; c.height = img.height; x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, all = []; for (let i = 0; i < d.length; i += 4) all.push([d[i], d[i + 1], d[i + 2]]); return [ink, ...all]; }, [png.toString("base64"), one.color]);
      const l = ground.map(lum).sort((a, b) => a - b), i = lum(ink); out[one.key] = [Math.min(ratio(i, l[Math.floor(l.length * .1)]), ratio(i, l[Math.floor(l.length * .9)])).toFixed(2), one.size >= 24 || one.size >= 18.66 && one.weight >= 700 ? 3 : 4.5]; }
    catch {} finally { await page.evaluate(() => document.getElementById("look-ink")?.remove()); } }
  await page.evaluate(() => document.querySelectorAll("[data-look]").forEach(el => el.removeAttribute("data-look"))); return out; }
const only = process.env.LOOK_ROOMS?.split(","), jobs = VIEWS.slice(0, Number(process.env.LOOK_VIEWS) || 9).flatMap(view => Object.entries(ROOMS).filter(([name]) => !only || only.includes(name)).map(([name, path]) => ({ view, name, path }))), lines = [], refused = new Map(), browser = await chromium.launch();
async function one({ view: [light, width, height], name, path }) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "he-IL", reducedMotion: "reduce" }), page = await context.newPage(), errors = [];
  await context.addInitScript(value => { localStorage.setItem("sod2029:theme-preset", value); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, light);
  if (process.env.LOOK_OFFLINE) await context.route(url => url.hostname !== "127.0.0.1", route => route.abort());
  page.on("pageerror", error => errors.push(String(error).slice(0, 120))); context.on("request", request => { const url = new URL(request.url()); if (!["127.0.0.1"].includes(url.hostname) && !["GET", "HEAD", "OPTIONS"].includes(request.method())) refused.set(url.hostname + url.pathname, (refused.get(url.hostname + url.pathname) || 0) + 1); });
  try {
    await page.goto(`http://127.0.0.1:4180${path}`, { waitUntil: "domcontentloaded" }); await page.waitForSelector(".sod29-root", { timeout: 20000 }); await page.waitForTimeout(6500);
    const wear = look => page.evaluate(look => window.dispatchEvent(new CustomEvent("royal-look", { detail: look })), look), id = `${name}-${light}-${width}`;
    const got = await page.evaluate(async () => { const PAINT = ["color", "backgroundImage", "backgroundColor", "borderTopColor", "boxShadow", "filter", "textShadow", "maskImage"], wait = ms => new Promise(done => setTimeout(done, ms));
      const read = () => new Map([...document.querySelectorAll(".sod29-root *")].map(el => { const line = [null, "::before", "::after"].map(part => { const css = getComputedStyle(el, part); return part && css.content === "none" ? "" : PAINT.map(key => css[key]).join("|"); }).join("¦"), box = el.getBoundingClientRect(); return [el, [line, box.width.toFixed(1) + "x" + box.height.toFixed(1) + "@" + (box.top + scrollY).toFixed(0)]]; }));
      // A drawing (::before, ::after) that already stands today: where it stands and how large it is.
      const drawings = () => new Map([...document.querySelectorAll(".sod29-root *")].map(el => [el, ["::before", "::after"].map(part => { const css = getComputedStyle(el, part); return css.content === "none" || css.content === "normal" ? "" : [css.top, css.left, css.width, css.height, css.transform].join(" "); })]));
      const show = async look => { dispatchEvent(new CustomEvent("royal-look", { detail: look })); await wait(900); }, name = el => el.tagName.toLowerCase() + "." + String(el.className.baseVal ?? el.className).trim().split(/\s+/).slice(0, 3).join(".");
      // Twice in today's look first: what moves by itself (a clock, a late picture) is not the art's.
      await show("today"); const zero = read(); await wait(900); const before = read(), stood = drawings(); await show("essence"); const after = read(), stands = drawings(); const count = new Map(), frame = el => !el.closest(".sod29-content,.r29-sheet-backdrop");
      const painted = [...after].filter(([el, [line]]) => before.has(el) && before.get(el)[0] !== line && zero.get(el)?.[0] === before.get(el)[0] && el.getClientRects().length), moved = [...after].filter(([el, [, box]]) => before.has(el) && before.get(el)[1] !== box && zero.get(el)?.[1] === before.get(el)[1]);
      for (const [el] of painted) if (!painted.some(([up]) => up !== el && up.contains(el))) count.set(name(el), (count.get(name(el)) || 0) + 1);
      const displaced = [...stands].flatMap(([el, now]) => { const was = stood.get(el); return was && zero.get(el)?.[1] === before.get(el)[1] ? was.map((at, i) => at && at !== now[i] ? `${name(el)}${i ? "::after" : "::before"} ${at} > ${now[i] || "gone"}` : "").filter(Boolean) : []; });
      return { displaced: [...new Set(displaced)].slice(0, 8), room: document.querySelector(".sod29-root").dataset.room, art: document.querySelector(".sod29-root").dataset.royalArt, painted: Object.fromEntries(count), frame: painted.filter(([el]) => frame(el)).map(([el]) => name(el)).slice(0, 5), moved: moved.filter(([el]) => !moved.some(([up]) => up !== el && el.contains(up))).map(([el]) => `${name(el)} ${before.get(el)[1]}>${after.get(el)[1]}`).slice(0, 6), high: document.documentElement.scrollHeight }; });
    const reader = await context.newPage(), was = await words(page, reader, "today"), is = await words(page, reader, "essence"); await reader.close(); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    got.overruled = await page.evaluate(`(${OVERRULED})()`);
    got.words = Object.keys(is).length; got.weak = Object.entries(is).filter(([, [now, need]]) => now < need).map(([key, [now, need]]) => `${key} ${was[key]?.[0] ?? "?"}>${now} (${need})`);
    const high = Math.min(got.high, width < 800 ? 5200 : 3600);
    await page.setViewportSize({ width, height: high }); await page.waitForTimeout(900);
    for (const look of ["essence", "today"]) { await wear(look); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${id}-${look}.jpg`, type: "jpeg", quality: 82 }); }
    lines.push(JSON.stringify({ id, ...got, errors }));
  } catch (error) { lines.push(JSON.stringify({ id: `${name}-${light}-${width}`, failed: String(error).slice(0, 200), errors })); }
  await context.close();
}
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await one(jobs.shift()); }));
writeFileSync(`${out}/report.jsonl`, lines.sort().join("\n") + "\nPOST " + JSON.stringify(Object.fromEntries(refused)) + "\n"); console.log(lines.join("\n")); console.log("PASS rooms", lines.filter(line => !line.includes('"failed"')).length, "of", lines.length);
await browser.close(); server.close();
