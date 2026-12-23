// Owner preview of the Royal Foundation library (337, package 16): the real 2029 app with one ordinary page (/start) replaced by the library.
// Not used by any product build. The output is self-contained and hash-routed, so it can sit on a static host.
//   npx vite build --config scripts/royal-foundation-preview.vite.config.mjs
import { copyFileSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import base from "../vite.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIBRARY = resolve(root, "src/components/foundation2029/RoyalFoundationLibrary2029.jsx");
// Named files only. The private lab documents in public/royal337 (*.html) are never part of it.
const ASSETS = ["royal337", "brand/2029", "fonts"].flatMap(dir => readdirSync(resolve(root, "public", dir)).filter(name => /\.(webp|svg|png|woff2|ttf)$/.test(name)).map(name => `${dir}/${name}`));

const libraryPreview = {
  name: "royal-foundation-preview",
  enforce: "pre",
  transformIndexHtml: { order: "pre", handler: html => html.replace("/src/main2029.jsx", "/src/components/foundation2029/previewEntry.jsx") },
  resolveId(source, importer) {
    // The app inside the site's own palette provider, so the owner can switch the shared parts between today's Night surfaces and the proposal.
    if (source === "./App2029.jsx" && importer?.endsWith("/src/main2029.jsx")) return "\0library-app";
    if (!importer?.endsWith("/src/App2029.jsx")) return null;
    if (source === "./pages/Start2029Page.jsx") return LIBRARY;
    if (source === "react-router-dom") return "\0library-router";
    // The other rooms need the server. They stay out of the preview, so it holds the frame, its windows and the library only.
    return /^\.\/pages\/.*\.jsx$/.test(source) ? "\0library-other-room" : null;
  },
  load(id) {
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
    for (const file of ASSETS) { mkdirSync(dirname(resolve(dir, file)), { recursive: true }); copyFileSync(resolve(root, "public", file), resolve(dir, file)); }
    // A static host serves the folder at an unknown depth: the site's absolute asset addresses become relative ones.
    const relative = (text, prefix) => text.replace(/(["'(`])\/(royal337|brand|fonts)\//g, `$1${prefix}$2/`);
    for (const name of readdirSync(resolve(dir, "assets"))) {
      if (!/\.(js|css)$/.test(name)) continue;
      const file = resolve(dir, "assets", name); writeFileSync(file, relative(readFileSync(file, "utf8"), name.endsWith(".css") ? "../" : "./"));
    }
    // The page's own head: a preview for the owner, never a page of the site. The fonts are the local ones, so no third party is contacted for them.
    const page = readFileSync(resolve(dir, "2029.html"), "utf8")
      .replace(/<title>[^<]*<\/title>/, '<title>ספריית הארמון · Royal Foundation</title>\n    <meta name="claude:search" content="ספריית העיצוב המשותפת של SOD1820: צבעים, סמלים, אבני חן, פעולות, רכיבים, חומרים, חלוניות, מעברים וחדרים" />')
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
