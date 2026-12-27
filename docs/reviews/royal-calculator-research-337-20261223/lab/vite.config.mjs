// Offline preview only. Not a product entry: nothing in src/ or in the release build imports this folder.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root: here, base: "./", plugins: [react()], publicDir: false,
  server: { fs: { allow: [fileURLToPath(new URL("../../../../", import.meta.url))] } },
  build: { outDir: process.env.LAB_OUT || "dist", emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
