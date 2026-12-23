#!/usr/bin/env node
// Owner preview of the guidance layer (337) as a self-contained folder for a private static host.
// 1) builds the real 2029 app + guidance layer (scripts/guide-preview.vite.config.mjs, hash routes)
// 2) walks it once as a visitor and records the PUBLIC reads it made (anon key only, writes are blocked)
// 3) replays them from data.json, with the public images and files it loaded copied beside the page
// Usage: node scripts/build-guide-preview-2029.mjs <out-dir>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(process.argv[2] || join(root, "dist-guide-preview"));
const REMOTE = "https://linswmnnkjxvweumprav.supabase.co";
const publicDir = join(root, "public");

rmSync(out, { recursive: true, force: true });
execFileSync("npx", ["vite", "build", "-c", "scripts/guide-preview.vite.config.mjs", "--logLevel", "error"], {
  cwd: root, stdio: "inherit", env: { ...process.env, GUIDE_STATIC: "1", GUIDE_OUT: out },
});

// ── relative paths: the host serves the page from a sub-path ──
const PUBLIC_TOPS = readdirSync(publicDir);
const topPattern = new RegExp(`(["'\`(=]\\s*)/(${PUBLIC_TOPS.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (statSync(join(publicDir, n)).isDirectory() ? "/" : "(?![\\w-])")).join("|")})`, "g");
const rewrite = (file, up = "") => writeFileSync(file, readFileSync(file, "utf8").replace(topPattern, (_, lead, name) => `${lead}${up}${name}`));
const assets = join(out, "assets");
for (const name of readdirSync(assets)) {
  if (name.endsWith(".js")) rewrite(join(assets, name));           // resolved against the page
  if (name.endsWith(".css")) rewrite(join(assets, name), "../");   // resolved against the stylesheet
}
const htmlFile = join(out, "2029.html");
rewrite(htmlFile);

// ── local server ──
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon", ".mp4": "video/mp4", ".mp3": "audio/mpeg" };
const used = new Set();
const server = createServer((req, res) => {
  const path = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "2029.html";
  let file = join(out, path);
  if (!existsSync(file) && existsSync(join(publicDir, path)) && statSync(join(publicDir, path)).isFile()) {
    used.add(path);
    file = join(publicDir, path);
  }
  if (!file.startsWith(out) && !file.startsWith(publicDir)) { res.writeHead(403); return res.end(); }
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise(done => server.listen(0, done));
const origin = `http://localhost:${server.address().port}`;

// ── recording walk ──
const READS = /\/rest\/v1\/rpc\/(get_|list_|search_|count_|public_|fn_|site_counts|popular_|resolve_|read_|posts_by_number_strict|is_number_indexable|world_group_source_arrivals_v2|number_neighbors|lang_links_list|gematria_method_trace|gematria_api|convergence_meter)/;
const sha = text => createHash("sha1").update(text).digest("hex").slice(0, 12);
const keyOf = (method, url, body) => {
  const u = new URL(url);
  u.searchParams.sort();
  return `${method} ${u.pathname}${u.search} ${body ? sha(body) : ""}`;
};
const data = {};
const media = {};
const refused = new Set();
const { chromium } = require("playwright");
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "he-IL" });

const saveMedia = async (route, url) => {
  const response = await route.fetch().catch(() => null);
  if (!response || !response.ok()) return route.abort();
  const body = await response.body();
  const type = response.headers()["content-type"] || "";
  const ext = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/avif": ".avif", "image/gif": ".gif", "image/svg+xml": ".svg" }[type.split(";")[0]];
  if (ext && body.length < 1_500_000) {
    const name = `media/${sha(url)}${ext}`;
    mkdirSync(join(out, "media"), { recursive: true });
    writeFileSync(join(out, name), body);
    media[url] = name;
  }
  return route.fulfill({ response, body });
};

await context.route(`${REMOTE}/**`, async route => {
  const request = route.request();
  const method = request.method();
  const url = request.url();
  if (method === "OPTIONS") return route.continue();
  if (url.includes("/storage/v1/")) return method === "GET" ? saveMedia(route, url) : route.abort();
  const read = (url.includes("/rest/v1/") && (method === "GET" || method === "HEAD")) || (method === "POST" && READS.test(url));
  if (!read) { refused.add(`${method} ${new URL(url).pathname}`); return route.fulfill({ status: 403, contentType: "application/json", body: '{"message":"read-only preview"}' }); }
  const response = await route.fetch().catch(() => null);
  if (!response) return route.abort();
  const body = await response.body();
  if (response.ok() && body.length < 1_200_000) {
    const headers = response.headers();
    data[keyOf(method, url, request.postData())] = { s: response.status(), t: headers["content-type"] || "application/json", r: headers["content-range"] || "", b: body.toString("utf8") };
  }
  return route.fulfill({ response, body });
});
await context.route(/^https:\/\/(?!linswmnnkjxvweumprav)[^/]+\/.*\.(png|jpe?g|webp|gif)(\?.*)?$/i, route => saveMedia(route, route.request().url()));
await context.route(/google-analytics|googletagmanager|clarity\.ms|facebook\.net|doubleclick|googlesyndication/, route => route.abort());

const knowledge = readFileSync(join(root, "src/lib/guide2029/knowledge.js"), "utf8");
const linked = [...knowledge.matchAll(/["'](\/[^"'\s]{1,90})["']/g)].map(m => m[1]).filter(p => !PUBLIC_TOPS.includes(p.slice(1).split("/")[0]));
const paths = [...new Set([
  "/2029", "/start", ...Array.from({ length: 8 }, (_, i) => `/start?door=book&leaf=${i + 1}`),
  "/start?door=raziel", "/start?door=map", "/start?door=old",
  "/2029/calculator", "/2029/calculator?q=אלף", "/community/calculator?q=שלום",
  ...[1820, 26, 70, 111, 358, 611, 376].map(n => `/number/${n}`),
  "/codes", "/codes/תורה-50", "/code?mode=classic", "/books", "/book/ahavat-torah", "/world", "/heichal", "/reality", "/findings",
  ...linked,
])];
const page = await context.newPage();
// lazy strips keep some thumbnails off screen: ask for every public image the page holds, so it is recorded too
const keepImages = async () => {
  const wanted = await page.evaluate(remote => [...document.images].map(i => i.getAttribute("src") || "").filter(u => u.startsWith(remote + "/storage/")), REMOTE).catch(() => []);
  const missing = [...new Set(wanted)].filter(u => !media[u]);
  if (missing.length) await page.evaluate(urls => Promise.all(urls.map(u => new Promise(done => { const im = new Image(); im.onload = im.onerror = done; im.src = u; setTimeout(done, 8000); }))), missing).catch(() => {});
};
let n = 0;
for (const path of paths) {
  n += 1;
  await page.goto(`${origin}/2029.html#${path}`, { waitUntil: "load", timeout: 60000 }).catch(() => {});
  await page.reload({ waitUntil: "load" }).catch(() => {});
  await page.waitForTimeout(3500);
  for (let step = 1; step <= 4; step += 1) {
    await page.evaluate(k => window.scrollTo(0, (document.body.scrollHeight * k) / 4), step).catch(() => {});
    await page.waitForTimeout(500);
  }
  await keepImages();
  process.stdout.write(`\r${n}/${paths.length} `);
}
// the calculator as the lesson uses it
await page.goto(`${origin}/2029.html#/2029/calculator`).catch(() => {});
await page.reload().catch(() => {});
await page.waitForTimeout(5000);
for (const word of ["אלף", "פלא", "שלום", "אהבה"]) {
  await page.fill("#calculator-pro-input", word).catch(() => {});
  await page.waitForTimeout(2500);
}
await browser.close();
server.close();

// ── replay ──
const loose = key => key.replace(/ [0-9a-f]{12}$/, "").replace(/\?.*$/, "");
writeFileSync(join(out, "data.json"), JSON.stringify({ exact: data, media }));
for (const path of used) {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  cpSync(join(publicDir, path), join(out, path));
}
const shim = `(()=>{
  const REMOTE=${JSON.stringify(REMOTE)};
  globalThis.__SOD_GUIDE_HASH__=true;
  const nativeFetch=window.fetch.bind(window);
  const store=nativeFetch("data.json").then(r=>r.json()).catch(()=>({exact:{},media:{}}));
  const sha=async t=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1",new TextEncoder().encode(t)))).map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,12);
  const loose=k=>k.replace(/ [0-9a-f]{12}$/,"").replace(/\\?.*$/,"").trim();
  window.fetch=async(input,init)=>{
    const req=input instanceof Request?input:null;
    const url=new URL(req?req.url:String(input),location.href);
    if(url.origin!==REMOTE) return nativeFetch(input,init);
    const method=(init?.method||req?.method||"GET").toUpperCase();
    const body=typeof init?.body==="string"?init.body:req?await req.clone().text():"";
    url.searchParams.sort();
    const {exact}=await store;
    const key=method+" "+url.pathname+url.search+" "+(body?await sha(body):"");
    // the same request, or the same list with a different moment in its filter; a lookup of another item stays empty
    const near=method==="GET"||method==="HEAD"?Object.keys(exact).find(k=>loose(k)===loose(key)&&!/[?&](slug|id|value|number|key)=eq\\./.test(url.search)):null;
    const hit=exact[key]||(near&&exact[near]);
    if(hit) return new Response(method==="HEAD"?null:hit.b,{status:hit.s===206?200:hit.s,headers:{"content-type":hit.t,"content-range":hit.r}});
    if(url.pathname.startsWith("/rest/v1/rpc/")) return new Response("null",{status:200,headers:{"content-type":"application/json"}});
    if(url.pathname.startsWith("/rest/v1/")&&(method==="GET"||method==="HEAD")){
      const single=/vnd\\.pgrst\\.object/.test(new Headers(init?.headers||req?.headers).get("accept")||"");
      return new Response(single?'{"code":"PGRST116","message":"not in preview"}':"[]",{status:single?406:200,headers:{"content-type":"application/json","content-range":"*/0"}});
    }
    return new Response('{"message":"הפריוויו לקריאה בלבד"}',{status:403,headers:{"content-type":"application/json"}});
  };
  const swap=(el,map)=>{for(const a of ["src","href","poster"]){const v=el.getAttribute?.(a);if(v&&map[v])el.setAttribute(a,map[v]);}
    const set=el.getAttribute?.("srcset");if(set&&set.includes("://")){const first=set.trim().split(/\\s+/)[0];if(map[first]){el.removeAttribute("srcset");el.setAttribute("src",map[first]);}else{const s=el.getAttribute("src");if(s&&!s.includes("://"))el.removeAttribute("srcset");}}};
  store.then(({media})=>{
    const apply=root=>{if(root.nodeType!==1)return;swap(root,media);root.querySelectorAll?.("img,source,video,link[rel=preload]").forEach(e=>swap(e,media));};
    new MutationObserver(list=>list.forEach(m=>m.type==="attributes"?swap(m.target,media):m.addedNodes.forEach(apply))).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","srcset","poster"]});
    apply(document.documentElement);
  });
})();`;
writeFileSync(join(out, "preview-shim.js"), shim);

// The host adds its own <head>, so the page is a plain document with the app's styles and script.
const html = readFileSync(htmlFile, "utf8");
const headTags = [...html.matchAll(/<(link[^>]+rel="stylesheet"[^>]*|style[^>]*>[\s\S]*?<\/style)>/g)].map(m => m[0]);
const inline = [...html.matchAll(/<script(?![^>]*src)(?![^>]*application\/ld)[^>]*>[\s\S]*?<\/script>/g)].map(m => m[0]);
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)[1];
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, "");
writeFileSync(join(out, "index.html"), `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>סוד 1820 · שערי הידע וההדרכה</title>
<meta name="claude:search" content="SOD1820 royal knowledge and guidance preview כאן מתחילים מה זה הדרכה רזיאל">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<script src="preview-shim.js"></script>
${inline.join("\n")}
${headTags.join("\n")}
<script type="module" src="${entry.replace(/^\.\//, "")}"></script>
</head>
<body>
${body}
</body>
</html>
`);
rmSync(htmlFile);

const files = [];
const list = dir => readdirSync(join(out, dir), { withFileTypes: true }).forEach(e => e.isDirectory() ? list(join(dir, e.name)) : files.push(join(dir, e.name)));
list("");
const bytes = files.reduce((sum, f) => sum + statSync(join(out, f)).size, 0);
console.log(`\n${out}: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MiB, ${Object.keys(data).length} recorded reads, ${Object.keys(media).length} images`);
console.log("refused writes:", [...refused].join(", ") || "none");
