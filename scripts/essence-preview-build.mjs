// PREVIEW BRANCH ONLY, never merged: the protected preview, then the parts page beside it (medallions, the journey button, the waiting).
import { execFileSync } from "node:child_process";
const run = (args, env = {}) => execFileSync(process.execPath, args, { stdio: "inherit", env: { ...process.env, VITE_AUTH_VERIFIED_PREVIEW_ORIGINS: "[]", VITE_ROYAL_FOUNDATION_PREVIEW: "true", ...env } });
run(["scripts/build-public-reading-production.mjs", "--protected-review", `--review-source=${process.argv[2]}`]);
run(["node_modules/vite/bin/vite.js", "build", "--config", "scripts/royal-foundation-preview.vite.config.mjs", "--outDir", "public-reading-deploy/dist/essence-parts", "--emptyOutDir"], { LIBRARY_ROOM: "material" });
