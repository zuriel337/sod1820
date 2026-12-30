// Owner preview of the Royal Foundation library (337, package 16): the real 2029 app with one ordinary page (/start) replaced by the library.
// Not used by any product build. The output is self-contained and hash-routed, so it can sit on a static host.
//   npx vite build --config scripts/royal-foundation-preview.vite.config.mjs
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import base from "../vite.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// LIBRARY_ROOM=states builds the short page of the open choices instead of the whole library.
// LIBRARY_ROOM=trial opens the new page of plain elements (test/fixtures/royal-surface) as if it stood in src/pages; TRIAL_CONNECTED=yes lists its address as a page that is new in the palace.
const ROOM = process.env.LIBRARY_ROOM, TRIAL = /src\/pages\/(royalTrialPage2029\.(?:jsx|css))$/i;
const LIBRARY = ROOM === "trial" ? resolve(root, "src/pages/RoyalTrialPage2029.jsx") : resolve(root, `src/components/foundation2029/${{ states: "RoyalStates2029", material: "RoyalMaterial2029" }[ROOM] || "RoyalFoundationLibrary2029"}.jsx`);
// Named files only. The private lab documents in public/royal337 (*.html) are never part of it.
const ASSETS = ["royal337", "royal337/art", "royal337/art/essence", "brand/2029", "fonts"].flatMap(dir => readdirSync(resolve(root, "public", dir)).filter(name => /\.(webp|svg|png|woff2|ttf)$/.test(name)).map(name => `${dir}/${name}`));

// The owner's private copy adds pictures and links of the sessions' private design pages. They live outside the repository: LIBRARY_PRIVATE=<folder with media.json and pics/*.webp>.
const PRIVATE = process.env.LIBRARY_PRIVATE ? resolve(process.env.LIBRARY_PRIVATE) : null;
const media = PRIVATE && existsSync(resolve(PRIVATE, "media.json")) ? JSON.parse(readFileSync(resolve(PRIVATE, "media.json"), "utf8")) : { night: [], parts: {} };

// Pictures travel in a few packs (one for each group of parts), so a visitor to the preview loads only what is on screen.
const census = JSON.parse(readFileSync(resolve(root, "docs/reviews/royal-foundation-library-337-20261223/census.json"), "utf8"));
function packs() {
  const at = {}; for (const [room] of media.night) for (const size of ["d", "m"]) for (const look of ["today", "sapphire"]) at[`night-${room}-${look}-${size}`] = `night-${room}-${size}`;
  for (const item of census) { const own = media.parts[item.id]; for (const name of own ? [...own.today, ...own.alts.map(alt => alt.pic)] : []) if (name) at[name] ??= item.group; }
  for (const [id, views] of Object.entries(media.remnants || {})) for (const view of views) for (const name of [view.before, view.after]) if (name) at[name] = id.toLowerCase();
  return at;
}

const libraryPreview = {
  name: "royal-foundation-preview",
  enforce: "pre",
  transformIndexHtml: { order: "pre", handler: html => html.replace("/src/main2029.jsx", "/src/components/foundation2029/previewEntry.jsx") },
  resolveId(source, importer) {
    if (source === "virtual:library-private") return "\0library-private";
    if (ROOM === "trial" && source === "./royalTrialPage2029.css") return resolve(root, "src/pages/royalTrialPage2029.css");
    // The app inside the site's own palette provider, so the owner can switch the shared parts between today's Night surfaces and the proposal.
    if (source === "./App2029.jsx" && importer?.endsWith("/src/main2029.jsx")) return "\0library-app";
    if (!importer?.endsWith("/src/App2029.jsx")) return null;
    if (source === "./pages/Start2029Page.jsx") return LIBRARY;
    if (source === "react-router-dom") return "\0library-router";
    // The other rooms need the server. They stay out of the preview, so it holds the frame, its windows and the library only.
    return /^\.\/pages\/.*\.jsx$/.test(source) ? "\0library-other-room" : null;
  },
  transform(code, id) {
    if (ROOM === "trial" && process.env.TRIAL_CONNECTED === "yes" && id.endsWith("/src/lib/royalArtRooms2029.js")) return code.replace("pages: Object.freeze([])", 'pages: Object.freeze(["start"])');
  },
  load(id) {
    if (ROOM === "trial" && TRIAL.test(id)) return readFileSync(resolve(root, "test/fixtures/royal-surface", id.match(TRIAL)[1]), "utf8");
    if (id === "\0library-private") return `export const NIGHT_ROOMS = ${JSON.stringify(media.night)}; export const PART_MEDIA = ${JSON.stringify(media.parts)}; export const REMNANT_MEDIA = ${JSON.stringify(media.remnants || {})}; export const PACKS = ${JSON.stringify(packs())};`;
    if (id === "\0library-app") return `import { createElement } from "react";
      import App from ${JSON.stringify(resolve(root, "src/App2029.jsx"))};
      import { Palette2029Provider } from ${JSON.stringify(resolve(root, "src/lib/palette2029.js"))};
      import { useThemePreset } from ${JSON.stringify(resolve(root, "src/lib/themePreset2029.js"))};
      import { NIGHT_PROPOSAL, useNightProposal } from ${JSON.stringify(resolve(root, "src/components/foundation2029/nightProposal2029.js"))};
      export default function App2029() {
        const proposed = useNightProposal(), night = useThemePreset() === "dark";
        return createElement(Palette2029Provider, { value: proposed && night ? NIGHT_PROPOSAL : null }, createElement(App));
      }`;
    if (id === "\0library-router") return 'export * from "react-router-dom";\nexport { HashRouter as BrowserRouter } from "react-router-dom";';
    return id === "\0library-other-room" ? { code: "export default () => null;", syntheticNamedExports: true } : null;
  },
  writeBundle({ dir }) {
    const at = PRIVATE ? packs() : {}, out = {};
    for (const [name, pack] of Object.entries(at)) (out[pack] ??= {})[name] = readFileSync(resolve(PRIVATE, "pics", `${name}.webp`)).toString("base64");
    if (Object.keys(out).length) mkdirSync(resolve(dir, "pics"), { recursive: true });
    for (const [pack, files] of Object.entries(out)) writeFileSync(resolve(dir, "pics", `${pack}.json`), JSON.stringify(files));
    for (const file of ASSETS) { mkdirSync(dirname(resolve(dir, file)), { recursive: true }); copyFileSync(resolve(root, "public", file), resolve(dir, file)); }
    // A static host serves the folder at an unknown depth: the site's absolute asset addresses become relative ones.
    const relative = (text, prefix) => text.replace(/(["'(`])\/(royal337|brand|fonts)\//g, `$1${prefix}$2/`);
    for (const name of readdirSync(resolve(dir, "assets"))) {
      if (!/\.(js|css)$/.test(name)) continue;
      const file = resolve(dir, "assets", name);
      // An address the art kit writes into a custom property is read from a style sheet, so it stays whole.
      writeFileSync(file, relative(readFileSync(file, "utf8").replaceAll('url("/royal337/${', 'url("${new URL("royal337/",document.baseURI)}${'), name.endsWith(".css") ? "../" : "./"));
    }
    // The page's own head: a preview for the owner, never a page of the site. The fonts are the local ones, so no third party is contacted for them.
    const page = readFileSync(resolve(dir, "2029.html"), "utf8")
      .replace(/<title>[^<]*<\/title>/, '<title>ספריית הארמון · Royal Foundation</title>\n    <meta name="claude:search" content="ספריית העיצוב המשותפת של SOD1820: שפה אחת בחמישה חדרים, צבעים, סמלים, ביטוי ומספר, פעולות, רכיבים, חומרים, חלוניות, מעברים וחדרים" />')
      .replace('content="index, follow"', 'content="noindex, nofollow"')
      .replace(/<noscript><link href="https:\/\/fonts[^>]*><\/noscript>|<link [^>]*https:\/\/[^>]*>/g, "");
    writeFileSync(resolve(dir, "2029.html"), relative(page, "./"));
    renameSync(resolve(dir, "2029.html"), resolve(dir, "index.html"));
  },
};

export default {
  ...base,
  root,
  base: "./",
  plugins: [libraryPreview, ...base.plugins.filter(plugin => plugin?.name !== "royal-product-assets")],
  define: { ...base.define, "import.meta.env.VITE_PUBLIC_READING_RELEASE": JSON.stringify("public-reading-20261101"), "import.meta.env.VITE_ELS_UNIFIED_WORKSPACE": JSON.stringify("true") },
  build: {
    ...base.build, outDir: process.env.LIBRARY_OUT || resolve(root, "dist-royal-foundation"), copyPublicDir: false, emptyOutDir: true, manifest: false, target: "es2022",
    cssCodeSplit: false, modulePreload: false, rollupOptions: { input: base.build.rollupOptions.input, output: { codeSplitting: false } },
  },
};
