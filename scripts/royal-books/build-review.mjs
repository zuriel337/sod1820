#!/usr/bin/env node
// The royal books without a product route: the product's own document and frame, with the two pages as the entry.
//   node scripts/royal-books/build-review.mjs --serve [port]          live, for work and for test/ahavat-royal-museum walks
//   node scripts/royal-books/build-review.mjs <out> [<leaves folder> [<shots folder>]]  a folder of static files that can be published as a private review
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer, mergeConfig } from "vite";
process.env.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW = "true";
const { default: product } = await import("../../vite.config.js");
const { publicLabDocument, PUBLIC_LAB_PATH } = await import("../lib/royal-lab-document.mjs");
const root = fileURLToPath(new URL("../../", import.meta.url)), here = p => resolve(root, "scripts/royal-books", p);
const SEARCH = "מוזיאון מחקר לספרים עתיקים בעברית. היכל הספרים מציג שמונה ספרים כמדפים של עמודים שנדלקים לפי נושא, עם השורות כפי שנדפסו. ספר אהבת תורה נפתח כשתים־עשרה עדשות על אותיות התורה, התיבות והשמות, עם מסעות, ממצאים וצילום העמודים.";
const paper = {
  name: "royal-books-document", transformIndexHtml: { order: "pre", handler: () => readFileSync(join(root, "2029.html"), "utf8")
    .replace("/src/main2029.jsx", "/scripts/royal-books/review.jsx").replace(/<title>[^<]*<\/title>/, `<title>היכל הספרים</title><meta name="claude:search" content="${SEARCH}" />`)
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex" />') },
};
// The reader of the public sources and the owner's desk work on the live database, which a review never reads: the review leads to them on the site.
const outside = { name: "royal-books-outside", enforce: "pre", resolveId: (id, from) => (/(PublicLibraryContinuity|Books)2029Page\.jsx$/.test(id) && !/RoyalBooks2029Page\.jsx$/.test(id) && /(RoyalBooks|BookReader)2029Page/.test(from || "") ? here("outside.jsx") : null) };
const leaves = { name: "royal-books-leaf", enforce: "pre", resolveId: (id, from) => (id.endsWith("/BookPdfPage2029.jsx") && /royal[\\/]RoyalSource2029/.test(from || "") ? here("leaf.jsx") : null) };
// The marks "בבנייה" that the menu and the footer keep for builds other than the public one are not on the live site, so the review does not show them either.
const asLive = { name: "royal-books-as-live", enforce: "pre", transform: (code, id) => (/(SystemFrame2029|Footer2029)\.jsx$/.test(id) ? code.replace(/building: !PUBLIC_READING_RELEASE\b/g, "building: false").replace("!PUBLIC_READING_RELEASE && OPEN_UNDER_CONSTRUCTION", "false && OPEN_UNDER_CONSTRUCTION") : null) };
// The review never shows a serif face, also where a shared file of the product still names one (its own fix is on another branch).
const faces = { name: "royal-books-faces", generateBundle(_, bundle) { for (const item of Object.values(bundle)) for (const key of ["code", "source"]) if (typeof item[key] === "string" && /\.(css|js)$/.test(item.fileName)) item[key] = item[key].replace(/Noto Serif Hebrew,serif/g, "Noto Sans Hebrew,sans-serif").replace(/(["'`])serif\1/g, "$1sans-serif$1").replaceAll("/royal337/heichal-", "./royal337/heichal-").replace(/(["'`(])\/brand\//g, item.fileName.endsWith(".css") ? "$1../brand/" : "$1./brand/"); } };
// A review never talks to the live database: the address and the public key are taken out of the bundle.
const apart = { name: "royal-books-apart", generateBundle(_, bundle) { for (const item of Object.values(bundle)) if (typeof item.code === "string") item.code = item.code.replace(/\b[a-z]{20}\.supabase\.co/g, "review.invalid").replace(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g, "review"); } };
// The live review derives the document of the laboratories when it is asked for, as the built one and the site carry it.
const labs = { name: "royal-books-labs", configureServer(server) { server.middlewares.use((req, res, next) => { const name = (req.url || "").split("?")[0].slice(1), bytes = /^royal337\/(heichal-lab\.html|lab\/)/.test(name) && publicLabDocument(readFileSync(join(root, "public/royal337/heichal-v20.html"), "utf8")).get(name); if (!bytes) return next(); res.setHeader("content-type", name.endsWith("html") ? "text/html" : "image/webp"); res.end(bytes); }); } };
const { kingdom } = process.env.KINGDOM_REVIEW === "1" ? await import("./kingdom/plugin.mjs") : {};
const shared = { ...product, root, configFile: false, plugins: [paper, kingdom, ...product.plugins.filter(p => p?.name !== "royal-product-assets")] };
if (process.argv[2] === "--serve") {
  const server = await createServer(mergeConfig(shared, { plugins: [labs], server: { port: Number(process.argv[3]) || 5201, host: "127.0.0.1", strictPort: true } }));
  await server.listen(); console.log(`http://127.0.0.1:${server.config.server.port}/scripts/royal-books/index.html`);
} else {
  const out = resolve(process.argv[2]);
  const run = (more = {}) => build(mergeConfig({ ...shared, build: {} }, { base: "./", plugins: [leaves, outside, asLive, faces, apart], logLevel: "error", build: { outDir: out, emptyOutDir: true, copyPublicDir: false, assetsInlineLimit: 12000, rollupOptions: { input: here("index.html"), ...more } } }));
  // Everything the frame opens later (drawers, menus, search) travels as one file; what the books and the first paint need stays as the product splits it.
  const { output } = await run(), chunk = new Map(output.filter(o => o.type === "chunk").map(o => [o.fileName, o])), near = new Set();
  const take = (name, deep) => { const c = chunk.get(name); if (!c || near.has(name)) return; near.add(name); c.imports.forEach(n => take(n, false)); if (deep) c.dynamicImports.forEach(n => take(n, chunk.get(n)?.moduleIds.some(id => /books2029\/royal|(RoyalLibrary|RoyalBooks|AhavatRoyalBook|AhavatEntrance|AhavatPart|PublicServices)2029Page|royal-books/.test(id)))); };
  const first = [...chunk.values()].find(c => c.isEntry); take(first.fileName, false);
  for (const c of chunk.values()) if (c.moduleIds.some(id => /books2029\/royal\/|products2029\/|(RoyalLibrary|RoyalBooks|AhavatRoyalBook|AhavatEntrance|AhavatPart|PublicServices)2029Page|royal-books\/(walk|gates|world|stages|hall)\/|heichal\/(methods|royal20)\//.test(id))) take(c.fileName, false);
  // These the frame opens by itself, right after the first paint (read from the requests of a real opening).
  const opens = /^(SystemFrame2029|Sod2029Shell|RoyalMotion2029|royalShellPreview2029|DiscoveryTicker2029|discoveryScenes2029|Footer2029|StayUpdatedCTA|DimensionFiveRow2029|WatchButton|auth|emailOtp|push|postsCatalog2029Projection|postSourceUpdates2029|worldDiscoveryStream|topicConvergence|sourceBundleProjection|worldGroupSource|systemFeed2029|homeFeaturedPost2029|postSemanticDesign2029|writerPersonal2029|measurementFamilies2029|module|razielViewMode2029|siteLinkRegistry|PersonalSaveButton2029|gpuCapability)$/;
  for (const c of chunk.values()) if (opens.test(c.name)) take(c.fileName, false);
  const later = new Set([...chunk.values()].filter(c => !near.has(c.fileName)).flatMap(c => c.moduleIds));
  // Small modules that import nothing travel together: they cannot change the order in which anything runs, and the preview holds 512 files at most.
  const small = new Set([...near].map(n => chunk.get(n)).filter(c => !c.isEntry && !c.isDynamicEntry && !c.imports.length && c.moduleIds.length === 1 && /\/src\/(lib\/|components\/heichal\/roomColours)/.test(c.moduleIds[0]) && c.code.length < 40000).flatMap(c => c.moduleIds));
  // So do the short parts of the Hall, which the review opens one after another.
  const hall = new Set([...near].map(n => chunk.get(n)).filter(c => !c.isEntry && c.code.length < 30000 && c.moduleIds.every(id => /\/src\/components\/heichal\//.test(id) && !small.has(id))).flatMap(c => c.moduleIds));
  await run({ output: { codeSplitting: { includeDependenciesRecursively: false, groups: [{ name: "later", test: id => later.has(id) }, { name: "leaves", test: id => small.has(id) }, { name: "hall", test: id => hall.has(id) }, { name: "lenses", test: /books2029\/royal\/Royal(Sieve|Silence|TypeCase|Source|Molad|Scribe)2029\.jsx/ }] } } });
  // Only the public files the review names travel with it.
  const page = join(out, "scripts/royal-books/index.html"), walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  const html = readFileSync(page, "utf8").replace(/\s*<link rel="preconnect"[^>]*>/g, "").replace(/\s*(<noscript>)?<link href="https:\/\/fonts\.googleapis[^>]*>(<\/noscript>)?/g, "").replaceAll("../../", "./").replace(/(["'(])\/brand\//g, "$1./brand/"); writeFileSync(join(out, "index.html"), html); rmSync(join(out, "scripts"), { recursive: true });
  // The sky of the frame is an address kept in a custom property, and the browser reads it from the page that uses it, not from the style file.
  for (const file of walk(join(out, "assets")).filter(f => f.endsWith(".css"))) { const css = readFileSync(file, "utf8"); if (css.includes("--sky:url(../")) writeFileSync(file, css.replaceAll("--sky:url(../", "--sky:url(./")); }
  const files = walk(out).filter(f => /\.(js|css|html)$/.test(f)), names = new Set(["book-data/ahavat-torah.census.json", "book-data/ahavat-torah.torah-words.txt", "book-data/royal-library.index.json", "book-data/royal-library.lines.json", "royal337/soul.webp", "royal337/soul-tall.webp", "royal337/hall.webp", "royal337/hall-tall.webp", ...readdirSync(join(root, "public/book-data")).filter(f => f.startsWith("royal-lines.")).map(f => `book-data/${f}`)]);
  for (const file of files) for (const [, name] of readFileSync(file, "utf8").matchAll(/((?:fonts|book-data|legal|brand\/2029(?:\/source-logos)?)\/[\w.-]+\.(?:woff2|ttf|webp|png|jpg|svg))/g)) names.add(name);
  for (const name of names) if (!name.includes("app-icon") && existsSync(join(root, "public", name))) { mkdirSync(dirname(join(out, name)), { recursive: true }); cpSync(join(root, "public", name), join(out, name)); }
  // The laboratories of the Hall, as the public site derives them; here their pictures stand beside the document.
  for (const [name, bytes] of publicLabDocument(readFileSync(join(root, "public/royal337/heichal-v20.html"), "utf8"))) { mkdirSync(dirname(join(out, name)), { recursive: true }); writeFileSync(join(out, name), name === PUBLIC_LAB_PATH ? bytes.toString().replaceAll("/royal337/lab/", "lab/") : bytes); }
  // What every page of the book and the library reads, as the site serves it: the words of the parts and the counted preparation.
  cpSync(join(root, "public/book-data/ahavat-torah"), join(out, "book-data/ahavat-torah"), { recursive: true }); cpSync(join(root, "public/book-data/books.preparation.json"), join(out, "book-data/books.preparation.json"));
  // The other texts the laboratory of discovery opens.
  cpSync(join(root, "public/book-data/methods"), join(out, "book-data/methods"), { recursive: true });
  // The scans travel eight to a pack, with one list that says where each page is.
  if (process.argv[3]) {
    const from = resolve(process.argv[3]), list = {}, books = {}; mkdirSync(join(out, "leaves"));
    for (const f of readdirSync(from)) { const [, slug, page] = f.match(/^(.+)-(\d+)\.webp$/) || []; if (slug) (books[slug] ??= []).push(Number(page)); }
    for (const [slug, pages] of Object.entries(books)) { pages.sort((a, b) => a - b); for (let i = 0; i < pages.length; i += 8) { const name = `${slug}-${i / 8 + 1}.json`, pack = {}; for (const page of pages.slice(i, i + 8)) { pack[page] = readFileSync(join(from, `${slug}-${page}.webp`)).toString("base64"); (list[slug] ??= {})[page] = name; } writeFileSync(join(out, "leaves", name), JSON.stringify(pack)); } }
    writeFileSync(join(out, "leaves", "list.json"), JSON.stringify(list));
  }
  if (process.argv[4]) cpSync(resolve(process.argv[4]), join(out, "shots"), { recursive: true });
  const all = walk(out); console.log(`${all.length} files, ${(all.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(1)} MB in ${out}`);
}
