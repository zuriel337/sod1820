// Looks at the built lab as a reader would: screenshots and the floor checks (sideways scroll, 44px targets, 14px text, CLS, errors).
//   node scripts/royal-number/shots.mjs <builtDir> <shotsDir> [look]
import http from "node:http";
import { createRequire } from "node:module";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const dir = resolve(process.argv[2]), shots = resolve(process.argv[3]); mkdirSync(shots, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => { const p = join(dir, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html")); if (!existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p)); });
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
export const base = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch();
export async function open(width, { light = "dark", hash = "", reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.addInitScript(l => { localStorage.setItem("sod2029:theme-preset", l); window.__cls = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); }, light);
  const page = await context.newPage(), errors = [];
  page.on("console", m => m.type() === "error" && errors.push(m.text())); page.on("pageerror", e => errors.push(e.message));
  await page.goto(base + hash); await page.waitForSelector(".rn-station", { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(1800);
  return { page, context, errors };
}
export const floor = page => page.evaluate(() => {
  const seen = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("[inert],[aria-hidden=true]"); };
  const small = [...document.querySelectorAll("button,a,input")].filter(seen).filter(el => { const r = el.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(el => `${el.className || el.tagName}:${(el.textContent || el.type || "").slice(0, 24)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
  const tiny = []; const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const t = walk.currentNode, el = t.parentElement; if (!t.textContent.trim() || !seen(el)) continue; let px = parseFloat(getComputedStyle(el).fontSize); const svg = el.closest("svg"); if (svg && svg.viewBox.baseVal.width) px *= svg.getBoundingClientRect().width / svg.viewBox.baseVal.width; if (px < 13.9) tiny.push(`${el.className?.baseVal ?? el.className}:${t.textContent.slice(0, 20)} ${px.toFixed(1)}`); }
  return { overflow: document.documentElement.scrollWidth - window.innerWidth, small: small.slice(0, 8), tiny: tiny.slice(0, 8), cls: Number(window.__cls.toFixed(3)) };
});
export const done = async () => { await browser.close(); server.close(); };
