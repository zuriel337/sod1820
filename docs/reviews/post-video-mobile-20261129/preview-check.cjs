// Preview check of the Post video fix (29.11.2026). usage: node preview-check.cjs <shareUrlWithToken> <outdir> [live=1]
// Opens the share URL once (sets the protection cookie), then the three example Posts; measures the player, its image, its controls, the
// first-HTML VideoObject, whether a site-updates window opens by itself within 40 s, and a playback attempt. Measurement requests are aborted.
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");
const fs = require("fs");
const [SHARE, OUT, LIVE] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BASE = new URL(SHARE).origin;
const BLOCK = /(\/rest\/v1\/rpc\/(ingest_event|track_visit|record_feedback)|google-analytics|googletagmanager|doubleclick|connect\.facebook|facebook\.com\/tr|meta-capi)/;
const POSTS = [
  { name: "youtube", id: 1137, path: "/16224-2", expectVO: true },
  { name: "poster-added", id: 118, path: "/" + "%d7%9e%d7%a1%d7%99%d7%9e%d7%a0%d7%99-%d7%94%d7%92%d7%90%d7%95%d7%9c%d7%94-%d7%97%d7%99%d7%9c%d7%96%d7%95%d7%9f-%d7%9b%d7%97%d7%95%d7%9c-%d7%a0%d7%a8%d7%90%d7%94-%d7%91%d7%99%d7%a9%d7%a8%d7%90%d7%9c", expectVO: true },
  { name: "controls-were-cut", id: 125, path: "/" + "%d7%9e%d7%a1%d7%a8%d7%99%d7%9d-%d7%9e%d7%a6%d7%93%d7%99%d7%a7%d7%99%d7%9d-%d7%95%d7%9b%d7%9f-%d7%9e%d7%a0%d7%a4%d7%98%d7%a8%d7%99%d7%9d-%d7%9c%d7%90%d7%97%d7%a8%d7%95%d7%a0%d7%94-%d7%a2%d7%9c-%d7%94", expectVO: false },
];
const VIEWS = [["phone-320", { viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ["phone-pixel7", devices["Pixel 7"]], ["desktop-1440", { viewport: { width: 1440, height: 900 } }]];
(async () => {
  const b = await chromium.launch(); const out = [];
  for (const [vname, dev] of VIEWS) for (const post of POSTS) {
    const ctx = await b.newContext({ ...dev });
    await ctx.route("**/*", q => BLOCK.test(q.request().url()) ? q.abort() : q.continue());
    const p = await ctx.newPage(); const row = { view: vname, post: post.name, id: post.id };
    try {
      if (!LIVE) { await p.goto(SHARE, { waitUntil: "domcontentloaded", timeout: 60000 }); }
      const t0 = Date.now();
      const resp = await p.goto(BASE + post.path, { waitUntil: "domcontentloaded", timeout: 60000 });
      const html = await resp.text(); row.status = resp.status();
      const vo = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/g)].map(m => { try { return JSON.parse(m[1].replace(/\\u003c/g, "<")); } catch { return null; } }).filter(x => x && x["@type"] === "VideoObject");
      row.videoObject = vo.length ? { thumbnail: vo[0].thumbnailUrl?.[0]?.slice(-50), embed: vo[0].embedUrl || null, content: vo[0].contentUrl ? vo[0].contentUrl.slice(-40) : null } : null;
      row.firstHtmlPoster = /<video[^>]*\sposter="[^"]+"/.test(html); row.firstHtmlSsrPosters = /data-ssr-video-posters=/.test(html); row.firstHtmlArticle = /id="sod29-ssr-article"/.test(html);
      await p.waitForTimeout(6000);
      Object.assign(row, await p.evaluate(async () => {
        const players = [...document.querySelectorAll(".sod29-reading-source video, .sod29-reading-source iframe")].filter(e => e.getBoundingClientRect().width > 0);
        return { players: await Promise.all(players.map(async el => { const r = el.getBoundingClientRect(); const top = r.top + scrollY;
          let posterLoads = null; const poster = el.getAttribute?.("poster");
          if (poster) posterLoads = await new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false); im.src = poster; setTimeout(() => res(false), 15000); });
          return { tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), right: Math.round(r.right), docTop: Math.round(top),
            ratio: +(r.width / r.height).toFixed(3), attrRatio: el.getAttribute("width") && el.getAttribute("height") ? +(el.getAttribute("width") / el.getAttribute("height")).toFixed(3) : null,
            insideScreen: r.left >= -1 && r.right <= innerWidth + 1, fitsScreenHeight: r.height <= innerHeight, poster: poster ? poster.split("/").pop().slice(0, 40) : null, posterSource: el.getAttribute?.("data-poster-source") || null, posterLoads,
            controls: el.tagName === "VIDEO" ? el.hasAttribute("controls") : null }; })), innerWidth, innerHeight, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
      }));
      // playback attempt on the first stored video: scroll it into view, press its centre, read what the browser did
      const v = p.locator(".sod29-reading-source video").first();
      if (await v.count()) {
        await v.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
        await v.evaluate(el => { el.preload = "auto"; });
        const play = await v.evaluate(async el => { try { await el.play(); } catch (e) { return { started: false, error: e.name + ": " + String(e.message).slice(0, 80) }; } await new Promise(r => setTimeout(r, 2500)); return { started: !el.paused, currentTime: +el.currentTime.toFixed(2), mediaError: el.error ? el.error.code : null, canMp4H264: el.canPlayType('video/mp4; codecs="avc1.42E01E"') }; });
        row.playback = play;
        await v.evaluate(el => el.pause()).catch(() => {});
        await p.screenshot({ path: `${OUT}/${vname}-${post.name}-player.png` });
      } else {
        const f = p.locator(".sod29-reading-source iframe").first();
        if (await f.count()) { await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${vname}-${post.name}-player.png` }); row.playback = { note: "YouTube frame: playback not verifiable here (youtube.com is not reachable from this environment)" }; }
      }
      // the site-updates window must not open by itself on a Post (wait until 40 s after entry)
      const left = 40000 - (Date.now() - t0); if (left > 0) await p.waitForTimeout(left);
      row.updatesWindowAfter40s = await p.evaluate(() => !![...document.querySelectorAll("[role=dialog],[aria-modal=true]")].find(e => /עדכוני האתר/.test(e.textContent) && e.getBoundingClientRect().height > 100));
    } catch (e) { row.error = e.message.split("\n")[0].slice(0, 200); }
    out.push(row);
    console.log(JSON.stringify({ view: row.view, post: row.post, status: row.status, vo: row.videoObject ? (row.videoObject.embed ? "youtube" : "file") : null, ssrArticle: row.firstHtmlArticle, ssrPoster: row.firstHtmlPoster,
      players: (row.players || []).map(x => `${x.tag} ${x.w}x${x.h} r${x.ratio}/${x.attrRatio} in=${x.insideScreen} fitH=${x.fitsScreenHeight} poster=${x.poster ? (x.posterSource || "own") + ":" + x.posterLoads : "none"}`),
      sideways: row.sideways, play: row.playback, updates40s: row.updatesWindowAfter40s, err: row.error }));
    await ctx.close();
  }
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(out, null, 1)); await b.close();
})();
