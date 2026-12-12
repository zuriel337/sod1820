// Render the existing audited ELS snapshots off-line using the application's canvas renderer.
// Usage: node scripts/render-els-saved-media.mjs REPORT OUT [ARCHIVE_BITMAPS]
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, relative, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createRequire } from "node:module";
import { matrixImageReceipt } from "../src/lib/elsMatrixImage.js";
import { nextFindingColor } from "../src/components/experience2029/elsFindingColors2029.js";
import { DESIGN_V2_PALETTES } from "../src/lib/paletteTokens2029.js";

const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("..", import.meta.url));
const [reportFile, destination, archive] = process.argv.slice(2);
if (!reportFile || !destination) throw new Error("REPORT and OUT are required");
const output = resolve(destination);
const outFromRoot = relative(root, output);
if (!outFromRoot.startsWith("../")) throw new Error("Output must be outside the repository");
const { rows, results } = JSON.parse(await readFile(reportFile, "utf8"));
const records = new Map(results.map(result => [result.id, result]));
const accepted = new Set(["recorded", "recovered"]);
const corpus = (await readFile(join(root, "tools/els/data/tk-letters.txt"), "utf8")).trim();
await mkdir(output, { recursive: true, mode: 0o700 });

function snapshot(row, proof) {
  const { preview, anchor } = proof ?? {};
  if (!preview || !accepted.has(anchor?.state) || !anchor.hit) return null;
  const { start, dir, skip, positions } = anchor.hit;
  const canon = value => String(value ?? "").replace(/[^א-ת]/gu, "").replace(/[ךםןףץ]/gu, letter => "כמנפצ"["ךםןףץ".indexOf(letter)]);
  const scope = row.scope === "tanakh" ? "tanakh" : "torah";
  const limit = scope === "torah" ? 304805 : corpus.length;
  const term = canon(row.search_term);
  if (positions.length !== term.length || !positions.every((idx, i) =>
    idx >= 0 && idx < limit && idx === start + i * dir * skip && canon(corpus[idx]) === term[i])) return null;
  const { axisWidth: S, r0, r1, c0, cw } = preview;
  const letters = preview.rows.map(({ chars }) => chars.padEnd(cw, " "));
  if (!letters.every((line, ri) => Array.from(line).every((letter, ci) => {
    const idx = (r0 + ri) * S + c0 + ci;
    return idx < 0 || idx >= limit ? letter === " " : canon(letter) === canon(corpus[idx]);
  }))) return null;
  const marks = positions.map(i => ({ i, type: "main" }));
  const sourceMarks = [];
  const savedFindings = row.positions?.findings ?? [];
  const assignedColors = [];
  const savedColors = savedFindings.map(finding => {
    const color = finding?.color || nextFindingColor(assignedColors, DESIGN_V2_PALETTES.dark);
    assignedColors.push({ color });
    return color;
  });
  for (const finding of proof.findings) {
    if (!["match", "source_match"].includes(finding.state)) continue;
    const saved = savedFindings[finding.termIndex];
    if (!Number.isInteger(finding.termIndex) || !saved || canon(saved.t ?? saved) !== canon(finding.term)) continue;
    const color = savedColors[finding.termIndex];
    const letters = canon(finding.term);
    if (finding.positions.length !== letters.length || !finding.positions.every((index, i) =>
      index >= 0 && index < limit && index === finding.start + i * finding.dir * finding.skip && canon(corpus[index]) === letters[i])) continue;
    const target = finding.state === "match" ? marks : sourceMarks;
    finding.positions.forEach(i => target.push({ i, type: finding.state === "match" ? "finding" : "source", color }));
  }
  // An intersection retains its axis mark, just as in the matrix projection.
  marks.sort((a, b) => Number(a.type === "main") - Number(b.type === "main"));
  const corpusId = scope === "torah" ? "0b022e8eef6f9c16" : "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b";
  return {
    status: "ok", scope, term, termRaw: row.search_term, displayTitle: row.title, authorName: row.author_name,
    verification: { state: "MATCH", corpus_id: corpusId },
    axis: { start, skip, hitId: `${skip}_${dir}_${start}`, direction: dir === 1 ? "fwd" : "back", length: positions.length },
    axisReading: row.positions?.axisReading,
    ui: { hideMain: row.positions?.hideMain === true },
    geometry: { mainCol: start % S },
    matrix: { S, r0, r1, c0, cw, rows: letters, marks, sourceMarks },
  };
}

const escapeHtml = value => String(value).replace(/[&<>"]/gu, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const labels = { opening: "פתיחה", mini: "כרטיס קטן", library: "ספרייה", share: "שיתוף" };
function catalogPage(items, section) {
  const heading = section === "public" ? "תמונות הצפנים הציבוריים" : "תמונות הצפנים הפרטיים";
  const cards = items.map(({ title, source, files }) => `<article>
    <h2>${escapeHtml(title)}</h2>
    ${files.library ? `<img alt="מטריצה" loading="lazy" src="${files.library.path}">` : "<p>ממתין לאימות המופע</p>"}
    ${source === "archive" ? "<p>תמונה שמורה מהארכיון</p>" : ""}
    <div>${Object.entries(files).map(([key, file]) => `<a href="${file.path}">${labels[key]}</a>`).join(" ")}</div>
    </article>`).join("");
  return `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading}</title>
    <style>body{margin:1rem;font:1rem system-ui;background:#17120e;color:#fff4d8}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1rem}article{padding:1rem;border:1px solid #80633e;border-radius:.6rem}img{width:100%;height:240px;object-fit:contain}h2{font-size:1.1rem}a{color:#f4d27d;margin-inline-end:.6em}</style>
    <h1>${heading}</h1><main>${cards}</main></html>`;
}

const server = await createServer({ root, configFile: false, server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
    headless: true, args: ["--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.route("**/els-media-workbench", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>ELS</title>" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/els-media-workbench`);
  await page.evaluate(async () => {
    window.mediaRenderer = await import("/src/components/experience2029/elsMatrixCard2029.js");
    window.focusPoster = (await import("/src/components/experience2029/elsSavedPosterFocus2029.js")).focusSavedElsPoster;
    const fonts = [
      new FontFace("Rubik", 'url("/fonts/Rubik-Hebrew.woff2")', { weight: "100 900", unicodeRange: "U+0590-05FF" }),
      new FontFace("Rubik", 'url("/fonts/Rubik-Latin.woff2")', { weight: "100 900", unicodeRange: "U+0000-00FF, U+2000-206F" }),
      new FontFace("Noto Sans Hebrew", 'url("/fonts/NotoSansHebrew-Bold.woff2")', { weight: "700" }),
    ];
    for (const font of await Promise.all(fonts.map(font => font.load()))) document.fonts.add(font);
    window.lockup = new Image();
    window.lockup.src = "/brand/2029/canonical-lockup-384.webp";
    await window.lockup.decode();
  });
  const manifest = [];
  for (const row of rows) {
    if (!/^[a-f0-9-]{36}$/u.test(row.id)) throw new Error("Invalid saved record id");
    const section = row.visibility === "public" && row.status === "published" ? "public" : "private";
    const state = snapshot(row, records.get(row.id));
    let bitmap = null;
    if (!state && archive && row.has_image) {
      try { bitmap = (await readFile(join(archive, `${row.id}.image`))).toString("base64"); } catch { /* no eligible archived media */ }
    }
    const entry = { id: row.id, title: row.title || row.search_term, section, source: state ? records.get(row.id).anchor.state : bitmap ? "archive" : "unavailable", files: {} };
    entry.matrixImage = { status: "not_created" };
    if (state || bitmap) {
      const rendered = await page.evaluate(async ({ state, bitmap, title, skip }) => {
        const { projectElsMatrixCard, drawElsMatrixCard, encodeMatrixPreview } = window.mediaRenderer;
        let card = projectElsMatrixCard(state, "dark", { publication: true });
        if (!card && bitmap) {
          const image = new Image();
          const original = "data:image/png;base64," + bitmap;
          image.src = await window.focusPoster(original).catch(() => null) || original;
          await image.decode();
          card = { title, skip, bitmap: image };
        }
        const master = document.createElement("canvas");
        if (!drawElsMatrixCard(master, card, null, "opening")) return { files: {} };
        const inline = state ? encodeMatrixPreview(master) : null;
        const files = Object.fromEntries(["opening", "mini", "library", "share"].flatMap(format => {
          const canvas = document.createElement("canvas");
          if (!drawElsMatrixCard(canvas, { ...card, bitmap: master }, window.lockup, format)) return [];
          const ext = format === "share" ? "png" : "webp";
          return [[format, { ext, width: canvas.width, height: canvas.height, data: canvas.toDataURL("image/" + ext, 0.87).split(",")[1] }]];
        }));
        return { files, inline };
      }, { state, bitmap, title: entry.title, skip: row.skip_distance });
      // Private delivery only. The existing archive is a fallback, never a new verified asset.
      if (state) entry.matrixImage = matrixImageReceipt(rendered);
      for (const [format, { data, ext, width, height }] of Object.entries(rendered.files)) {
        const folder = join(output, section, format);
        await mkdir(folder, { recursive: true, mode: 0o700 });
        const name = `${row.id}.${ext}`;
        const bytes = Buffer.from(data, "base64");
        await writeFile(join(folder, name), bytes, { mode: 0o600 });
        entry.files[format] = { path: `${format}/${name}`, width, height, bytes: bytes.length };
      }
    }
    manifest.push(entry);
  }
  for (const section of ["public", "private"]) {
    const items = manifest.filter(item => item.section === section);
    await mkdir(join(output, section), { recursive: true, mode: 0o700 });
    await writeFile(join(output, section, "index.json"), JSON.stringify(items, null, 2), { mode: 0o600 });
    await writeFile(join(output, section, "index.html"), catalogPage(items, section), { mode: 0o600 });
    console.log(section, items.length, items.filter(item => Object.keys(item.files).length === 4).length);
  }
} finally {
  await browser?.close();
  await server.close();
}
