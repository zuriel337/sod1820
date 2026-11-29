// Video sample (29.11.2026): 12 of the 61 "video is the main content" posts on the LIVE site, phone (Playwright "Pixel 7"), guest, read-only.
// Per post: the first HTML (status, canonical, robots, VideoObject, poster/thumbnail in the HTML), the player (kind, position in the first screen, size),
// the opening image (does it actually load), text before the player, a first-screen screenshot. This browser's measurement requests are aborted.
// usage: node video-sample.cjs <sample.json> <outdir>
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");
const fs = require("fs");
const [SAMPLE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BLOCK = /(\/rest\/v1\/rpc\/(ingest_event|track_visit|record_feedback)|google-analytics\.com|googletagmanager\.com|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr|\/functions\/v1\/meta-capi)/;
(async () => {
  const rows = JSON.parse(fs.readFileSync(SAMPLE, "utf8")); const b = await chromium.launch(); const out = [];
  for (const [i, r] of rows.entries()) {
    const ctx = await b.newContext({ ...devices["Pixel 7"] });
    await ctx.route("**/*", q => BLOCK.test(q.request().url()) ? q.abort() : q.continue());
    const p = await ctx.newPage(); const row = { n: i + 1, kind: r.video_kind, url: decodeURIComponent(r.url) };
    try {
      const resp = await p.goto(r.url, { waitUntil: "domcontentloaded", timeout: 60000 });
      const html = await resp.text();
      row.status = resp.status();
      row.firstHtml = {
        canonical: (html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/) || [])[1] ? decodeURIComponent((html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/) || [])[1]) : null,
        robots: (html.match(/<meta[^>]+name="robots"[^>]+content="([^"]+)"/) || [])[1] || null,
        ldTypes: [...html.matchAll(/"@type"\s*:\s*"([A-Za-z]+)"/g)].map(m => m[1]).filter((v, k, a) => a.indexOf(v) === k),
        videoObject: /"@type"\s*:\s*"VideoObject"/.test(html),
        hasVideoTag: /<video\b/i.test(html), hasIframe: /<iframe\b/i.test(html), ytThumbInHtml: /i\.ytimg\.com/.test(html),
      };
      await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(2500);
      // a first-visit overlay ("עדכוני האתר"): record it, keep a screenshot, then close it the way a visitor would (its × button)
      row.overlay = await p.evaluate(() => { const d = [...document.querySelectorAll("[role=dialog], dialog, [aria-modal=true]")].find(e => e.getBoundingClientRect().height > 200);
        if (!d) return null; const r = d.getBoundingClientRect(); return { title: d.textContent.trim().replace(/\s+/g, " ").slice(0, 60), coversShare: Math.round(100 * r.height * r.width / (innerWidth * innerHeight)) }; });
      if (row.overlay) { row.shotOverlay = `${String(i + 1).padStart(2, "0")}-${r.video_kind}-overlay.png`; await p.screenshot({ path: `${OUT}/${row.shotOverlay}` });
        const closed = await p.evaluate(() => { const d = [...document.querySelectorAll("[role=dialog], dialog, [aria-modal=true]")].find(e => e.getBoundingClientRect().height > 200);
          const btn = d && [...d.querySelectorAll("button")].find(b => /^[×✕x]$/.test(b.textContent.trim()) || /סגור|סגירה|close/i.test(b.getAttribute("aria-label") || "")); if (btn) { btn.click(); return true; } return false; });
        row.overlay.closedByButton = closed; await p.waitForTimeout(800); }
      Object.assign(row, await p.evaluate(async () => {
        const vh = innerHeight; const bar = [...document.querySelectorAll("button, a")].find(x => /^\s*עוד\s*$/.test(x.textContent));
        let barEl = bar; while (barEl && barEl !== document.body && !["fixed", "sticky"].includes(getComputedStyle(barEl).position)) barEl = barEl.parentElement;
        const barTop = barEl && barEl !== document.body ? barEl.getBoundingClientRect().top : vh;
        const cands = [...document.querySelectorAll("video, iframe, .sod29-external-video-cover, .sod29-external-video-frame, [class*=video-facade], [class*=video-cover], [class*=video-poster]")]
          .filter(e => { const q = e.getBoundingClientRect(); return q.width > 120 && q.height > 80; });
        const pl = cands.sort((a, c) => a.getBoundingClientRect().top - c.getBoundingClientRect().top)[0] || null;
        const h1 = document.querySelector("h1")?.textContent.trim().slice(0, 60) || null;
        if (!pl) return { h1, player: null };
        const q = pl.getBoundingClientRect();
        const kind = pl.tagName === "VIDEO" ? "video" : pl.tagName === "IFRAME" ? "iframe" : "facade:" + pl.className.toString().slice(0, 40);
        // opening image: the <video poster> or the facade's <img>/background
        let imgUrl = null, loaded = null, natural = null;
        if (pl.tagName === "VIDEO") imgUrl = pl.getAttribute("poster");
        else { const im = pl.querySelector("img") || pl.closest("[class*=external-video]")?.querySelector("img"); if (im) { imgUrl = im.currentSrc || im.src; loaded = im.complete && im.naturalWidth > 0; natural = im.naturalWidth + "x" + im.naturalHeight; }
          else { const bg = getComputedStyle(pl).backgroundImage.match(/url\("?([^")]+)"?\)/); if (bg) imgUrl = bg[1]; } }
        if (imgUrl && loaded == null) loaded = await new Promise(res => { const im = new Image(); im.onload = () => { natural = im.naturalWidth + "x" + im.naturalHeight; res(im.naturalWidth > 0); }; im.onerror = () => res(false); im.src = imgUrl; setTimeout(() => res(false), 15000); });
        // text before the player, inside the main content
        const main = pl.closest("main, article") || document.body; let words = 0;
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n;
        while ((n = walker.nextNode())) { if (pl.contains(n)) break; if (n.parentElement && pl.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) break; const vis = n.parentElement && n.parentElement.offsetParent !== null; if (vis) words += n.textContent.trim().split(/\s+/).filter(Boolean).length; }
        const top = q.top + scrollY;
        return { h1, player: { kind, docTop: Math.round(top), width: Math.round(q.width), height: Math.round(q.height), widthShare: Math.round(100 * q.width / innerWidth),
          inFirstScreen: top < barTop, fullyInFirstScreen: top + q.height <= barTop, firstScreenBottom: Math.round(barTop),
          videoAttrs: pl.tagName === "VIDEO" ? { preload: pl.getAttribute("preload"), controls: pl.hasAttribute("controls"), playsinline: pl.hasAttribute("playsinline"), poster: !!pl.getAttribute("poster"), src: (pl.currentSrc || pl.getAttribute("src") || "").split("/").slice(-1)[0].slice(0, 50) } : null },
          openingImage: { url: imgUrl ? imgUrl.slice(0, 110) : null, loads: loaded, natural }, wordsInMainBeforePlayer: words, playersOnPage: document.querySelectorAll("video, iframe, .sod29-external-video-cover").length };
      }));
      row.shot = `${String(i + 1).padStart(2, "0")}-${r.video_kind}.png`;
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${row.shot}` });
    } catch (e) { row.error = e.message.split("\n")[0].slice(0, 160); }
    out.push(row);
    const pl = row.player;
    console.log(`${row.n} ${row.kind.padEnd(12)} ${row.status} VO=${row.firstHtml?.videoObject} ld=${(row.firstHtml?.ldTypes || []).join("/")} | player ${pl ? `${pl.kind} top ${pl.docTop} ${pl.width}x${pl.height} first-screen ${pl.inFirstScreen}/${pl.fullyInFirstScreen}` : "NONE"} | img ${row.openingImage?.loads} ${row.openingImage?.natural || ""} | words-before ${row.wordsInMainBeforePlayer} | overlay ${row.overlay ? row.overlay.coversShare + "% closed=" + row.overlay.closedByButton : "none"} | ${row.error || ""} ${row.url.slice(20, 60)}`);
    await ctx.close();
  }
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(out, null, 1)); await b.close();
})();
