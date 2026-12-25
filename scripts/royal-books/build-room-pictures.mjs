#!/usr/bin/env node
// The pictures of the calculation spaces, one sheet for every light: an alcove for every room, side by side, 400×480 each, in the order of ROOMS (rooms/rooms.js).
//   node scripts/royal-books/build-room-pictures.mjs [<out folder>]        needs Playwright; the sheets are committed, so a build never runs this.
import { createServer } from "node:http"; import { readFile, writeFile, mkdir } from "node:fs/promises"; import { createRequire } from "node:module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), out = path.resolve(process.argv[2] || path.join(root, "src/components/heichal/methods/art")), { chromium } = createRequire(import.meta.url)("playwright"), TYPE = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
const server = createServer(async (q, a) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); try { if (!f.startsWith(root + path.sep)) throw 0; a.setHeader("content-type", TYPE[path.extname(f)] || "application/octet-stream"); a.end(await readFile(f)); } catch { a.statusCode = 404; a.end(); } }).listen(0, "127.0.0.1"); await new Promise(r => server.once("listening", r));
await mkdir(out, { recursive: true }); const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(["dark", "light", "parchment"].map(async light => {
  const page = await browser.newPage(); page.on("pageerror", e => { console.error(light, String(e)); process.exitCode = 1; }); await page.goto(`http://127.0.0.1:${server.address().port}/scripts/royal-books/rooms/rooms.html?light=${light}`); await page.waitForFunction("window.ready", null, { timeout: 60000 });
  const sheet = await page.evaluate(async () => { const { ROOMS } = await import("./rooms.js"), c = document.createElement("canvas"); c.width = 400 * ROOMS.length; c.height = 480; const g = c.getContext("2d"); for (let i = 0; i < ROOMS.length; i++) { const im = new Image(); im.src = window.draw(ROOMS[i]); await im.decode(); g.drawImage(im, i * 400, 0); } return c.toDataURL("image/webp", .66); });
  const bytes = Buffer.from(sheet.split(",")[1], "base64"); await writeFile(path.join(out, `rooms-${light}.webp`), bytes); console.log(light, bytes.length);
}));
await browser.close(); server.close();
