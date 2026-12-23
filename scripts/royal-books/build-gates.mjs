#!/usr/bin/env node
// The gates gallery, a study beside the product. It imports no product page and reads no database.
//   node scripts/royal-books/build-gates.mjs --serve [port]      node scripts/royal-books/build-gates.mjs <out> [<stills folder>]
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { build, createServer } from "vite";
const root = fileURLToPath(new URL("../../", import.meta.url)), page = resolve(root, "scripts/royal-books/gates.html"), shared = { root, configFile: false, plugins: [react()], logLevel: "error" };
if (process.argv[2] === "--serve") {
  const server = await createServer({ ...shared, server: { port: Number(process.argv[3]) || 5203, host: "127.0.0.1", strictPort: true } }); await server.listen(); console.log(`http://127.0.0.1:${server.config.server.port}/scripts/royal-books/gates.html`);
} else {
  const out = resolve(process.argv[2]); await build({ ...shared, base: "./", build: { outDir: out, emptyOutDir: true, copyPublicDir: false, assetsInlineLimit: 0, rollupOptions: { input: page } } });
  writeFileSync(join(out, "index.html"), readFileSync(join(out, "scripts/royal-books/gates.html"), "utf8").replaceAll("../../", "./")); rmSync(join(out, "scripts"), { recursive: true });
  for (const [, font] of readFileSync(join(out, "index.html"), "utf8").matchAll(/url\(\.\/(fonts\/[^)]+)\)/g)) cpSync(join(root, "public", font), join(out, font)); // the approved faces travel with the page; a missing one stops the build
  if (process.argv[3]) cpSync(resolve(process.argv[3]), join(out, "shots"), { recursive: true });
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])), all = walk(out); console.log(`${all.length} files, ${(all.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(1)} MB in ${out}`);
}
