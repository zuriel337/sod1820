// The royal gate (שער המלכות, ZURIEL 23.12.2026: "שער המלכות לפוסטים"): one opening for every Post. The Post's own cover stands whole in the gate; a Post that opens with its
// video has that very player in the gate, with the cover as its poster and nothing loaded before play; a Post without a cover has a gate of light over its title.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { POST_GATE_KINDS_2029, postGate2029, postGateSizes2029, postGateStyle2029, postTitleScale2029 } from "../src/lib/research/realityMapHero2029.js";
import { LEAD_VIDEO_TEXT_2029, postReadingHtml2029, takeLeadVideo2029 } from "../src/lib/research/postArticleCore2029.js";
import { adoptGatePlayer2029, playGateVideo2029, postGatePlayerScript2029, showGatePicture2029 } from "../src/lib/research/postGatePlayer2029.js";
import { POST_ARTICLE_ROYAL_LIGHT_2029 } from "../src/lib/research/postArticleFrame2029.js";
import { resolve2029Palette } from "../src/lib/paletteTokens2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/pages/post2029-royal-gate.css"), rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
const withDom = run => { const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://sod1820.co.il/", runScripts: "outside-only" }); const previous = globalThis.document, place = globalThis.location;
  globalThis.document = dom.window.document; globalThis.location = dom.window.location;
  try { return run(dom.window); } finally { if (previous) globalThis.document = previous; else delete globalThis.document; if (place) globalThis.location = place; else delete globalThis.location; dom.window.close(); } };
const FRAME = '<iframe src="https://www.youtube-nocookie.com/embed/abcdefghijk" style="aspect-ratio: 9 / 16"></iframe>';
const lead = html => takeLeadVideo2029(postReadingHtml2029(html));

test("three kinds of gate and no fourth: the cover, the opening video with the cover as its poster, or the title itself", () => {
  assert.deepEqual([...POST_GATE_KINDS_2029], ["image", "video", "title"]);
  assert.equal(postGate2029({ hasCover: true }).kind, "image");
  assert.equal(postGate2029({ hasCover: true, hasLeadVideo: true }).kind, "video");
  assert.deepEqual(postGate2029({}), { kind: "title", ratio: null, fit: null, natural: null });
});

test("the window has its shape before the image arrives: the cover's own shape when it is known, the common one otherwise, never a crop", () => {
  assert.deepEqual(postGate2029({ hasCover: true, size: [1070, 1506] }), { kind: "image", ratio: 0.71, fit: "exact", natural: 1070 });
  assert.deepEqual(postGate2029({ hasCover: true }), { kind: "image", ratio: 1.5, fit: "within", natural: null });
  assert.equal(postGate2029({ hasCover: true, size: [4000, 500] }).ratio, 2); assert.equal(postGate2029({ hasCover: true, size: [300, 3000] }).ratio, 0.56);
  const style = postGateStyle2029(postGate2029({ hasCover: true, size: [600, 400] }), "x");
  assert.deepEqual([style["--gate-ratio"], style["--gate-natural"]], ["1.5", "600px"]);
  assert.equal(postGateSizes2029(postGate2029({ hasCover: true })), "(max-width: 760px) min(calc(74vw - 32px), 333px), 540px");
  assert.doesNotMatch(rules.replace(/\.sod29-gate-glow\{[^}]*\}/g, ""), /object-fit:\s*cover/, "only the light behind the gate is cropped");
});

test("no edge of a picture is ever cut (ZURIEL 23.12.2026): straight corners, the whole file inside, the arch around it and never over it", () => {
  const rule = selector => { const at = rules.indexOf(selector); assert.ok(at >= 0, selector); return rules.slice(rules.indexOf("{", at) + 1, rules.indexOf("}", at)); };
  const stand = rule(".sod29-reading-cover>:is(.sod29-canonical-media-figure,.sod29-gate-play,.sod29-gate-player){");
  assert.match(stand, /inset:var\(--gate-cap\) 0 0;/, "the picture stands below the arch"); assert.match(stand, /border-radius:0;/); assert.match(stand, /box-shadow:0 0 0 1px var\(--rg-metal\)/, "one thin line, outside the picture");
  const picture = rule(".sod29-canonical-media-image.is-primary{"); assert.match(picture, /object-fit:contain/); assert.match(picture, /border-radius:0/);
  const arch = rule(".sod29-reading-cover::after{"); assert.match(arch, /z-index:-1/, "behind the picture"); assert.match(arch, /inset:0 calc\(var\(--gate-side\)\*-1\)/, "wider than the picture");
  assert.deepEqual([...rules.matchAll(/([^{}]*)\{[^{}]*object-fit:cover/g)].map(match => /gate-glow/.test(match[1])), [true], "only the light behind the gate, a decoration, may be cropped");
  // the arch encloses the corners of the widest picture: half its width w, the side s, the height of its curve a and the room above the picture c
  for (const [w, s, a, c] of [[270, 34, 100, 56], [173, 17, 64, 38]]) {
    assert.ok(rules.includes(`--gate-cap:${c}px;--gate-side:${s}px;--gate-arch:${a}px`), `${c}/${s}/${a}`);
    assert.ok(a * (1 - Math.sqrt(1 - (w / (w + s)) ** 2)) <= c, "the line passes above the corner");
  }
});

test("a picture reached inside the site keeps its place, then stands in its own shape; one that cannot be read shows its words", () => withDom(() => {
  const gate = fit => { document.body.innerHTML = `<figure data-gate-fit="${fit}"></figure>`; return document.querySelector("figure"); };
  const arrives = gate("arriving"); showGatePicture2029(arrives, { naturalWidth: 700, naturalHeight: 1000 });
  assert.deepEqual([arrives.dataset.gateFit, arrives.style.getPropertyValue("--gate-shown")], ["shown", "0.7"]);
  const broken = gate("arriving"); showGatePicture2029(broken, null); assert.equal(broken.dataset.gateFit, "within"); assert.equal(broken.style.getPropertyValue("--gate-shown"), "");
  const known = gate("exact"); showGatePicture2029(known, { naturalWidth: 700, naturalHeight: 1000 }); assert.equal(known.dataset.gateFit, "exact", "a window the document knew is left alone");
  assert.match(rules, /data-gate-fit="arriving"\] \.sod29-canonical-media-image\.is-primary\{visibility:hidden\}/, "its place is empty, not a dark box, and showing it moves nothing");
}));

test("the gate leaves the title its room, so the row of controls stands above the fixed bar or below the first screen, never under it", () => {
  const room = (title, items) => { const { "--gate-ratio": ratio, "--gate-natural": natural, ...rest } = postGateStyle2029(postGate2029({ hasCover: true }), title, items); return rest; };
  assert.deepEqual(room("ישראל וישמעאל — סוד השפה והשכינה"), { "--gate-lines": "1", "--gate-under": "1.76", "--gate-lines-s": "1", "--gate-under-s": "1.76" });
  assert.deepEqual(room("בולענים במצרים בפרשת המכות 424"), { "--gate-lines": "2", "--gate-under": "0", "--gate-lines-s": "2", "--gate-under-s": "0" });
  assert.equal(postGateStyle2029(postGate2029({}), "כותרת")["--gate-ratio"], undefined, "a Post without a cover keeps the title's room and has no window");
  const kind = (name, role = "category") => ({ role, prefix: role === "series" ? "סדרה" : "קטגוריה", name });
  assert.equal(room("x", [kind("תיעוד אירועים")])["--gate-kinds-s"], undefined);
  const five = [kind("מפת המציאות", "series"), kind("רמזים חזקים"), kind("תיעוד אירועים"), kind("בחירות"), kind("צפונות בתורה")], rows = items => { const said = room("x", items); return [said["--gate-kinds"], said["--gate-gem"], said["--gate-kinds-s"]]; };
  assert.deepEqual(rows(five), [undefined, undefined, "44px"], "by their names alone five subjects stand in one line of a desktop, and take a second row on a phone");
  assert.deepEqual(rows([...five, kind("גימטריות"), kind("גאולה וקץ")]), ["44px", "none", "88px"], "a line that breaks takes each of its rows into account and starts with no gem");
  assert.match(rules, /--gate-room:calc\(100svh - var\(--gate-rest\) - var\(--gate-title\)\)/); assert.match(rules, /--gate-over:/);
  assert.doesNotMatch(rules, /max-height:\s*\d+px\)/, "one rule for every screen, no height bands");
});

test("the title is as large as its own first part allows, and one that needs too many lines with its subtitles steps down", () => {
  assert.equal(postTitleScale2029("ראשית — " + "כותרת משנה ארוכה מאוד של הפוסט הזה — ".repeat(5) + "סוף"), "xs");
  assert.deepEqual(["בנט — לשון המאזניים? 14, 1,400 ו־14,000", "בולענים במצרים בפרשת המכות 424", "x".repeat(70), "x".repeat(120), "x".repeat(200)].map(postTitleScale2029), ["xl", "l", "m", "s", "xs"]);
  for (const scale of ["xl", "l", "s", "xs"]) assert.match(rules, new RegExp(`data-title-scale="${scale}"`));
});

test("the video a Post opens with is taken into the gate once; a video deeper in the story, after a picture or inside a live unit stays where its author put it", () => withDom(() => {
  const opening = lead(`<p>שורת פתיחה</p><div>${FRAME}</div><p>המאמר</p>`);
  assert.match(opening.lead, /youtube-nocookie\.com\/embed\/abcdefghijk/); assert.doesNotMatch(opening.body, /iframe/); assert.match(opening.body, /שורת פתיחה[\s\S]*המאמר/, "the words stay");
  assert.match(lead('<div><video src="https://x.test/a.mp4" preload="none"></video></div><p>המאמר</p>').lead, /<video/);
  const posters = '<video src="https://x.test/a.mp4" poster="https://x.test/p.jpg"></video><p>המאמר</p><video src="https://x.test/b.mp4" poster="https://x.test/q.jpg"></video>';
  assert.doesNotMatch(lead(posters).lead, /poster=/, "in the gate the cover is the poster: no second picture is loaded behind it"); assert.match(lead(posters).body, /poster="https:\/\/x\.test\/q\.jpg"/, "a video in the story keeps its own");
  assert.equal(lead(`<p>${"מילה ".repeat(LEAD_VIDEO_TEXT_2029 / 4)}</p>${FRAME}`).lead, "", "after the story began");
  assert.equal(lead(`<p><img src="https://x.test/a.jpg"></p>${FRAME}`).lead, "", "after a picture");
  assert.equal(lead(`<section data-sod-unit="u1">${FRAME}</section>`).lead, "", "a unit keeps its own video");
  assert.equal(lead('<iframe src="https://maps.example.test/x"></iframe><p>א</p>').lead, "", "not a video");
  assert.equal(lead("<p>א</p>").body, postReadingHtml2029("<p>א</p>"), "a Post without a video is unchanged");
}));

const GATE = player => `<article id="a"><figure class="sod29-reading-cover"><button class="sod29-gate-play"><img src="https://x.test/cover.jpg"></button><div class="sod29-gate-player" inert>${player}</div></figure></article>`;
test("play: the player takes its own shape, starts with sound allowed by the press, and a second press changes nothing", () => withDom(window => {
  document.body.innerHTML = GATE(FRAME);
  const button = document.querySelector("button"), gate = document.querySelector("figure"), frame = playGateVideo2029(button);
  assert.equal(new URL(frame.src).searchParams.get("autoplay"), "1"); assert.equal(gate.style.getPropertyValue("--gate-ratio"), "0.563"); assert.equal(gate.dataset.playing, "true");
  assert.equal(document.querySelector(".sod29-gate-player").hasAttribute("inert"), false); assert.equal(playGateVideo2029(button), null);
  document.body.innerHTML = GATE('<video src="https://x.test/a.mp4" preload="none"></video>');
  let played = 0; window.HTMLMediaElement.prototype.play = function () { played += 1; return Promise.resolve(); };
  const video = playGateVideo2029(document.querySelector("button"));
  assert.equal(played, 1); assert.equal(video.controls, true); assert.equal(video.poster, "https://x.test/cover.jpg");
}));

test("before the application starts the document's own script plays the same way, and the page then takes over that very player", () => withDom(window => {
  document.body.innerHTML = GATE(FRAME) + GATE("<p>הנגן של הדף</p>").replace('id="a"', 'id="page"');
  const script = postGatePlayerScript2029("a"); assert.match(script, /^<script data-sod-article-first-gate>/);
  window.eval(script.replace(/^<script[^>]*>|<\/script>$/g, ""));
  document.querySelector("#a button").click();
  const frame = document.querySelector("#a iframe"); assert.match(frame.src, /autoplay=1/);
  assert.equal(adoptGatePlayer2029(document.getElementById("a"), document.getElementById("page")), true);
  assert.equal(document.querySelector("#page iframe"), frame, "the same node, not a second player"); assert.equal(document.querySelector("#page figure").dataset.playing, "true"); assert.equal(document.querySelectorAll("iframe").length, 1);
  document.body.innerHTML = GATE(FRAME) + GATE(FRAME).replace('id="a"', 'id="page"');
  assert.equal(adoptGatePlayer2029(document.getElementById("a"), document.getElementById("page")), false, "a video that was not started is the page's own");
}));

test("the page and the first document draw one gate: the same kinds, one picture inside it, and the light outside it", () => {
  const page = read("src/pages/Post2029Page.jsx"), served = read("src/lib/research/postArticleDocument2029.js");
  for (const source of [page, served]) { assert.match(source, /postGate2029\(/); assert.match(source, /takeLeadVideo2029\(/); assert.match(source, /sod29-gate-play/); assert.match(source, /sod29-gate-player/); }
  assert.ok(page.indexOf('className="sod29-gate-glow"') < page.indexOf('className="sod29-reading-cover"')); assert.ok(served.indexOf('class="sod29-gate-glow"') < served.indexOf('<figure class="sod29-reading-cover"'));
  assert.equal([...read("src/pages/postReadingStyles2029.js").matchAll(/^import "\.\/([^"]+\.css)";/gm)].at(-1)[1], "post2029-royal-gate.css", "the gate is the last word on the opening");
  assert.match(page, /coverSize === undefined \? "arriving" : gate\.fit/, "only a page without a document waits for the picture"); assert.doesNotMatch(served, /arriving/, "the document never hides a picture");
});

test("the first document carries the palace's own light in each theme, so nothing changes colour when the page arrives", () => {
  const shell = read("src/components/experience2029/royalShell2029.css"), room = shell.match(/\[data-illumination="3"\]\{[^}]*--ink-deep:(#[0-9a-f]{6})/)[1];
  const base = shell.match(/--bg:(color-mix\(in srgb,var\(--ink-deep\) 9%,#030a1b\))/)[1].replace("var(--ink-deep)", room);
  assert.deepEqual(POST_ARTICLE_ROYAL_LIGHT_2029.dark, { "--bg": base, "--fg": shell.match(/--fg:(#[0-9a-f]{6});--weak/)[1], "--gold": shell.match(/--weak:#[0-9a-f]{6};--gold:(#[0-9a-f]{6})/)[1] });
  for (const theme of ["light", "parchment"]) { const rule = shell.match(new RegExp(`\\[data-light=${theme}\\]\\{([^}]*)`))[1];
    assert.deepEqual([POST_ARTICLE_ROYAL_LIGHT_2029[theme]["--bg"], POST_ARTICLE_ROYAL_LIGHT_2029[theme]["--gold"]], [rule.match(/--bg:(#[0-9a-f]{6})/)[1], rule.match(/--gold:(#[0-9a-f]{6})/)[1]], theme); }
  assert.match(read("src/components/experience2029/royalContinuity2029.css"), /&:not\(\[data-light=dark\]\)\{--fg:#122546\}/); assert.equal(POST_ARTICLE_ROYAL_LIGHT_2029.light["--fg"], "#122546");
});

test("open ground: no box around the opening or the article, every colour a role of the palace, and a quiet gate for reduced motion and forced colours", () => {
  assert.doesNotMatch(rules, /#[0-9a-f]{3,8}\b/i); assert.doesNotMatch(rules, /z-index:\s*[1-9]\d/, "nothing of the opening rises over the frame");
  assert.match(rules, /\.sod29-reading-layout>\.sod29-reading-source\{[^}]*border:0;/); assert.match(rules, /\.sod29-reading-hero:not\(\[data-hero-kind\]\)\{[^}]*border:0;[^}]*background:none;/);
  assert.match(rules, /prefers-reduced-motion:reduce/); assert.match(rules, /forced-colors:active/); assert.match(rules, /scripting:none/);
});

test("the title stands in light (ZURIEL 31.12.2026): sapphire in Day and in Parchment, gold at night, and every stop of its letters keeps 6 to the open ground", () => {
  const rule = rules.match(/:is\(\[data-theme-2029="light"\],\[data-theme-2029="parchment"\]\)[^{}]*>h1\{([^}]*)\}/)[1];
  assert.match(rule, /--rg-letter:var\(--s29-brand-sapphire\)/, "the sapphire of the palace, not a colour of its own");
  const letters = rule.match(/background-image:([^;]*)/)[1], stops = [...letters.matchAll(/color-mix\(in srgb,var\(--rg-letter\) (\d+)%,black\)/g)].map(match => Number(match[1]) / 100);
  assert.equal(stops.length, 3); assert.equal((letters.match(/color-mix/g) || []).length, 3, "no other colour in the letters");
  assert.match(rules, /\]\) \.sod29-reading-hero:not\(\[data-hero-kind\]\) \.sod29-reading-hero-copy>h1\{\s*color:var\(--rg-metal\);background:linear-gradient\(180deg,var\(--rg-shine\)/, "gold at night");
  const channels = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
  const light = rgb => rgb.map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  for (const theme of ["light", "parchment"]) { const sapphire = resolve2029Palette(theme, "identity").brandSapphire, ground = light(channels(POST_ARTICLE_ROYAL_LIGHT_2029[theme]["--bg"]));
    for (const stop of stops) { const ratio = (ground + .05) / (light(channels(sapphire).map(c => c * stop)) + .05); assert.ok(ratio >= 6, `${theme} ${stop}: ${ratio.toFixed(2)}`); } }
});

test("the light behind the title takes no room and no press, the gold line is the title's own, and the word \"category\" is still said to a reader", () => {
  const rule = part => { const at = rules.indexOf(part); assert.ok(at >= 0, part); return rules.slice(rules.indexOf("{", at) + 1, rules.indexOf("}", at)); };
  const halo = rule(".sod29-reading-hero-copy::before{"); assert.match(halo, /position:absolute;z-index:-1;/); assert.match(halo, /pointer-events:none/); assert.doesNotMatch(halo, /border|box-shadow|filter/, "light, not a box");
  assert.match(rule(".sod29-reading-hero-copy>h1::after{"), /content:"";display:block;/);
  const spoken = rule('.k29-cat:not([data-post-classification="series"])>.k29-post-role{'); assert.match(spoken, /position:absolute;inline-size:1px/); assert.doesNotMatch(spoken, /display:none|visibility:hidden/, "seen by a reader, a series keeps its word on the screen");
  for (const row of [">.sod29-reading-byline{", ">.k29-cats{"]) assert.match(rule(`.sod29-reading-hero-copy${row}`), /order:2;flex:0 1 auto;/, "the date and the subject share one row");
});
