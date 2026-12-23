// Owner preview of the guidance layer (337): the real 2029 app plus src/components/guide2029/previewEntry.jsx.
// Not used by any product build. `GUIDE_STATIC=1` builds a self-contained hash-routed copy for a static host.
import { cpSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import base from "../vite.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const staticBuild = process.env.GUIDE_STATIC === "1";
const compareDir = resolve(root, "docs/reviews/royal-knowledge-guidance-337-20261223/compare");

const guidePreview = {
  name: "guide-preview",
  enforce: "pre",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url.startsWith("/compare/")) req.url = "/@fs" + resolve(compareDir, req.url.slice("/compare/".length).split("?")[0]);
      else if (req.headers.accept?.includes("text/html") && !/\.[a-z0-9]+$/i.test(req.url.split("?")[0]) && !req.url.startsWith("/@")) req.url = "/2029.html";
      next();
    });
  },
  transformIndexHtml: {
    order: "pre",
    handler(html) {
      const entry = html.replace("/src/main2029.jsx", "/src/components/guide2029/previewEntry.jsx");
      return staticBuild ? entry.replace("<head>", "<head>\n    <script>globalThis.__SOD_GUIDE_HASH__=true</script>") : entry;
    },
  },
  // Static hosts have no SPA rewrite: the app's BrowserRouter becomes a HashRouter for this build only.
  resolveId(source, importer) {
    if (staticBuild && source === "react-router-dom" && importer?.endsWith("/src/App2029.jsx")) return "\0guide-router";
    return null;
  },
  load(id) {
    if (id !== "\0guide-router") return null;
    return 'export * from "react-router-dom";\nexport { HashRouter as BrowserRouter } from "react-router-dom";';
  },
  writeBundle({ dir }) {
    if (staticBuild && dir && existsSync(compareDir)) cpSync(compareDir, resolve(dir, "compare"), { recursive: true });
  },
};

export default {
  ...base,
  root,
  base: staticBuild ? "./" : "/",
  server: { fs: { allow: [root] } },
  plugins: [guidePreview, ...base.plugins.filter(p => p?.name !== "royal-product-assets")],
  define: {
    ...base.define,
    // the public routes of the site (/number/:value, /reality …), as on the live domain
    "import.meta.env.VITE_PUBLIC_READING_RELEASE": JSON.stringify("public-reading-20261101"),
    "import.meta.env.VITE_ELS_UNIFIED_WORKSPACE": JSON.stringify("true"),
  },
  build: {
    ...base.build,
    outDir: process.env.GUIDE_OUT || resolve(root, "dist-guide-preview"), copyPublicDir: false, emptyOutDir: true,
    // The hosted copy is a handful of files: one script and one stylesheet instead of hundreds of lazy chunks.
    ...(staticBuild ? { cssCodeSplit: false, modulePreload: false, rollupOptions: { input: base.build.rollupOptions.input, output: { codeSplitting: false } } } : {}),
  },
};
