import assert from "node:assert/strict";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const mediaUrl = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/337-fixture.wav";
const wav = Buffer.alloc(44 + 32000);
wav.write("RIFF", 0); wav.writeUInt32LE(wav.length-8,4);
wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20);
wav.writeUInt16LE(1,22); wav.writeUInt32LE(8000,24); wav.writeUInt32LE(8000,28);
wav.writeUInt16LE(1,32); wav.writeUInt16LE(8,34); wav.write("data",36);
wav.writeUInt32LE(32000,40); wav.fill(128,44);
for (const review of [true, false]) {
const result = await build({
  stdin: { loader: "jsx", resolveDir: process.cwd(), contents: `
    import React from "react";
    import { createRoot } from "react-dom/client";
    import { MemoryRouter } from "react-router-dom";
    import Shortcut, { ChatStoryRail2029 } from "./src/components/experience2029/OrGeulaSourceShortcut2029.jsx";
    import { postDestinationToken } from "./src/lib/measurementNav2029.js";
    globalThis.hashPost = href => postDestinationToken(href, location.href);
    const ref = "channel_updates:12345678-1234-4321-9876-123456789abc";
    const item = {id:"channel:fixture", kind:"source", sourceKind:"channel_update", publicState:"published_channel_update", mediaHref:${JSON.stringify(mediaUrl)},
      channel:"or-geula", label:"פריט בדיקה", fullText:"פריט בדיקה ציבורי", sourceRef:ref, at:new Date().toISOString()};
    const entry = new URLSearchParams(location.search).get("entry");
    const movie = item.mediaHref.replace(".wav", ".mp4");
    const first = { ...item, sourceRef:ref.replace(/c$/, "f"), mediaKind:"video", mediaHref:movie, posterHref:movie, title:"סרטון א" };
    const second = { ...item, sourceRef:ref.replace(/c$/, "d"), title:"כותרת מהקורא", text:"https://youtu.be/dQw4w9WgXcQ", mediaHref:null };
    for (const story of [first,second]) {
      story.id = story.sourceRef.split(":")[1];
      story.href = "/or-geula/video/" + story.id;
    }
    const stories = [first, first, { ...second, seoHeld:true, sourceRef:ref.replace(/c$/, "e") }, second];
    createRoot(document.querySelector("main")).render(<MemoryRouter>{entry === "rail"
      ? <ChatStoryRail2029 items={stories} />
      : <Shortcut entry={entry} feed={{expandedRows:[{id:item.id,title:item.label,item}]}} />}</MemoryRouter>);
  ` },
  bundle: true, write: false, format: "iife", outfile: "bundle.js", loader: { ".css": "empty", ".webp": "empty" },
  define: { __OR_GEULA_CHAT_STORY_REVIEW__: String(review), "import.meta.env": "{}", "process.env.NODE_ENV": "\"production\"" },
  plugins: [{ name: "isolated-event-boundary", setup(api) {
    api.onResolve({ filter: /(?:^|\/)events\.js$/ }, () => ({path:"events",namespace:"fixture"}));
    api.onLoad({ filter: /.*/, namespace:"fixture" }, () => ({contents:`
      export function emit(surface,event,options) { (globalThis.events ||= []).push({surface,event,props:options.props}); }
      export const isBot=()=>false; export const emitPublicArrivalOnce=()=>false;
    `}));
  } }],
});
const server = createServer((req,res) => {
  if (req.url === "/bundle.js") { res.setHeader("content-type","text/javascript; charset=utf-8"); res.end(result.outputFiles[0].text); }
  else { res.setHeader("content-type","text/html; charset=utf-8"); res.end('<meta name="viewport" content="width=device-width, initial-scale=1"><main></main><script src="/bundle.js"></script>'); }
});
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args:["--no-sandbox"] });
  const page = await browser.newPage({viewport:{width:review ? 390 : 1440,height:844}, isMobile:review, hasTouch:true});
  page.on("pageerror", error => console.error(error.message));
  page.setDefaultTimeout(7000);
  let mediaRequests = 0;
  await page.route(mediaUrl, route => {
    mediaRequests += 1;
    return route.fulfill({ contentType: "audio/wav", body: wav });
  });
  for (const entry of ["now","home","chat"]) {
    await page.goto(`http://127.0.0.1:${server.address().port}/post/source?entry=${entry}`);
    const shortcut = page.getByRole("button",{name:"סטורי אור הגאולה"});
    const before = mediaRequests;
    await page.waitForFunction(() => globalThis.events?.some(e => e.event === "impression"));
    await shortcut.tap();
    const dialog = page.getByRole("dialog");
    // The fixture runs without the production fonts. Check the native dialog
    // and its exact title independently of glyph metrics, then use real touch and audio.
    await dialog.waitFor();
    assert.equal(await dialog.evaluate(node => node.open), true);
    assert.equal(await dialog.locator("header strong").textContent(), "פריט בדיקה");
    assert.equal(mediaRequests,before,"the shared player must not preload the media");
    const audio = dialog.locator("audio");
    await audio.evaluate(node => node.play());
    await page.waitForFunction(() => document.querySelector("audio")?.currentTime > 1.25);
    assert.ok(mediaRequests > before);
    await dialog.getByRole("button",{name:"סגירה"}).tap();
    await dialog.waitFor({state:"hidden"});
    const events = await page.evaluate(() => globalThis.events);
    assert.deepEqual(events.filter(event => event.surface === "story_2029").map(event => [event.surface,event.event,event.props.entry_surface]), [
      ["story_2029","impression",entry],["story_2029","viewer_open",entry],["story_2029","item_view",entry],["story_2029","close",entry],
    ]);
    const playback = events.filter(event => event.event === "playback_summary");
    assert.equal(playback.length, 1);
    assert.equal(playback[0].props.entry_surface, entry);
    assert.ok(playback[0].props.played_ms > 0);
    assert.match(await page.evaluate(() => hashPost("/post/next?q=private#section")), /^[a-f0-9]{40}$/);
    assert.equal(await page.evaluate(() => hashPost("https://external.example/post/next")), null);
    assert.equal(await page.evaluate(() => hashPost("/post/source#footnote")), null);
    console.log(`PASS ${review ? "mobile review" : "desktop public"} ${entry}: public Now item, shared detail, touch open/close and canonical link token`);
  }
  const dialog = page.getByRole("dialog");
  const requests = [];
  await page.route("https://**", route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    window.shared = [];
    Object.defineProperty(navigator, "share", { value: async payload => {
      window.shared.push(payload);
      throw new DOMException("Cancelled in fixture", "AbortError");
    } });
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/community/chat?entry=rail`);
  const cards = page.locator("[data-story-index]");
  await page.waitForFunction(() => globalThis.events?.filter(e => e.event === "impression").length === 2);
  assert.equal(await cards.count(), 2);
  assert.equal(await page.locator(".og29-rail a").count(), 0);
  await cards.first().tap();
  await dialog.locator(".sod29-nowpub-play").waitFor();
  assert.equal(await dialog.locator("video").count(), 0);
  const next = dialog.locator("footer button").last();
  const [share, follow] = await dialog.locator(".og29-tools button").all();
  assert.equal(await dialog.locator(".og29-tools button").count(), review ? 2 : 1);
  const panel = dialog.locator(".og29-panel");
  const checkShare = async (suffix, title) => {
    await share.tap();
    const wa = new URL(await panel.locator('a[href^="https://wa.me/"]').getAttribute("href"));
    const message = wa.searchParams.get("text");
    assert.ok(message.startsWith(title + " "));
    const target = new URL(message.slice(title.length+1));
    assert.equal(target.origin, "https://sod1820.co.il");
    assert.equal(target.pathname, "/or-geula/video/12345678-1234-4321-9876-123456789ab" + suffix);
    assert.equal(target.searchParams.has("rid"), false);
    assert.equal(await panel.locator("a").count(), 5);
    await panel.locator("button[data-action=share]").tap();
    const payload = await page.evaluate(() => window.shared.at(-1));
    assert.equal(payload.title, title);
    assert.equal(new URL(payload.url).pathname, target.pathname);
    assert.equal(await panel.locator("[data-action=copy]").getAttribute("data-state"), "idle");
    assert.equal(await panel.locator("[data-action=copy]").count(), 1);
    assert.equal(await panel.locator("img").count(), suffix === "d" ? 1 : 0, "reject a video URL in the poster field");
  };
  const checkFollow = async wasFollowing => {
    await follow.tap();
    const button = panel.getByRole("checkbox");
    await panel.locator('[role=checkbox]:not([disabled])').waitFor();
    assert.equal(await button.getAttribute("aria-checked"), String(wasFollowing));
    await button.tap();
    await panel.locator('[role=checkbox]:not([disabled])').waitFor();
    assert.equal(await button.getAttribute("aria-checked"), String(!wasFollowing));
    await next.tap(); // Back to the same story.
  };
  await checkShare("f","סרטון א");
  if (review) await checkFollow(false);
  else await next.tap(); // Close the share panel, no follow controls in public.
  await next.tap();
  await dialog.locator("[data-external-video]").waitFor();
  assert.equal(await dialog.locator("header strong").textContent(), "כותרת מהקורא");
  assert.equal(await dialog.locator("iframe").count(), 0);
  await checkShare("d","כותרת מהקורא");
  if (review) await checkFollow(true);
  else await next.tap();
  assert.equal(requests.some(url => /watch_toggle|notification_prefs/.test(url)), false);
  await dialog.locator("footer button").first().tap();
  await dialog.locator(".sod29-nowpub-play").waitFor();
  await next.tap();
  await dialog.locator("[data-external-video]").waitFor();
  await next.tap();
  await dialog.waitFor({ state:"hidden" });
  await page.waitForFunction(() => !history.state?.orGeulaStory);
  assert.equal(requests.some(url => /\.mp4|\/embed\//.test(url)), false);
  const sequence = await page.evaluate(() => globalThis.events.filter(e => e.surface === "story_2029"));
  assert.deepEqual(sequence.map(e => e.event), ["impression","impression","viewer_open","item_view","next","item_view","prev","next","complete","close"]);
  assert.deepEqual(sequence.filter(e => e.event === "item_view").map(e => e.props.index), [1,2]);
  for (const { props } of sequence) {
    assert.equal(props.entry_surface, "chat");
    assert.equal(props.content_world, "or_geula");
    assert.equal("title" in props || "text" in props, false);
  }
  await cards.first().tap();
  await dialog.waitFor();
  await page.goBack();
  await dialog.waitFor({state:"hidden"});
  assert.equal(new URL(page.url()).pathname,"/community/chat");
  console.log(review ? "mobile review" : "desktop public", "PASS chat story sequence, title, media deferral, unique views, completion and browser back");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

}
