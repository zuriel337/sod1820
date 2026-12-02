// Live check of a video watch page as a guest on a phone (28.11.2026): final URL, first HTML (before JS), rendered player, poster / thumbnail, JSON-LD, og:image, thumbnail fetch.
// usage: node check-video-page.mjs <url> ...
const pw = await import("/opt/node22/lib/node_modules/playwright/index.mjs"); const { chromium, devices } = pw.default || pw;
const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] });
for (const url of process.argv.slice(2)) {
  const ctx = await b.newContext({ ...devices["Pixel 7"] }); const p = await ctx.newPage();
  const resp = await p.goto(url, { waitUntil: "commit", timeout: 60000 }); const first = await resp.text(); const status = resp.status();
  const meta = (h, re) => { const m = h.match(re); return m ? m[1] : null; };
  const ldFirst = [...first.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]); } catch { return "unparsable"; } });
  const out = { url, status, finalUrl: null, first: { len: first.length, title: meta(first, /<title>([^<]*)/), canonical: meta(first, /rel="canonical" href="([^"]*)"/), robots: meta(first, /name="robots" content="([^"]*)"/), ogImage: meta(first, /property="og:image" content="([^"]*)"/), ogVideo: meta(first, /property="og:video[^"]*" content="([^"]*)"/), jsonLdTypes: ldFirst.flatMap(x => x === "unparsable" ? ["unparsable"] : (x["@graph"] || [x]).map(y => y["@type"])), hasVideoObject: JSON.stringify(ldFirst).includes("VideoObject"), thumbnailInFirstLd: JSON.stringify(ldFirst).match(/"thumbnailUrl":(\[[^\]]*\]|"[^"]*")/)?.[1] || null, iframeInFirst: /<iframe/i.test(first), videoTagInFirst: /<video/i.test(first), ytInFirst: (first.match(/youtu[^"'<\s]{0,40}/) || [null])[0] } };
  await p.waitForLoadState("networkidle", { timeout: 40000 }).catch(() => {}); await p.waitForTimeout(3000);
  out.finalUrl = p.url();
  out.rendered = await p.evaluate(() => { const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch { return null; } }).filter(Boolean);
    const vo = JSON.stringify(ld).includes("VideoObject");
    return { title: document.title, canonical: document.querySelector('link[rel=canonical]')?.href || null, robots: document.querySelector('meta[name=robots]')?.content || null, h1: (document.querySelector("h1")?.innerText || "").slice(0, 80), iframes: [...document.querySelectorAll("iframe")].map(f => f.src || f.getAttribute("data-src")).slice(0, 3), videos: [...document.querySelectorAll("video")].map(v => ({ src: v.currentSrc || v.src, poster: v.poster })), images: [...document.querySelectorAll("main img")].map(i => i.currentSrc || i.src).slice(0, 4), hasVideoObject: vo, jsonLd: ld.map(x => JSON.stringify(x).slice(0, 700)), ogImage: document.querySelector('meta[property="og:image"]')?.content || null, text: (document.querySelector("main")?.innerText || "").slice(0, 160).replace(/\n/g, " ") }; });
  const imgs = new Set([out.first.ogImage, out.first.thumbnailInFirstLd && out.first.thumbnailInFirstLd.replace(/[\[\]"]/g, ""), out.rendered.ogImage, ...out.rendered.videos.map(v => v.poster), ...out.rendered.images].filter(x => x && /^https?:/.test(x)));
  out.imageChecks = [];
  for (const u of [...imgs].slice(0, 5)) { const pg = await ctx.newPage(); const r = await pg.goto(u, { waitUntil: "commit", timeout: 30000 }).catch(e => ({ err: e.message.slice(0, 60) })); out.imageChecks.push(r.err ? { u, err: r.err } : { u, status: r.status(), type: r.headers()["content-type"], bytes: (await r.body().catch(() => Buffer.alloc(0))).length }); await pg.close(); }
  console.log(JSON.stringify(out, null, 1)); await ctx.close();
}
await b.close();
