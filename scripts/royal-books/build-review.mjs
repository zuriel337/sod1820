#!/usr/bin/env node
// The royal books without a product route: the product's own document and frame, with the two pages as the entry.
//   node scripts/royal-books/build-review.mjs --serve [port]          live, for work and for test/ahavat-royal-museum walks
//   node scripts/royal-books/build-review.mjs <out> [<leaves folder>]  a folder of static files that can be published as a private review
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer, mergeConfig } from "vite";
process.env.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW = "true";
const { default: product } = await import("../../vite.config.js");
const root = fileURLToPath(new URL("../../", import.meta.url)), here = p => resolve(root, "scripts/royal-books", p);
const SEARCH = "מוזיאון מחקר לספרים עתיקים בעברית. היכל הספרים מציג שמונה ספרים כמדפים של עמודים שנדלקים לפי נושא, עם השורות כפי שנדפסו. ספר אהבת תורה נפתח כעשר עדשות על אותיות התורה, התיבות והשמות, עם מסעות, ממצאים וצילום העמודים.";
const paper = {
  name: "royal-books-document", transformIndexHtml: { order: "pre", handler: () => readFileSync(join(root, "2029.html"), "utf8")
    .replace("/src/main2029.jsx", "/scripts/royal-books/review.jsx").replace(/<title>[^<]*<\/title>/, `<title>היכל הספרים</title><meta name="claude:search" content="${SEARCH}" />`)
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex" />') },
};
const leaves = { name: "royal-books-leaf", enforce: "pre", resolveId: (id, from) => (id.endsWith("/BookPdfPage2029.jsx") && /royal[\\/]RoyalSource2029/.test(from || "") ? here("leaf.jsx") : null) };
const shared = { ...product, root, configFile: false, plugins: [paper, ...product.plugins.filter(p => p?.name !== "royal-product-assets")] };
if (process.argv[2] === "--serve") {
  const server = await createServer(mergeConfig(shared, { server: { port: Number(process.argv[3]) || 5201, host: "127.0.0.1", strictPort: true } }));
  await server.listen(); console.log(`http://127.0.0.1:${server.config.server.port}/scripts/royal-books/index.html`);
} else {
  const out = resolve(process.argv[2]);
  await build(mergeConfig({ ...shared, build: {} }, { base: "./", plugins: [leaves], logLevel: "warn", build: { outDir: out, emptyOutDir: true, copyPublicDir: false, rollupOptions: { input: here("index.html") } } }));
  // Only the public files the review names travel with it.
  const page = join(out, "scripts/royal-books/index.html"), walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  const html = readFileSync(page, "utf8").replaceAll("../../", "./"); writeFileSync(join(out, "index.html"), html);
  const files = walk(out).filter(f => /\.(js|css|html)$/.test(f)), names = new Set(["book-data/ahavat-torah.census.json", "book-data/ahavat-torah.torah-words.txt", "book-data/royal-library.index.json", "book-data/royal-library.lines.json", ...readdirSync(join(root, "public/book-data")).filter(f => f.startsWith("royal-lines.")).map(f => `book-data/${f}`)]);
  for (const file of files) for (const [, name] of readFileSync(file, "utf8").matchAll(/((?:fonts|book-data|legal)\/[\w.-]+\.(?:woff2|ttf|webp|png|svg))/g)) names.add(name);
  for (const name of names) if (existsSync(join(root, "public", name))) { mkdirSync(dirname(join(out, name)), { recursive: true }); cpSync(join(root, "public", name), join(out, name)); }
  if (process.argv[3]) cpSync(resolve(process.argv[3]), join(out, "leaves"), { recursive: true });
  const all = walk(out); console.log(`${all.length} files, ${(all.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(1)} MB in ${out}`);
}
