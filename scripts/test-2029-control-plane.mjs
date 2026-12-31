import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hardenPassiveMediaHtml } from "../src/lib/mediaEgressGuard.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const app = read("src/App2029.jsx");
const page = read("src/pages/ControlPlane2029Page.jsx");
const visits = read("src/lib/visits.js");
const workflow = read(".github/workflows/2029-isolation-gate.yml");
const vercel = JSON.parse(read("vercel.json"));
const frame = read("src/components/experience2029/SystemFrame2029.jsx");
const egressMigration = read("supabase/migrations/20260928113000_egress_hardening_monitoring_v1.sql");
const videoThumb = read("src/lib/videoThumb.js");
const post2029 = read("src/pages/Post2029Page.jsx");

assert.match(app, /ControlPlane2029Page/);
assert.match(app, /path="\/2029\/control"/);
assert.match(app, /pathname\.startsWith\("\/2029\/control"\).*return undefined/s,
  "internal Control Plane must not enter public product analytics");

assert.match(page, /useAuth\(\)/);
assert.match(page, /if \(authLoading\) return <main role="status"/,
  "Control Plane must wait for account verification before rendering operational data");
assert.match(page, /if \(!isAdmin \|\| !principal\) return <Navigate replace to="\/2029" \/>/,
  "Control Plane must require both verified admin and principal");
assert.match(page, /\["health", getSystemHealth\]/);
assert.match(page, /Promise\.allSettled\(reads\.map\(async \(\[kind, read\]\)/);
assert.match(page, /const value = await read\(\)/);
assert.match(page, /if \(!principal \|\| !isAdmin\) return;/);
assert.match(page, /scope\.current\.principal === principal && scope\.current\.isAdmin/);
assert.match(page, /getOperationalTraceList\(7, 100\)/);
assert.match(page, /getOperationalTrace\(selectedId\)/);
assert.match(page, /detail\.data\?\.rollup/);
assert.match(page, /detail\.data\?\.spans/);
assert.doesNotMatch(page, /\.from\(["']op_trace_/,
  "UI must consume canonical admin RPCs, not trace tables directly");

assert.match(visits, /rpc\("admin_op_trace_list_v1"/);
assert.match(visits, /rpc\("admin_op_trace_v1"/);
assert.match(visits, /Math\.max\(1, Math\.min\(Number\(days\).*90/s);
assert.match(visits, /Math\.max\(1, Math\.min\(Number\(limit\).*500/s);

assert.match(workflow, /Native 2029 Control Plane trace drill-down acceptance/);
const controlRewrite = (vercel.rewrites || []).filter(row => row.source === "/2029/control" && row.destination === "/2029.html");
assert.equal(controlRewrite.length, 1, "internal Control Plane must have one isolated 2029 document rewrite");
const controlHeaders = (vercel.headers || []).find(row => row.source === "/2029/control")?.headers || [];
assert.ok(controlHeaders.some(row => row.key === "X-Robots-Tag" && /noindex/.test(row.value)), "internal Control Plane must stay noindex");
assert.equal(frame.includes("/2029/control"), false, "internal Control Plane must not enter public 2029 navigation");
assert.doesNotMatch(page, /create table|create or replace function|new WebSocket|localStorage/,
  "Control Plane projection must not invent a store/runtime owner");

// EGRESS_HARDENING_MONITORING_V1 — same Control Plane / health owners, honest measurement axes.
assert.match(page, /data-experience-capability="storage-egress-health"/);
assert.match(page, /OBSERVED = bytes שנראו ב־Storage logs/);
assert.match(page, /Provider Cached Egress/);
assert.match(page, /storage_egress_observed_basis/);
assert.match(page, /supabase_cached_egress_basis/);
assert.match(page, /supabase_egress_historical_exact/);
assert.match(page, /EXACT_BILLING_HISTORY/);
assert.match(page, /Duplicate candidates/);
assert.match(page, /dedupe\.classification/);
assert.match(page, /אין מחיקה אוטומטית/);
assert.match(egressMigration, /create or replace function public\.admin_system_health\(\)/i);
assert.match(egressMigration, /create or replace function public\.fn_health_watch\(\)/i);
assert.match(egressMigration, /'storage_egress_observed_basis', 'OBSERVED_STORAGE_LOGS'/);
assert.match(egressMigration, /'supabase_egress_historical_exact_basis', 'EXACT_BILLING_HISTORY'/);
assert.match(egressMigration, /'dedupe_latest'/);
assert.match(egressMigration, /infra_media_dedupe_snapshot:%/);
assert.match(egressMigration, /'supabase_cached_egress_basis', 'UNKNOWN'/);
assert.match(egressMigration, /'warn_hour_bytes', 100 \* 1024 \* 1024/);
assert.match(egressMigration, /'critical_hour_bytes', 500 \* 1024 \* 1024/);
assert.match(egressMigration, /'warn_24h_bytes', 2::bigint \* 1024 \* 1024 \* 1024/);
assert.match(egressMigration, /'critical_24h_bytes', 5::bigint \* 1024 \* 1024 \* 1024/);
assert.match(egressMigration, /topic = '🚨 ניטור Egress\/Storage \(אוטומטי\)'/);
assert.match(egressMigration, /status = 'sensor_stale'/);
assert.ok(!/create table/i.test(egressMigration), "egress monitoring must reuse analytics_cache, not create a parallel ledger");
assert.ok(!/api\/sitemap\.js|video:content_loc|setVideoGalleryJsonLd|setPostVideoJsonLd|setOrGeulaVideosJsonLd/i.test(egressMigration), "egress monitoring must not seize the parallel SEO implementation scope");

assert.match(videoThumb, /retired: true/);
assert.equal(videoThumb.includes('document.createElement("video")'), false, "thumbnail compatibility module must never create hidden video");
assert.equal(videoThumb.includes('preload = "auto"'), false, "thumbnail compatibility module must never preload video");

// Raw post HTML keeps play capability but removes passive network intent.
const hardened = hardenPassiveMediaHtml(
  '<video autoplay preload="auto" src="https://example.invalid/a.mp4"><source src="https://example.invalid/a.mp4"></video>' +
  '<audio autoplay src="https://example.invalid/a.mp3"></audio>'
);
assert.match(hardened, /<video[^>]*preload="none"[^>]*data-sod-egress-guard="passive"/i);
assert.match(hardened, /<audio[^>]*preload="none"[^>]*data-sod-egress-guard="passive"/i);
assert.equal(/\sautoplay(?:\s|=|>)/i.test(hardened), false);
assert.equal(/preload="auto"/i.test(hardened), false);
// The contained authored projection is hardened before the actual HTML sink.
// Behavioral no-fetch and explicit-play coverage lives in the built browser test
// home-loading-admission-2029.browser.mjs; this guard verifies the wiring too.
// The page and the first document share ONE article pipeline (postArticlePipeline2029.js, OLD_POST_ARTICLE_FIRST 16.11.2026).
const articlePipeline = readFileSync(new URL("../src/lib/research/postArticlePipeline2029.js", import.meta.url), "utf8");
assert.match(articlePipeline, /import \{ hardenPassiveMediaHtml \} from "\.\.\/mediaEgressGuard\.js"/);
// the passive HTML is ALWAYS hardened first; the prototype layer only annotates the already hardened HTML
// (the smaller-image step runs last, on the hardened and annotated HTML: it only adds srcset/sizes/loading to the Post's own images)
// (29.11.2026: the Post's video images, the same on the page and in the first document, are applied inside postReadingHtml2029; the order is unchanged)
assert.match(articlePipeline, /const hardened = hardenPassiveMediaHtml\(postReadingHtml2029\(projectedContent \|\| "", \{ videoPosters \}\)\);\s*return postArticleImages2029\(annotate \? annotatePostSource\(hardened, \{ postId, voice \}\) : hardened, \{ cover, facts \}\);/);
// facts: the real widths of the originals that the first document was built with (only copies smaller than the original; 16.11.2026)
// (3.12.2026: the reality-map series alone gets the shared live-unit presentation after the same pipeline, in the display copy only; every other Post returns `arranged` unchanged)
// (29.12.2026: the site's own marked addition to a Post goes through the same pipeline, so it is hardened with the source)
assert.match(post2029, /const passiveSourceHtml = useMemo\(\(\) => \{[^}]*const html = postArticleSourceHtml2029\(state\.projection\?\.post\?\.content \|\| "", \{ postId: state\.projection\?\.post\?\.id, voice: postVoice, annotate: protoOn, cover: state\.projection\?\.post\?\.image_url \|\| "", facts: imageFacts, videoPosters, systemAddition: state\.projection\?\.post\?\.ai_addition \}\);\s*const arranged = mapReadingLayout \? \(readingPostId === mapLeadId \? electionsUnitTimelineHtml2029\(html\) : bennettUnitTimelineHtml2029\(html\)\) : html;[^;]*;?\s*(?:\/\/[^\n]*\n\s*)*return protoOn && realityMap\.active \? realityMapLiveUnitsHtml2029\(arranged\) : arranged;/);
// the sink renders that HTML, except when it adopted the first document's nodes, which are exactly that HTML (documentArticleBodyMatches)
// (23.12.2026: the royal gate shows the lead video beside the title, so the page writes that one hardened HTML in two pieces; both pieces come from it and from nothing else)
const postCore = readFileSync(new URL("../src/lib/research/postArticleCore2029.js", import.meta.url), "utf8");
assert.match(post2029, /const opening = useMemo\(\(\) => [^\n]*? \? takeLeadVideo2029\(passiveSourceHtml\) : \{ lead: "", body: passiveSourceHtml \},/);
assert.match(postCore, /export function takeLeadVideo2029\(html\) \{[^]*?template\.innerHTML = html;[^]*?const lead = block\.outerHTML; block\.remove\(\);\s*return \{ lead, body: template\.innerHTML \};\s*\}/);
assert.match(post2029, /\{\.\.\.\(documentArticle \? \{\} : \{ dangerouslySetInnerHTML: \{ __html: opening\.body \} \}\)\}/);
assert.match(post2029, /<GatePlayer2029 html=\{opening\.lead\} \/>/);
assert.equal(post2029.match(/<GatePlayer2029\b/g).length, 1);
assert.match(post2029, /documentArticleBodyMatches\(node\.querySelector\('\[data-ssr-body="true"\]'\), opening\.body\)/);
assert.deepEqual(post2029.match(/__html: ?[^ }]+/g).map((sink) => sink.replace(/ /g, "")).sort(), ["__html:html", "__html:opening.body"]);



console.log("2029-control-plane-trace: PASS");
