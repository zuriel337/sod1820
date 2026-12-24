// Builds the lab into a folder that is served as it is: the page, its chunks, the fonts and the two files of the Torah room. No database, no product route.
//   node scripts/royal-number/build.mjs <outDir>
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { cpSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./", import.meta.url)), repo = resolve(root, "../.."), out = resolve(process.argv[2] || join(repo, "dist-royal-number"));
await build({ root, configFile: false, base: "./", publicDir: false, plugins: [react()], logLevel: "warn", build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0 } });
mkdirSync(join(out, "book-data"), { recursive: true });
for (const file of ["ahavat-torah.census.json", "ahavat-torah.torah-words.txt"]) cpSync(join(repo, "public/book-data", file), join(out, "book-data", file));
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = walk(out); console.log(`${files.length} files, ${(files.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(2)} MB in ${out}`);
