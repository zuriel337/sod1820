// SHARED DESIGN REFERENCE (Design V2 §12.1.3, journal task DESIGN_REFERENCE_337). Not a library and not a gate: it pins the
// files of the existing Royal Foundation by hash, keeps one capture of each reference room, and measures a candidate against them.
//
//   node scripts/design-reference-2029.mjs                      --check: my tree holds the same files as the reference (every agent, before BEFORE)
//   node scripts/design-reference-2029.mjs --measure <page.html[#screen]|localhost url> [--room cipher] [--out dir]
//                                                              the screen that opens: boxes without a role, which reference art a single-file page carries, side by side
//   node scripts/design-reference-2029.mjs --capture            release manager: recapture the rooms from public-reading-deploy/dist (build it first)
//   node scripts/design-reference-2029.mjs --write              release manager: rewrite the hashes after a release or an approval
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const home = resolve(root, "docs/design-reference"), shots = resolve(home, "shots"), manifestFile = resolve(home, "manifest.json");
const sha = data => createHash("sha256").update(data).digest("hex");
const tracked = (...paths) => execFileSync("git", ["ls-files", "-z", "--", ...paths], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean).sort();

// What "the same library" means, by path. Pictures only under public/: no lab document is ever part of the reference.
const GROUPS = {
  rules: () => tracked("SOD1820_DESIGN_CONTRACT_V2.md", "docs/agent-workflows/royal-design.md"),
  shell: () => tracked("src/components/experience2029").filter(p => /\/(sod2029|royal2029|royalShell2029)\.css$|\/(Sod2029Shell|SystemFrame2029|RoyalShellBar2029)\.jsx$|\/(systemFrame2029[^/]*|discoveryTicker2029)\.css$/.test(p)),
  components: () => tracked("src/components/foundation2029", "src/components/royalRoom2029", "src/components/experience2029", "src/lib")
    .filter(p => /foundation2029\/|royalRoom2029\/|experience2029\/[Rr]oyal[^/]*\.(jsx|js|css)$|src\/lib\/(royal[^/]*|paletteTokens2029)\.js$/.test(p)),
  art: () => tracked("public/royal337", "public/brand/2029", "public/fonts").filter(p => /\.(webp|png|jpe?g|svg|woff2|ttf)$/i.test(p)),
};
const current = () => Object.fromEntries(Object.entries(GROUPS).map(([name, list]) => [name, Object.fromEntries(list().map(p => [p, sha(readFileSync(resolve(root, p)))]))]));
const readManifest = () => JSON.parse(readFileSync(manifestFile, "utf8"));
const referenceId = () => sha(readFileSync(manifestFile)).slice(0, 12);

// Raziel has no capture: in the palace shell its button says "in construction" for every role, so there is no screen to pin.
const ROOMS = { home: "/", hall: "/heichal", number: "/number/358", cipher: "/code" };
const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desk: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };
// The same rule as the design gate (a painted, rounded, lined or raised block that is not a control and names no role), read from the drawn page.
const countBoxes = () => {
  const found = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("header, nav, footer, dialog") || el.matches("button,input,select,textarea,summary,label,a,option,td,th,svg *,canvas,img,video,[data-box],[data-art],[role=button],[role=tab],[role=gridcell]")) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 60 || r.height < 30 || s.visibility === "hidden") continue;
    const fill = s.backgroundImage !== "none" || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor), radius = parseFloat(s.borderTopLeftRadius);
    const line = parseFloat(s.borderTopWidth) > 0 && !/rgba\(0, 0, 0, 0\)/.test(s.borderTopColor);
    if (fill && radius >= 6 && radius < 100 && (line || s.boxShadow !== "none")) found.push(el.tagName.toLowerCase() + [...el.classList].slice(0, 2).map(c => "." + c).join(""));
  }
  return found;
};
const settle = async page => {
  await page.waitForTimeout(5000);
  await page.waitForFunction(() => !document.body.innerText.includes("פותח את המטריצה"), null, { timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(1500);
};
const frameBoxes = async page => (await Promise.all(page.frames().map(f => f.evaluate(countBoxes).catch(() => [])))).flat();

async function capture() {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const { startFixture, dist } = await import("../test/helpers/authBrowserFixture.mjs");
  if (!existsSync(resolve(dist, "tzofen.html"))) throw new Error("build public-reading-deploy first: node scripts/build-public-reading-production.mjs");
  // The switches as they stand on the live site; every other read is empty, so the captures show layout and art, not content.
  const flags = [{ key: "lock_els", enabled: false, mode: "all", message: "" }, { key: "lock_raziel_site", enabled: true, mode: "all", message: "" }, { key: "lock_heichal", enabled: false, mode: "all", message: "" }];
  const fixture = await startFixture({ deploymentCsp: true, supabase: async ({ url }) => (url.pathname === "/rest/v1/site_flags" ? { body: flags } : null) });
  const browser = await chromium.launch({ args: fixture.chromiumArgs, env: fixture.browserEnv });
  const rooms = {};
  mkdirSync(shots, { recursive: true });
  try {
    for (const [room, path] of Object.entries(ROOMS)) for (const [size, options] of Object.entries(SIZES)) {
      const context = await browser.newContext({ ...options, ignoreHTTPSErrors: true, locale: "he-IL", reducedMotion: "reduce" });
      // The engine page and its data are plain files of the build; the fixture serves only the app's own folders.
      await context.route("https://sod1820.co.il/**", route => {
        const u = new URL(route.request().url()), file = resolve(dist, "." + decodeURIComponent(u.pathname));
        return /\.[a-z0-9]+$/i.test(u.pathname) && u.pathname !== "/sw.js" && file.startsWith(dist + "/") && existsSync(file) ? route.fulfill({ path: file }) : route.continue();
      });
      const page = await context.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto("https://sod1820.co.il" + path, { waitUntil: "domcontentloaded" });
      await settle(page);
      await page.screenshot({ path: resolve(shots, `${room}-${size}.jpg`), type: "jpeg", quality: 72 });
      const found = await frameBoxes(page);
      (rooms[room] ||= { path })[size] = { shot: `shots/${room}-${size}.jpg`, boxesWithoutRole: found.length };
      console.log(room, size, "boxes without a role:", found.length, errors.length ? `page errors: ${errors[0].slice(0, 120)}` : "");
      await context.close();
    }
  } finally { await browser.close(); await fixture.close(); }
  return rooms;
}

// A candidate page (for example a private preview in one HTML file). Nothing leaves this machine: only the file itself is loaded.
async function measure(target, room, out) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const [file, ...screen] = target.split("#"), local = existsSync(file);
  const manifest = readManifest(), address = local ? pathToFileURL(resolve(file)).href + (screen.length ? "#" + screen.join("#") : "") : target;
  if (!local && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(target)) throw new Error("give a local HTML file or a localhost address");
  mkdirSync(out, { recursive: true });
  const known = new Map(Object.entries(manifest.files.art).map(([path, hash]) => [hash, path]));
  const art = { reference: new Set(), other: new Set() };
  if (local && statSync(resolve(file)).isFile()) for (const [, body] of readFileSync(resolve(file), "utf8").matchAll(/data:(?:image|font)\/[a-z0-9+.-]+;base64,([A-Za-z0-9+/=]{200,})/g)) {
    const hash = sha(Buffer.from(body, "base64"));
    if (known.has(hash)) art.reference.add(known.get(hash)); else art.other.add(hash.slice(0, 12));
  }
  const browser = await chromium.launch();
  const report = { reference: referenceId(), target: local ? sha(readFileSync(resolve(file))).slice(0, 12) + (screen.length ? "#" + screen.join("#") : "") : target, room, sizes: {}, art: { fromReference: [...art.reference].sort(), notInReference: art.other.size } };
  try {
    for (const [size, options] of Object.entries(SIZES)) {
      const context = await browser.newContext({ ...options, locale: "he-IL", reducedMotion: "reduce" });
      await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, route => route.abort());
      const page = await context.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(address, { waitUntil: "domcontentloaded" });
      await settle(page);
      const shot = await page.screenshot({ type: "jpeg", quality: 80 });
      const found = await frameBoxes(page), counts = {};
      for (const name of found) counts[name] = (counts[name] || 0) + 1;
      const was = manifest.rooms[room]?.[size];
      report.sizes[size] = { boxesWithoutRole: found.length, reference: was?.boxesWithoutRole ?? null, top: Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12), pageErrors: errors.length };
      writeFileSync(resolve(out, `candidate-${size}.jpg`), shot);
      if (was) {   // one picture: the reference on the right, the candidate on the left
        const pair = [readFileSync(resolve(home, was.shot)), shot].map(b => `<img style="width:${options.viewport.width}px" src="data:image/jpeg;base64,${b.toString("base64")}">`);
        const sheet = await browser.newPage({ viewport: { width: options.viewport.width * 2 + 48, height: options.viewport.height + 48 } });
        await sheet.setContent(`<body style="margin:0;background:#777;font:16px sans-serif" dir="rtl"><div style="display:flex;gap:16px;padding:16px 16px 0"><b style="width:${options.viewport.width}px">ייחוס</b><b>מועמד</b></div><div style="display:flex;gap:16px;padding:8px 16px;align-items:flex-start">${pair.join("")}</div></body>`);
        await sheet.screenshot({ path: resolve(out, `side-by-side-${size}.jpg`), type: "jpeg", quality: 82 });
        await sheet.close();
      }
      await context.close();
    }
  } finally { await browser.close(); }
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
}

const args = process.argv.slice(2), value = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
if (args.includes("--measure")) await measure(value("--measure"), value("--room", "cipher"), resolve(value("--out", "design-measure")));
else if (args.includes("--write") || args.includes("--capture")) {
  const old = existsSync(manifestFile) ? readManifest() : {};
  const rooms = args.includes("--capture") ? await capture() : old.rooms || {};
  const main = execFileSync("git", ["rev-parse", "origin/main"], { cwd: root, encoding: "utf8" }).trim();
  mkdirSync(home, { recursive: true });
  writeFileSync(manifestFile, JSON.stringify({ version: 2, main, live: value("--live", old.live || null), rooms, files: current() }, null, 2) + "\n");
  console.log("reference", referenceId(), "written");
} else {
  const manifest = readManifest(), now = current(), drift = [];
  for (const group of Object.keys(GROUPS)) for (const path of new Set([...Object.keys(manifest.files[group] || {}), ...Object.keys(now[group])])) {
    if (manifest.files[group]?.[path] !== now[group][path]) drift.push(`${group} · ${path} · ${!now[group][path] ? "missing here" : !manifest.files[group]?.[path] ? "not in the reference" : "differs"}`);
  }
  console.log(`reference ${referenceId()} · main ${manifest.main.slice(0, 10)} · ${Object.entries(manifest.files).map(([g, f]) => `${g} ${Object.keys(f).length}`).join(" · ")}`);
  if (drift.length) { console.log(`${drift.length} files differ from the reference:\n  ` + drift.slice(0, 40).join("\n  ")); process.exitCode = 1; }
  else console.log("same library, same art, same rules");
}
