// צילום אוצר התיעודים עם קריאה ציבורית בלבד. אין בקובץ מפתחות: GET לטבלאות ולאחסון ציבורי מועבר
// עם הכותרות שהאפליקציה עצמה שולחת; כל RPC וכל כתיבה נענים ריק.
//
//   VITE_PUBLIC_READING_RELEASE=public-reading-20261101 VITE_MAP_READING_RELEASE=true npx vite build --outDir <out>
//   npx vite preview --outDir <out> --port 4179 --strictPort
//   node docs/reviews/reality-treasury-337-20261223/shoot-preview.cjs <תיקיית צילומים> [family=14 topic=lotto ...]
const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");
const { chromium } = require("playwright");

const BASE = "http://localhost:4179";
const guestGet = (request) => new Promise((resolve) => {
  const headers = request.headers(), args = ["-s", "--max-time", "20", "-D", "-", "-o", "-"];
  for (const k of ["apikey", "authorization", "accept", "range", "prefer", "accept-profile"]) if (headers[k]) args.push("-H", `${k}: ${headers[k]}`);
  execFile("curl", [...args, request.url()], { encoding: "buffer", maxBuffer: 64e6 }, (error, out) => {
    if (error) return resolve(null);
    let i = 0, head = "";
    for (;;) {
      const end = out.indexOf("\r\n\r\n", i);
      if (end < 0) return resolve(null);
      head = out.subarray(i, end).toString();
      i = end + 4;
      if (!/Connection Established|^HTTP\/\S+ 100/.test(head.split("\r\n")[0])) break;
    }
    const reply = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "content-range" };
    for (const line of head.split("\r\n").slice(1)) { const [k, ...v] = line.split(": "); if (/^content-(type|range)$/i.test(k)) reply[k.toLowerCase()] = v.join(": "); }
    resolve({ status: Number(head.split(" ")[1]), headers: reply, body: out.subarray(i) });
  });
});

(async () => {
  const [outDir = ".", ...cases] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  for (const query of cases.length ? cases : ["family=14", "family=16", "topic=lotto"]) {
    for (const [device, width, height] of [["phone", 390, 844], ["computer", 1440, 900]]) {
      const phone = width < 500;
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone });
      await page.route((u) => !u.href.startsWith(BASE), (route) => {
        const url = new URL(route.request().url());
        if (!url.hostname.endsWith("supabase.co")) return route.abort();
        if (route.request().method() === "GET" && (/^\/rest\/v1\/(?!rpc\/)/.test(url.pathname) || url.pathname.startsWith("/storage/v1/object/public/")))
          return guestGet(route.request()).then((r) => (r ? route.fulfill(r) : route.abort())).catch(() => {});
        return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "[]" });
      });
      await page.route((u) => u.href.startsWith(BASE) && !/\.[a-z0-9]+(\?|$)/i.test(u.pathname),
        async (route) => route.fulfill({ response: await route.fetch({ url: `${BASE}/2029.html` }) }));
      await page.goto(`${BASE}/reality#${query}`, { waitUntil: "load" });
      await page.locator(".tr29-crest").waitFor({ timeout: 45000 });
      await page.evaluate(() => document.querySelector("#treasury").scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(3000);
      const facts = await page.evaluate(() => ({
        title: document.querySelector(".tr29-crest h3")?.textContent,
        facts: [...document.querySelectorAll(".tr29-facts li")].map((li) => li.textContent),
        firstPictureTop: Math.round(document.querySelector(".tr29-doc img")?.getBoundingClientRect().top ?? -1),
        cut: [...document.querySelectorAll(".tr29-doc img")].filter((i) => getComputedStyle(i).objectFit !== "contain").length,
      }));
      const name = `${query.replace(/[^a-z0-9]+/gi, "-")}-${device}.png`;
      await page.screenshot({ path: path.join(outDir, name) });
      console.log(name, JSON.stringify(facts));
      await page.close();
    }
  }
  await browser.close();
})();
