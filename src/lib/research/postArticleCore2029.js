// The article transforms of a Post, moved unchanged out of post2029ReadingProjection.js (OLD_POST_ARTICLE_FIRST, 16.11.2026) so that the page
// and the server document run the SAME code. A leaf module: no Supabase client, no research system. Needs a DOM (the browser's, or one
// the caller installs for the duration of a synchronous call). Three property writes became the equivalent attribute writes.

import { annotateLegacyColors2029, legacyColorRules2029 } from "./postLegacyColor2029.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { thumb } from "../img.js";
import { calcGem } from "../gematriaCore.js";

export const clean = (value) => value == null ? "" : String(value).trim();

// The plain text of stored HTML (the reading projection's excerpt fallback), moved unchanged out of post2029ReadingProjection.js (stripTags).
export function postPlainText2029(html = "") {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function postCssSelectors(selector) {
  const selectors = []; let start = 0, depth = 0, quote = null, escaped = false;
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index];
    if (escaped) { escaped = false; continue; }
    if (char === "\\") { escaped = true; continue; }
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === "(" || char === "[") depth += 1;
    if (char === ")" || char === "]") depth -= 1;
    if (char === "," && !depth) { selectors.push(selector.slice(start, index)); start = index + 1; }
  }
  selectors.push(selector.slice(start));
  return selectors.map(value => value.trim()).filter(Boolean);
}

// The scoping of an authored <style> block, as text: the same result in every DOM (no CSSOM). Style rules are scoped to the reading source;
// @media and @supports keep their scoped rules; everything else (@import, @font-face, @keyframes, @page, @layer ...) belongs to the existing
// 2029 owners and is dropped, as before. Nested rules inside a style rule are not kept.
const STRING_OR_ESCAPE = (css, index, state) => {
  const char = css[index];
  if (state.quote) { if (char === "\\") return 2; if (char === state.quote) state.quote = null; return 1; }
  if (char === '"' || char === "'") { state.quote = char; return 1; }
  return 0;
};
function withoutNestedBlocks(body) {
  let out = "", depth = 0; const state = { quote: null };
  for (let index = 0; index < body.length; index += 1) {
    const skip = STRING_OR_ESCAPE(body, index, state);
    if (skip) { if (!depth) out += body.slice(index, index + skip); index += skip - 1; continue; }
    const char = body[index];
    if (char === "{") { if (!depth) out = out.slice(0, out.lastIndexOf(";") + 1); depth += 1; continue; }
    if (char === "}") { depth = Math.max(0, depth - 1); continue; }
    if (!depth) out += char;
  }
  return out;
}
function scopeCssBlock(css, scope, acceptsSelector) {
  const out = []; let index = 0;
  while (index < css.length) {
    const state = { quote: null }; let end = index, paren = 0;
    for (; end < css.length; end += 1) {
      const skip = STRING_OR_ESCAPE(css, end, state); if (skip) { end += skip - 1; continue; }
      const char = css[end];
      if (char === "(") paren += 1; else if (char === ")") paren = Math.max(0, paren - 1);
      else if (!paren && (char === "{" || char === ";" || char === "}")) break;
    }
    if (end >= css.length) break;
    const prelude = css.slice(index, end).trim();
    if (css[end] !== "{") { index = end + 1; continue; }            // a statement at-rule (@import ...;) or a stray brace
    let close = end + 1, depth = 1; state.quote = null;
    for (; close < css.length && depth; close += 1) {
      const skip = STRING_OR_ESCAPE(css, close, state); if (skip) { close += skip - 1; continue; }
      if (css[close] === "{") depth += 1; else if (css[close] === "}") depth -= 1;
    }
    const body = css.slice(end + 1, depth ? close : close - 1);
    index = close;
    if (!prelude) continue;
    if (prelude[0] === "@") {
      const name = (/^@([-\w]+)/.exec(prelude) || [])[1]?.toLowerCase();
      if (name === "media" || name === "supports") { const inner = scopeCssBlock(body, scope, acceptsSelector); if (inner.length) out.push(`${prelude.replace(/\s+/g, " ")} {${inner.join("\n")}}`); }
      continue;
    }
    const declarations = withoutNestedBlocks(body).trim();
    const selectors = postCssSelectors(prelude).filter(acceptsSelector).map(selector => `${scope} ${selector.replace(/\s+/g, " ")}`);
    if (selectors.length && declarations) out.push(`${selectors.join(",")} {${declarations}}`, ...legacyColorRules2029(selectors, declarations));
  }
  return out;
}
export function scopePostStyleText2029(text, scope = ".sod29-reading-source", acceptsSelector = () => true) {
  const css = String(text || "").replace(/\/\*[\s\S]*?(?:\*\/|$)/g, "").replace(/<!--|-->/g, "");
  return scopeCssBlock(css, scope, acceptsSelector).join("\n");
}

const RESEARCH_READER_SELECTOR = /(?:^|[^\w-])\.(?:research-[\w-]+|letter-shade-\d+)(?![\w-])/;

// Adopt the researcher template into the same Royal reader on the server and client.
// Content, selectors outside the template, and source HTML in storage retain their owners.
function adoptResearchReader(root) {
  const stack = root.querySelector(".research-reading[data-sod-update-stack][data-reading-timeline]");
  if (!stack?.querySelector(".research-timeline-stop > [data-sod-unit] > [data-map-depth]")) return false;
  stack.classList.add("r29", "r29-hall");
  if (stack.previousElementSibling?.matches(".research-post-intro")) {
    stack.previousElementSibling.classList.add("r29", "r29-hall");
  }
  for (const stop of stack.querySelectorAll(":scope > .research-timeline-stop")) {
    stop.setAttribute("data-update-unit", "");
    stop.querySelector(":scope > [data-sod-unit]")?.setAttribute("data-reading-timeline-unit", "");
  }
  for (const number of stack.querySelectorAll(".research-front-number[data-gem]")) number.classList.add("r29-coin");
  return true;
}

// Presentation containment over the authored source, not an HTML sanitizer or
// a source rewrite. Legacy plugin resources never become 2029 global styles.
const GLUED_SUFFIX_STORAGE_IMAGE = /^(https:\/\/linswmnnkjxvweumprav\.supabase\.co\/storage\/v1\/object\/public\/media\/[^?&#"'\s]+\.(?:jpe?g|png|gif|webp))(?:&(?:#038;|amp;)?|\?)ssl=1$/i;
// Post video on a phone (ZURIEL 29.11.2026, S-64 video sample). An embedded player keeps its own picture ratio at any width: the frame's width and
// height attributes are written as its aspect-ratio (a known video host without them gets 16:9), so `height:auto` follows the width instead of falling
// to a frame's 150px default. A <video> with no opening image gets the stored image of THE SAME video (videoPosters: { [authored src]: image url },
// from postVideoFacts2029.json, built from video_media_assets by scripts/scan-post-video-facts.mjs). Attribute writes only: the same markup in the
// browser and in the server DOM; the stored Post is not changed.
const VIDEO_FRAME_HOST = /(?:^|\.)(?:youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|drive\.google\.com|facebook\.com)$/i;
const positiveNumber = value => { const n = Number(String(value || "").trim()); return Number.isFinite(n) && n > 0 ? n : 0; };
export function postVideoSourceKey2029(src) {
  try { const u = new URL(String(src || ""), "https://sod1820.co.il"); return `${u.origin}${u.pathname}`; } catch { return ""; }
}
function postVideoPlayerShape(root, videoPosters) {
  for (const frame of root.querySelectorAll("iframe")) {
    const width = positiveNumber(frame.getAttribute("width")), height = positiveNumber(frame.getAttribute("height"));
    let host = ""; try { host = new URL(frame.getAttribute("src") || "", "https://sod1820.co.il").hostname; } catch { /* no host */ }
    const ratio = width && height ? `${width} / ${height}` : VIDEO_FRAME_HOST.test(host) ? "16 / 9" : "";
    if (!ratio || /aspect-ratio/i.test(frame.getAttribute("style") || "")) continue;
    const style = (frame.getAttribute("style") || "").trim().replace(/;?$/, "");
    frame.setAttribute("style", `${style ? `${style};` : ""}aspect-ratio:${ratio}`);
  }
  // Opt in only after the sibling viewing rendition has passed read-back.
  // Resolve before the first document paints. The original stays an explicit
  // download link, never a browser-selected fallback for a failed stream.
  for (const video of root.querySelectorAll('video[data-sod-playback="view"]:not([src])')) {
    const sources = video.querySelectorAll("source");
    const source = sources[0];
    if (sources.length !== 1 || source.parentNode !== video) continue;
    const media = publicStorageMedia(source.getAttribute("src"));
    if (media?.bucket !== "media" || media.href !== media.canonical || !media.assetId ||
        !/^sod1820\/2029\/video\/\d{4}\/\d{2}\/[a-f0-9-]+\/original\.mp4$/i.test(media.path)) continue;
    source.setAttribute("src", new URL("derivatives/view.mp4", media.canonical).href);
    video.setAttribute("preload", "none");
  }
  if (!videoPosters) return;
  const posters = {}; for (const [src, image] of Object.entries(videoPosters)) { const key = postVideoSourceKey2029(src); if (key && image) posters[key] = image; }
  for (const video of root.querySelectorAll("video")) {
    if ((video.getAttribute("poster") || "").trim()) continue;
    const src = video.getAttribute("src") || video.querySelector("source[src]")?.getAttribute("src") || "";
    const image = posters[postVideoSourceKey2029(src)];
    if (image) { video.setAttribute("poster", image); video.setAttribute("data-poster-source", "video-asset"); }
  }
}

export function postReadingHtml2029(html, { videoPosters = null } = {}) {
  if (!globalThis.document?.createElement) return String(html || "");
  const template = document.createElement("template"); template.innerHTML = String(html || "");
  for (const iframe of template.content.querySelectorAll("iframe[src]")) {
    try { const u=new URL(iframe.getAttribute("src"),"https://sod1820.co.il");
      if(["sod1820.co.il","www.sod1820.co.il","sod1820.vercel.app"].includes(u.hostname) && /^\/[^/]+\/embed\/?$/.test(u.pathname)) {
        const link=document.createElement("a");link.setAttribute("href",u.pathname.replace(/\/embed\/?$/,"/")+u.search+u.hash);
        link.textContent=iframe.getAttribute("title")||"לקריאת הפוסט המקושר במלואו ←";iframe.replaceWith(link);
      }
    } catch { /* malformed embeds do not supply identity */ }
  }
  for (const dependency of template.content.querySelectorAll('script,link[rel~="stylesheet"],link[rel="preload"][as="style"]')) dependency.remove();
  // A stored image whose address carries a glued WordPress/Jetpack suffix ("...x.webp&#038;ssl=1", which the browser reads as "&ssl=1"): the
  // file exists, the address with the suffix does not (Storage answers 400, a broken image; Post 2, 25.11.2026). The reading copy points at the
  // exact stored file; the authored address is kept untouched in data-source-src, and the stored Post is not changed. Same markup in the
  // browser and in the server DOM (attribute writes only).
  for (const image of template.content.querySelectorAll('img[src*="/storage/v1/object/public/media/"]')) {
    const stored = GLUED_SUFFIX_STORAGE_IMAGE.exec(image.getAttribute("src") || "");
    if (stored) { image.setAttribute("data-source-src", image.getAttribute("src")); image.setAttribute("src", stored[1]); }
  }
  // Comments and <noscript> fallbacks (old gallery plugins) are never shown to a reader of this page, whose scripting is on. They are
  // dropped from the displayed copy, so that every DOM (the browser's, the server's) parses the copy the same way: comments that hold
  // markup and noscript text are where HTML parsers differ. The stored source keeps them (OLD_POST_ARTICLE_FIRST, 16.11.2026).
  for (const fallback of template.content.querySelectorAll("noscript")) fallback.remove();
  const comments = []; const walker = document.createTreeWalker(template.content, 128 /* NodeFilter.SHOW_COMMENT */);
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach(comment => comment.remove());
  for (const icon of template.content.querySelectorAll('img[src*="/wp-content/plugins/gallery-images/"]')) {
    // WordPress plugin arrows/spinners are UI assets, not the authored gallery
    // images. Keep the raw source witness and all actual media URLs unchanged.
    const loader = icon.closest(".loading");
    if (loader && !clean(loader.textContent) && loader.querySelectorAll("img").length === 1) loader.remove();
    else icon.remove();
  }
  // Authored <style> blocks keep their rules, scoped to the reading source, by a portable scoping of the text (below): the same text in every
  // DOM. The browser's CSSOM parses and serializes differently from a server DOM, which removed these blocks on the server (16.11.2026).
  const royalResearchReader = adoptResearchReader(template.content);
  for (const style of template.content.querySelectorAll("style")) {
    const scoped = scopePostStyleText2029(style.textContent || "", undefined,
      royalResearchReader ? (selector) => !RESEARCH_READER_SELECTOR.test(selector) : undefined);
    if (scoped) { style.textContent = scoped; style.setAttribute("data-post-scoped-style", "true"); } else style.remove();
  }
  // Authored colours readable in every theme, the source untouched (postLegacyColor2029.js).
  annotateLegacyColors2029(template.content);
  for (const frame of template.content.querySelectorAll("iframe")) {
    // Attribute writes: what the browser's reflected properties write, so a server DOM produces the same markup.
    frame.setAttribute("loading", "lazy");
    if (!clean(frame.getAttribute("title"))) frame.setAttribute("title", "מדיה מוטמעת מתוך הפוסט");
  }
  postVideoPlayerShape(template.content, videoPosters);
  markLeadVideo2029(template.content);
  return template.innerHTML;
}

// The video a Post opens with (ZURIEL 23.12.2026, the royal gate): the first player of the body, when nothing but a short line and no picture stands before it. Its block is
// marked here and takeLeadVideo2029 (below) stands it in the gate of the opening; a video deeper in the story stays exactly where its author put it. An attribute write, so
// the server DOM and the browser produce the same markup. A player inside a live content unit belongs to its unit and is never taken.
export const LEAD_VIDEO_TEXT_2029 = 200;
const OTHER_MEDIA = "img,picture,table,svg,canvas,audio";
function markLeadVideo2029(root) {
  const player = [...root.querySelectorAll("video,iframe[src]")].find(node => node.localName === "video" || isPostVideoFrame2029(node.getAttribute("src")));
  if (!player || player.closest("[data-sod-unit],details,aside,table,[data-media-role='secondary']")) return;
  let before = "", picture = false, reached = false;
  const walk = node => {
    for (const child of node.childNodes) {
      if (reached) return;
      if (child === player) { reached = true; return; }
      if (child.nodeType === 3) before += child.nodeValue;
      else if (child.nodeType === 1 && !/^(?:style|script|template)$/i.test(child.localName)) { if (/^(?:img|picture|table|svg|canvas|iframe)$/i.test(child.localName)) picture = true; walk(child); }
    }
  };
  walk(root);
  if (picture || clean(before).length > LEAD_VIDEO_TEXT_2029) return;
  let block = player;
  // the wrappers that hold this player and nothing else (no words, no other media, no address of their own) go with it, so no empty line is left behind
  for (let parent = block.parentElement; parent && !parent.id && !parent.querySelector(OTHER_MEDIA) && parent.querySelectorAll("video,iframe").length === 1
    && !clean(parent.textContent.replace(player.textContent, "")); parent = parent.parentElement) block = parent;
  block.setAttribute("data-lead-video", "true");
}
// { lead, body }: the marked block, and the article without it. A Post with no such block gives its article back unchanged.
export function takeLeadVideo2029(html) {
  if (typeof html !== "string" || !html.includes('data-lead-video="true"') || !globalThis.document?.createElement) return { lead: "", body: html };
  const template = document.createElement("template"); template.innerHTML = html;
  const block = template.content.querySelector('[data-lead-video="true"]');
  if (!block) return { lead: "", body: html };
  // in the gate the Post's cover is the poster (playGateVideo2029 hands it to the player), so a second picture is not loaded behind it
  for (const video of block.matches("video") ? [block] : block.querySelectorAll("video")) video.removeAttribute("poster");
  const lead = block.outerHTML; block.remove();
  return { lead, body: template.innerHTML };
}

// Some WordPress Posts authored equalities as plain text with a colored value,
// before data-gem existed. Decorate only complete, explicit equality lines.
// Preserve their wording, colors and media; no association is engine-verified
// here. Each operand opens its own canonical Number calculation.
export function markLegacyEqualityLines(content = "") {
  const operand = (text, numeric = false, method = null) => `<button type="button" class="${numeric ? "sod29-gematria-value" : "sod29-gematria-expression"}" data-post-equality-operand="true" data-gem="${text.trim().replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"${method ? ` data-stated-method="${method}"` : ""}>${text.trim()}</button>`;
  const hebrew = '[א-ת][א-ת\\u0591-\\u05C7 ״׳"\\x27-]{0,70}';
  const forward = new RegExp('(^|>|\\n)(' + hebrew + ')\\s*=\\s*(<span\\b[^>]*>)?(\\d{1,9})(<\\/span>)?(?:\\s*=\\s*(' + hebrew + '))?(?=\\s*(?:<br\\b|<\\/(?:p|h[1-6]|div)>|$))', 'g');
  const reverse = new RegExp('(^|>|\\n)(\\d{1,9})\\s*=\\s*(' + hebrew + ')(?=\\s*(?:<br\\b|<\\/(?:p|h[1-6]|div)>|$))', 'g');
  return String(content).split(/(<(?:a|button|script|style|pre|code)\b[^>]*>[\s\S]*?<\/(?:a|button|script|style|pre|code)>)/gi).map((part, index) => index % 2 ? part : markInlineEqualities(part
    .replace(forward, (match, start, phrase, span, number, endSpan, other) => /בגימטריה/.test(phrase) ? match : `${start}${operand(phrase)} = ${span || ""}${operand(number, true)}${endSpan || ""}${other ? ` = ${operand(other)}` : ""}`)
    .replace(reverse, (match, start, number, phrase) => `${start}${operand(number, true)} = ${operand(phrase)}`), operand)).join("");
}

// The same marking for an equality INSIDE running text or a title or a bold phrase ("אריה = 216", "ואנו בשנת 2026: 26 = יהוה", "<strong>בן דוד = 66</strong>"; ZURIEL 7.12.2026:
// "גם הביטוי וגם המספר" open the Number window). The expression is never guessed from prose: it is the shortest run of words before "=" whose regular value IS the stated
// number (the sentence around it stays text); with no such run it is marked only when it is the whole short segment that opens its block (a title or a line, at most three
// words), which is the whole-line rule above. A claim whose words do not carry the number (another method, a sentence) is left as it was; its number is still the Post's own
// marking when it has one. Same operand buttons, same colours, no wording changed; markup, attributes and already-marked operands are never touched (only text between tags).
const HEB_WORD = '[א-ת][א-ת\\u0591-\\u05C7״׳"\\x27-]*';
const INLINE_FORWARD = new RegExp('(^|[\\s·—–:;,.(])((?:' + HEB_WORD + ')(?:\\s+' + HEB_WORD + '){0,5})\\s*=\\s*(\\d{1,9})(?![\\d,]|\\.\\d)(?=$|[\\s·—–:;,.!?)(])', 'g');
const INLINE_REVERSE = new RegExp('(^|[\\s·—–:;,.(])(\\d{1,9})\\s*=\\s*((?:' + HEB_WORD + ')(?:\\s+' + HEB_WORD + '){0,2})(?=$|[\\s·—–:;,.!?)(])', 'g');
const gemOf = words => calcGem(String(words).replace(/[^א-ת]/g, ""));
// ZURIEL 7.12.2026 (binding, whole site): a gematria stated in WORDS ("X בגימטריה 776", "בגימטריה רגילה = 676", "בגימטריה 1237 כמניין "התגלות"") is clickable too, in the same operand
// buttons. The number after the word "בגימטריה" IS a stated gematria, so it is always marked (it opens the Number window; a date or a quantity elsewhere in the text is never touched: only a
// number the text itself calls a gematria). The expression is marked only when it is not guessed: the shortest run of words next to it whose REGULAR value is that number (no other method is
// computed here, and a stated non-regular method is never verified by this function), so the Number window's engine check stays an explicit step. No wording or markup is changed.
// The method the author STATED next to "בגימטריה" (ZURIEL 7.12.2026: a historical gematria in a method other than the regular one keeps its original expression and method, no guess).
// A CLOSED wording → registered engine key table: a wording that is not a registered method ("קטנה", "מדויקת") is still recognised as a stated method (so the regular value is never
// assumed for it) but carries NO key. Only the registered key travels (data-stated-method); the Number window then opens with that method, and the engine check stays explicit there.
const STATED_METHODS = { "רגילה": "רגיל", "רגיל": "רגיל", "גדולה": "גדול", "גדול": "גדול", "סידורית": "סידורי", "סידורי": "סידורי", "מילוי": "מילוי", "במילוי": "מילוי",
  "מסתתר": "מסתתר", "מסתתרת": "מסתתר", "קדמי": "קדמי", "קדמית": "קדמי", "משולש": "קדמי", "אתבש": "אתבש", "אלבם": "אלבם", "ריבוע": "ריבוע", "הכפלה": "הכפלה", "אטבח": "אטבח_רבנו_חנאל",
  "קטנה": null, "קטן": null, "מדויקת": null, "מדוייקת": null };
const STATED_WORDING = Object.keys(STATED_METHODS).sort((a, b) => b.length - a.length).join("|");
const BGIM_METHOD = '(?:\\s+(?:בשיטת\\s+|שיטת\\s+)?(?:ה)?(?:' + STATED_WORDING + '))?';
// the wording after "בגימטריה" in a matched stating: { stated: wording|null, key: registered key|null, regular: no stated method or the regular one }
const statedMethodOf = bgim => {
  const tail = bgim.slice(bgim.indexOf("בגימטריה") + "בגימטריה".length).trim().replace(/^(?:ב?שיטת\s+)/, "").replace(/^ה(?=\S)/, "");
  if (!tail) return { stated: null, key: null, regular: true };
  const key = Object.prototype.hasOwnProperty.call(STATED_METHODS, tail) ? STATED_METHODS[tail] : Object.prototype.hasOwnProperty.call(STATED_METHODS, "ה" + tail) ? STATED_METHODS["ה" + tail] : null;
  return { stated: tail, key, regular: key === "רגיל" };
};
const BGIM_NUMBER = '(?:\\s*=\\s*|\\s+של\\s+|\\s+היא\\s+|\\s+הוא\\s+|\\s+)(\\d{1,9})(?!\\d|,\\d|\\.\\d)';
const BGIM_BEFORE = new RegExp('(^|[\\s·—–:;,.(*]|&quot;|&#8211;)((?:' + HEB_WORD + ')(?:\\s+' + HEB_WORD + '){0,5})(\\s+בגימטריה' + BGIM_METHOD + ')' + BGIM_NUMBER, 'g');
const BGIM_BARE = new RegExp('(^|[\\s·—–:;,.(*]|&quot;|&#8211;)(בגימטריה' + BGIM_METHOD + ')' + BGIM_NUMBER, 'g');
const BGIM_AS = new RegExp('(בגימטריה' + BGIM_METHOD + '(?:\\s+של)?\\s*)(\\d{1,9})(?!\\d|,\\d|\\.\\d)(\\s+(?:כמניין|כמו|שווה\\s+ל|כשם)\\s*(?:&quot;|["״“])?)((?:' + HEB_WORD + ')(?:\\s+' + HEB_WORD + '){0,2})', 'g');
const stripEntityQuote = text => text.replace(/^(?:&quot;|["״“])+/, "");
export function markStatedGematria(text, operand) {
  if (!text.includes("בגימטריה")) return text;
  const verifiedRun = (words, number) => { for (let k = words.length - 1; k >= 0; k--) if (gemOf(words.slice(k).join(" ")) === Number(number)) return k; return -1; };
  return text
    .replace(BGIM_AS, (match, lead, number, joiner, phrase) => {
      const words = phrase.trim().split(/\s+/), method = statedMethodOf(lead);
      let upto = 0;
      // the quoted expression is the author's own words: it is marked when the REGULAR value is the number, and never under a stated non-regular method (no value is guessed for it)
      if (method.regular) for (let k = 1; k <= words.length && !upto; k++) if (gemOf(words.slice(0, k).join(" ")) === Number(number)) upto = k;
      const rest = words.slice(upto).join(" ");
      return `${lead}${operand(number, true, method.key)}${joiner}${upto ? operand(words.slice(0, upto).join(" ")) : words.join(" ")}${upto && rest ? ` ${rest}` : ""}`;
    })
    .replace(BGIM_BEFORE, (match, start, phrase, bgim, number) => {
      const words = stripEntityQuote(phrase.trim()).split(/\s+/), method = statedMethodOf(bgim);
      const from = method.regular ? verifiedRun(words, number) : -1;
      const equals = match.slice(match.indexOf(bgim) + bgim.length, match.lastIndexOf(number));
      const head = from < 0 ? phrase : `${words.slice(0, from).join(" ")}${from ? " " : ""}${operand(words.slice(from).join(" "))}`;
      return `${start}${from < 0 ? phrase : head}${bgim}${equals}${operand(number, true, method.key)}`;
    })
    .replace(BGIM_BARE, (match, start, bgim, number) => {
      const equals = match.slice(match.indexOf(bgim) + bgim.length, match.lastIndexOf(number));
      return `${start}${bgim}${equals}${operand(number, true, statedMethodOf(bgim).key)}`;
    });
}
function markInlineEqualities(part, operand) {
  if (!part.includes("=") && !part.includes("בגימטריה")) return part;
  const pieces = part.split(/(<[^>]*>)/);
  for (let i = 0; i < pieces.length; i += 2) {
    if (!pieces[i] || !(pieces[i].includes("=") || pieces[i].includes("בגימטריה"))) continue;
    const text = markStatedGematria(pieces[i], operand);
    const nextTag = pieces[i + 1] || "";
    const spanNumber = /^<span\b[^>]*\bdata-gem="(\d{1,9})"/.exec(nextTag);
    pieces[i] = text
      .replace(INLINE_FORWARD, (match, start, phrase, number, at) => {
        const words = phrase.trim().split(/\s+/);
        let from = -1;
        for (let k = words.length - 1; k >= 0 && from < 0; k--) if (gemOf(words.slice(k).join(" ")) === Number(number)) from = k;
        if (from < 0) { if (!(at === 0 && start === "" && words.length <= 3)) return match; from = 0; }
        const keep = words.slice(0, from).join(" ");
        return `${start}${keep ? `${keep} ` : ""}${operand(words.slice(from).join(" "))} = ${operand(number, true)}`;
      })
      .replace(INLINE_REVERSE, (match, start, number, phrase) => {
        const words = phrase.trim().split(/\s+/);
        let upto = 0;
        for (let k = 1; k <= words.length && !upto; k++) if (gemOf(words.slice(0, k).join(" ")) === Number(number)) upto = k;
        if (!upto) return match;
        return `${start}${operand(number, true)} = ${operand(words.slice(0, upto).join(" "))}`;
      });
    if (spanNumber && /[א-ת]\s*=\s*$/.test(pieces[i])) {
      pieces[i] = pieces[i].replace(new RegExp('(^|[\\s·—–:;,.(])((?:' + HEB_WORD + ')(?:\\s+' + HEB_WORD + '){0,5})(\\s*=\\s*)$'), (match, start, phrase, equals, at) => {
        const words = phrase.trim().split(/\s+/);
        let from = -1;
        for (let k = words.length - 1; k >= 0 && from < 0; k--) if (gemOf(words.slice(k).join(" ")) === Number(spanNumber[1])) from = k;
        if (from < 0) { if (!(at === 0 && start === "" && words.length <= 3)) return match; from = 0; }
        const keep = words.slice(0, from).join(" ");
        return `${start}${keep ? `${keep} ` : ""}${operand(words.slice(from).join(" "))}${equals}`;
      });
    }
  }
  return pieces.join("");
}

// Smaller images for the article (ZURIEL 16.11.2026: "גרסאות קטנות ורספונסיביות, עם מקור שמור וטקסט ותרשימים שנשארים ברורים"). The stored
// source is the original and stays the image's src (and what the image viewer opens); the browser is offered width-bounded copies of the SAME
// image from the Storage render endpoint (resize=contain: never cropped, never enlarged past the original; img.js), and picks the one that
// covers its displayed size at the screen's density, so letters and diagrams are as sharp as they are drawn. Only images whose size the markup
// already reserves (width and height) get copies, so the choice of file never changes the layout; GIF and SVG keep the original.
export const POST_IMAGE_RENDITION_WIDTHS = Object.freeze([480, 768, 1080, 1600]);
export const POST_IMAGE_QUALITY = 80;
// With the original's real width known (facts: { [original url]: width }, read from the files by scripts/scan-article-image-facts.mjs and
// carried to the page by the first document), a copy is offered only where it is clearly smaller (at most 85% of the original's width) and the
// original itself is the widest candidate, at its real width: a copy is never the original re-encoded at its own size, which can be heavier
// than the original (16.11.2026: a 1,024 px cover's "1080" copy was 157 KB against 151 KB). An original too small for any copy keeps no set.
// Without facts: the four widths, as before.
export const POST_IMAGE_COPY_SHARE = 0.85;
const factWidth = (facts, url) => { const value = facts?.[url]; const width = Number(Array.isArray(value) ? value[0] : value); return Number.isFinite(width) && width > 0 ? Math.round(width) : 0; };
export function postImageRenditionSet2029(src, facts = null) {
  const url = clean(src);
  const first = thumb(url, POST_IMAGE_RENDITION_WIDTHS[0], POST_IMAGE_QUALITY);
  if (!url || first === url || url.includes("?")) return "";
  const original = factWidth(facts, url);
  if (!original) return POST_IMAGE_RENDITION_WIDTHS.map(width => `${thumb(url, width, POST_IMAGE_QUALITY)} ${width}w`).join(", ");
  const copies = POST_IMAGE_RENDITION_WIDTHS.filter(width => width <= original * POST_IMAGE_COPY_SHARE);
  return copies.length ? [...copies.map(width => `${thumb(url, width, POST_IMAGE_QUALITY)} ${width}w`), `${url} ${original}w`].join(", ") : "";
}
function isPostVideoFrame2029(src) {
  if (!src) return false;
  try {
    const { hostname, protocol } = new URL(src, "https://sod1820.co.il");
    return protocol === "https:" && VIDEO_FRAME_HOST.test(hostname);
  } catch { return false; }
}

function videoCoverKey2029(src) {
  return src ? postVideoSourceKey2029(src).replace("/storage/v1/render/image/public/", "/storage/v1/object/public/") : "";
}

function markVideoCoverCopies2029(root, images, cover) {
  if (!cover || (!root.querySelector("video") && ![...root.querySelectorAll("iframe[src],iframe[data-src]")]
    .some(frame => isPostVideoFrame2029(frame.getAttribute("src") || frame.getAttribute("data-src"))))) return;
  const coverKey = videoCoverKey2029(cover);
  if (!coverKey) return;
  for (const image of images) {
    if (videoCoverKey2029(image.getAttribute("src")) !== coverKey) continue;
    const parent = image.parentElement;
    const wrap = parent && parent.children.length === 1 && !parent.textContent.trim() ? parent : image;
    wrap.setAttribute("data-duplicate-cover", "true");
  }
}
const bodyImageSizes = width => `(max-width: 760px) min(calc(100vw - 68px), ${width}px), min(680px, ${width}px)`;

// The article's own images: copies offered as above; images below the opening screen load when the reader approaches them (when the Post has
// a cover, every body image is below it; without one, the first body image keeps its authored loading), off the main thread.
export function postArticleImages2029(html, { cover = "", facts = null } = {}) {
  if (!globalThis.document?.createElement) return String(html || "");
  const template = document.createElement("template"); template.innerHTML = String(html || "");
  const images = [...template.content.querySelectorAll("img[src]")];
  images.forEach((image, index) => {
    if (!copiesApply(image)) return;
    const set = postImageRenditionSet2029(image.getAttribute("src"), facts);
    if (set) { image.setAttribute("srcset", set); image.setAttribute("sizes", bodyImageSizes(Math.round(Number(image.getAttribute("width"))))); }
    else { image.removeAttribute("srcset"); image.removeAttribute("sizes"); }   // an original too small for copies: it alone, as authored
    image.setAttribute("decoding", "async");
    if (clean(cover) || index > 0) image.setAttribute("loading", "lazy");
  });
  markVideoCoverCopies2029(template.content, images, cover);
  markPostMediaRows2029(template.content);
  return template.innerHTML;
}
// Centred media (ZURIEL 25.11.2026: "אם בדפים האלו יש תמונות תמרכז אותם"). A WordPress paragraph or block that holds only media (images,
// video, embedded frames, their links, with no words) is a media row: post2029-reading.css centres it. Images side by side stay side by side,
// a paragraph with words keeps its alignment, floated images (alignleft/alignright) keep their wrap. An attribute write, so the server DOM and the
// browser produce the same markup.
const MEDIA_ROW_BLOCKS = "p,div,figure,center,li,td,h1,h2,h3,h4,h5,h6";
export function markPostMediaRows2029(root) {
  for (const media of root.querySelectorAll("img,video,iframe")) {
    // No block around it: the media (or its link) stands at the top of the article and is its own row.
    let top = media; while (top.parentElement) top = top.parentElement;
    const block = media.parentElement?.closest(MEDIA_ROW_BLOCKS);
    const wordNext = node => node && node.nodeType === 3 && node.textContent.replace(/[\s\u00a0\u200b-\u200f]+/g, "");
    if (!block && (wordNext(top.previousSibling) || wordNext(top.nextSibling))) continue;   // words beside it: it stays in their line
    const row = block || top;
    if (row.hasAttribute("data-post-media-row") || row.querySelector("table,ul,ol,p,blockquote,h1,h2,h3,h4,h5,h6")) continue;
    if (row.textContent.replace(/[\s\u00a0\u200b-\u200f]+/g, "")) continue;
    row.setAttribute("data-post-media-row", "true");
  }
}
// An image of the article that copies apply to: its size is reserved by the markup and its file is a Storage original.
function copiesApply(image) {
  const width = Number(image.getAttribute("width")), height = Number(image.getAttribute("height"));
  return width > 0 && height > 0 && Boolean(postImageRenditionSet2029(image.getAttribute("src")));
}
// The originals that copies apply to in an article (its html, from the pipeline) and its cover: what scripts/scan-article-image-facts.mjs measures,
// what the first document carries the facts of, and what the release warm-up asks copies of.
export function postArticleImageOriginals2029(html, cover = "") {
  const out = new Set();
  if (postImageRenditionSet2029(cover)) out.add(clean(cover));
  if (globalThis.document?.createElement) {
    const template = document.createElement("template"); template.innerHTML = String(html || "");
    for (const image of template.content.querySelectorAll("img[src]")) if (copiesApply(image)) out.add(clean(image.getAttribute("src")));
  }
  return [...out];
}
// The facts of exactly these originals (what a first document carries): { url: width }.
// The real size of one original ([width, height]), when the scan read both: the cover's window is drawn in it before the image arrives.
export function postImageSizeFor2029(url, facts) {
  const value = facts?.[clean(url)], width = Number(value?.[0]), height = Number(value?.[1]);
  return Array.isArray(value) && width > 0 && height > 0 ? [Math.round(width), Math.round(height)] : null;
}
export function postImageFactsFor2029(urls, facts) {
  const out = {};
  for (const url of urls) { const width = factWidth(facts, url); if (width) out[url] = width; }
  return out;
}
