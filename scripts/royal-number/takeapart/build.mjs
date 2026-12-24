// Builds the take-apart examples into a folder that is served as it is. No database, no product route.
//   node scripts/royal-number/takeapart/build.mjs <outDir>
import { build } from "vite";
import { readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./", import.meta.url)), out = resolve(process.argv[2] || join(root, "../../../dist-takeapart"));
await build({ root, configFile: false, base: "./", publicDir: false, logLevel: "warn", build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = walk(out); console.log(`${files.length} files, ${(files.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(2)} MB in ${out}`);
