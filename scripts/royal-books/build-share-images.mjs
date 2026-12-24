#!/usr/bin/env node
// The share images of the royal books, 1200×630, made of the approved gate stills, the crown of the site and its own typeface.
//   node scripts/royal-books/build-share-images.mjs
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { resolve2029Palette } from "../../src/lib/paletteTokens2029.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL("../../", import.meta.url), data = (path, type) => `data:${type};base64,${readFileSync(new URL(path, root)).toString("base64")}`;
const still = name => data(`src/components/books2029/royal/walk/stills/${name}-dark-w.webp`, "image/webp");
const CARDS = [
  { file: "ahavat-torah", still: "book", shift: -70, drop: 0, zoom: 1, title: "אהבת תורה", lines: ["אדם אחד ספר את התורה ביד:", "כל אות, כל תיבה וכל שם"] },
  { file: "royal-library", still: "shelf", shift: -70, drop: 30, zoom: 1.24, title: "היכל<br>הספרים", lines: ["ספרי המקור על מדף אחד,", "ואהבת תורה ראשון"] },
];
const palette = resolve2029Palette("dark");
const page = card => `<!doctype html><html lang="he" dir="rtl"><style>
@font-face{font-family:R;src:url(${data("public/fonts/Rubik-Hebrew-Common.woff2", "font/woff2")});font-weight:300 900}@font-face{font-family:R;src:url(${data("public/fonts/Rubik-Latin.woff2", "font/woff2")});font-weight:300 900;unicode-range:U+0041-005A,U+0061-007A}
*{margin:0;box-sizing:border-box}div{position:fixed;inset:0;overflow:hidden;contain:paint;background:${palette.royalGround};color:#fff1d0;font-family:R}
i{position:absolute;left:0;top:0;width:1200px;height:630px;background:url(${still(card.still)}) top/cover;transform:translateX(${card.shift * 3}px) translateY(${card.drop}px) scale(${card.zoom});-webkit-mask:linear-gradient(90deg,#000 66%,transparent 90%)}
u{position:absolute;inset:0;background:linear-gradient(270deg,${palette.royalGround} 38%,transparent 62%)}
main{position:absolute;inset-block:0;right:64px;width:560px;display:flex;flex-direction:column;justify-content:center}
h1{font-size:118px;line-height:.98;font-weight:800;letter-spacing:-.02em}p{font-size:35px;line-height:1.35;font-weight:400;margin-top:30px}b{font-size:27px;font-weight:600;margin-top:42px;color:${palette.royalGold}}
</style><div><i></i><u></u><main><h1>${card.title}</h1><p>${card.lines.join("<br>")}</p><b>sod1820.co.il</b></main></div></html>`;

const browser = await chromium.launch();
for (const card of CARDS) {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } }), out = fileURLToPath(new URL(`public/book-data/${card.file}.share.jpg`, root));
  await tab.setContent(page(card)); await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: out, type: "jpeg", quality: 86 });
  console.log(out, statSync(out).size);
}
await browser.close();
