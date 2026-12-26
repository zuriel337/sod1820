// Disposable, static, guest-only build of the Royal Community gateway preview (337, ZURIEL 24.12.2026: protected, reachable from a phone, existing
// preview infrastructure, no shared-setting change). Same admission as preview-community-337: exact branch, Preview target only, exact SHA, the
// review project, an SSO-protected host. No production artifact, API handlers or shared configuration.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { PUBLIC_READING_PROFILE_ID } from "../src/lib/publicReadingRelease2029.js";
import { buildPublicReadingWorker, publicReadingBootstrap, PUBLIC_READING_READ_RPCS } from "../public-reading-deploy/transport.js";
const REVIEW_PROJECT_ID = "prj_43q7k7QFAcWnin1tcBjce5xOi7Cq";
import { SUPABASE_ANON } from "../src/lib/supabase.js";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const sha = git("rev-parse", "HEAD");
const env = process.env;
const branch = "claude/remez-preview-337-1798336000";
if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV) {
  const status = git("status", "--porcelain", "--untracked-files=no");
  const materialized = status === " M vercel.json" && isDeepStrictEqual(
    JSON.parse(git("show", sha + ":preview-community-gateway-337/vercel.json")), JSON.parse(readFileSync("vercel.json","utf8")));
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview" || env.VERCEL_TARGET_ENV !== "preview"
    || env.VERCEL_PROJECT_ID !== REVIEW_PROJECT_ID || env.VERCEL_GIT_COMMIT_REF !== branch
    || env.VERCEL_GIT_COMMIT_SHA !== sha || process.argv[2] !== sha || !/^dpl_[a-zA-Z0-9]+$/.test(env.VERCEL_DEPLOYMENT_ID)
    || !/^sod1820-[a-z0-9]+-sod1820-s-projects\.vercel\.app$/.test(env.VERCEL_URL)
    || (status && !materialized)) throw Error("unrecognized preview source or environment");
} else if (git("branch","--show-current") !== branch || process.argv[2] !== "--local") throw Error("local review only");
console.log("Kehilat HaRemez · private review", sha);
for (const script of ["test-legacy-retired", "test-one-tree-content-contract"]) {
  execFileSync(process.execPath, ["scripts/" + script + ".mjs"], { stdio: "inherit" });
}
const { build } = await import("vite");
await build({ define: {
  "import.meta.env.ROYAL_GROUP_REVIEW": "false",
  __OR_GEULA_CHAT_STORY_REVIEW__: "false",
  __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "false",
  "import.meta.env.VITE_PUBLIC_READING_RELEASE": JSON.stringify(PUBLIC_READING_PROFILE_ID),
  ...Object.fromEntries(["INTEGRATED_PREVIEW","UNLOCKED_2029_PREVIEW","FUNCTIONAL_UNIFIED_PREVIEW","KINGDOM_PREVIEW",
    "BOOK_PUBLICATION_REVIEW_PREVIEW","PUBLIC_FRAME_PREVIEW","PUBLIC_FOUNDATION_PREVIEW"]
    .map(k => ["import.meta.env.VITE_" + k, '"false"'])),
  // The owner-review gate (publicLaunch2029.js OWNER_REVIEW), through its own documented switches: an isolated, read-only, guest-only build whose ONE host
  // is this deployment's own SSO-protected host (VERCEL_URL, already validated above). Without these three the acceptance tour (?view=tour) and the royal
  // alternatives (?view=royal) are compiled out and the address opens the real community. No shared setting, no URL parameter opts a product build in.
  "import.meta.env.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW": '"true"',
  "import.meta.env.VITE_ROYAL_HERE_REVIEW": '"owner-only"',
  "import.meta.env.VITE_ROYAL_REVIEW_HOST": JSON.stringify(env.VERCEL_URL || ""),
  "import.meta.env.VITE_GA_ID": '""',
  // קהילת הרמז (337, 26.12.2026): the preview-only scope of the chat component (?scope=remez) and the switch between the two communities. Only this isolated review build has it.
  "import.meta.env.VITE_REMEZ_PREVIEW": '"true"',
}, build: { outDir:"dist", emptyOutDir:true, manifest:true } });
execFileSync(process.execPath, ["scripts/test-2029-shell-budget.mjs","--profile","public-reading","--dist","dist"], {stdio:"inherit"});
const out = "preview-community-gateway-337/dist/";
mkdirSync(out, {recursive:true});
for (const dir of ["assets","brand","fonts","2029","community-avatars","authors","backgrounds","logo.png","favicon.ico","cosmos-bg.svg"]) {
  if (existsSync("dist/"+dir)) cpSync("dist/"+dir, out+dir, {recursive:true});
}
const html = readFileSync("dist/2029.html", "utf8");
const entry = html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
if (!entry) throw Error("missing 2029 entry");
writeFileSync(out+"2029.html", html.replace(entry[0], () => publicReadingBootstrap(entry[1], sha))
  .replace('content="index, follow"', 'content="noindex, nofollow, noarchive"')
  .replace("</head>", '<meta name="community-review-source" content="'+sha+'"></head>'));
// Restrict even otherwise permitted auth, telemetry and mutation requests on this static review host.
// Every allowed request still passes through the canonical worker and server checks.
function readOnly(event) {
  const {method,url} = event.request;
  const path = new URL(url);
  const name = path.pathname.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)$/)?.[1];
  if (["HEAD","GET"].includes(method)) return;
  if (method === "POST" && path.origin === "https://linswmnnkjxvweumprav.supabase.co" && previewReads.has(name)) return;
  event.stopImmediatePropagation();
  event.respondWith(new Response(null, {status:403}));
}
const reads = [...PUBLIC_READING_READ_RPCS, "community_feed_page", "community_feed_page_v2", "community_message_context",
  "community_replies_page", "community_search", "community_reply_counts","community_thread_updates"];
writeFileSync(out+"sw.js", "const previewReads = new Set("+JSON.stringify(reads)+");\nself.addEventListener('fetch',"+readOnly.toString()+");\n"
  + buildPublicReadingWorker(sha,{anonKey:SUPABASE_ANON}));
