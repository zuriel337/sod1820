import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { productionApp2029Source } from "./helpers/public-preview-route-scope.mjs";
import {
  isKnownSingleSegmentRoute,
  isSingleSegmentRoute,
  postSlugVariants,
} from "../route-legitimacy.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const app2029 = read("src/App2029.jsx");
const app = app2029; // Legacy is retired: the 2029 router is the only application router.
const middleware = read("middleware-core.js");
const migration = read("supabase/migrations/20260928103044_route_legitimacy_2029_v1.sql");
const notFound = read("src/pages/NotFound2029Page.jsx");
const vercel = JSON.parse(read("vercel.json"));
const closure = read("docs/2029-search-indexing-closure-map-v1.md");

// Every preserved historical lecture page (single-segment ones) must pass the Edge legitimacy check, in both encodings.
import { PUBLIC_HISTORICAL_LECTURE_PATHS } from "../src/lib/publicReadingRelease2029.js";
for (const href of PUBLIC_HISTORICAL_LECTURE_PATHS) {
  const path = href.replace(/\/+$/, "");
  if (path.slice(1).includes("/")) continue;
  assert.equal(isKnownSingleSegmentRoute(path), true, `historical lecture page missing from route legitimacy: ${path}`);
  assert.equal(isKnownSingleSegmentRoute(encodeURI(path)), true, `historical lecture page (encoded) missing from route legitimacy: ${path}`);
  assert.equal(isKnownSingleSegmentRoute(encodeURI(path).replace(/%[0-9A-F]{2}/g, m => m.toLowerCase())), true, `historical lecture page (lowercase encoding) missing: ${path}`);
}

// Native 2029 exact single-segment routes share the same Edge legitimacy owner.
const app2029Routes = [...productionApp2029Source(app2029).matchAll(/<Route\s+path="([^"]+)"/g)].map(m => m[1]);
const singleStatic2029 = app2029Routes.filter(p => {
  if (!p.startsWith("/")) return false;
  const rest = p.slice(1);
  return rest && !rest.includes("/") && !rest.includes(":") && !rest.includes("*");
});
for (const route of singleStatic2029) {
  assert.equal(isKnownSingleSegmentRoute(route), true, `known App2029 route missing from route legitimacy projection: ${route}`);
}

// Every exact single-segment Vercel redirect source and 2029 rewrite source that the Edge middleware can SEE must bypass slug
// validation. The list is derived from vercel.json (no hand-kept second list): the derived block must be current, and dotted
// sources (files such as /tzofen.html) are outside the middleware matcher, so they never need registration.
import { derivedSources, middlewareMatcher, middlewareSees, syncRouteLegitimacy } from "./helpers/route-legitimacy-sources.mjs";
const sync = syncRouteLegitimacy();
assert.equal(sync.upToDate, true, "route-legitimacy.js derived block is stale: run `npm run sync:route-legitimacy` and commit the result");
for (const route of derivedSources()) assert.equal(isKnownSingleSegmentRoute(route), true, `vercel.json source missing from route legitimacy: ${route}`);
const matcher = middlewareMatcher();
for (const file of ["/tzofen.html", "/heichal.html", "/sitemap.xml", "/robots.txt"]) assert.equal(middlewareSees(matcher, file), false, `${file} must be outside the Edge middleware matcher`);
for (const route of ["/posts", "/real-slug"]) assert.equal(middlewareSees(matcher, route), true, `${route} must be inside the Edge middleware matcher`);
for (const route of (vercel.redirects || []).map(r => r.source).filter(p => /^\/[^/(:*]+$/.test(p) && middlewareSees(matcher, p))) {
  assert.equal(isKnownSingleSegmentRoute(route), true, `known Vercel redirect missing: ${route}`);
}

// Every single-segment alias of the function-level continuation table (publicReadingContinuation) that the Edge middleware can SEE must also pass the
// legitimacy check; otherwise the middleware answers a real 404 before the alias is ever redirected. Measured live 15.11.2026: the documented alias
// `/WORLD` -> `/world` (3.11 reconciliation: exact_existing_route_alias) answered 404 because the allow-list is case-sensitive and did not know it.
// Dotted aliases (/book.html, /tzofen.html) are outside the middleware matcher and never need registration.
const releaseSource = read("src/lib/publicReadingRelease2029.js");
const aliasTable = releaseSource.slice(releaseSource.indexOf("let target = ({"), releaseSource.indexOf("})[path];"));
const aliasRoutes = [...aliasTable.matchAll(/"(\/[^"]*)"\s*:/g)].map(m => m[1]).filter(p => /^\/[^/]+$/.test(p) && middlewareSees(matcher, p));
assert.ok(aliasRoutes.length >= 25 && aliasRoutes.includes("/home-new"), "the continuation alias table is parsed");
for (const route of aliasRoutes) assert.equal(isKnownSingleSegmentRoute(route), true, `continuation alias missing from route legitimacy (the Edge would answer 404): ${route}`);

assert.equal(isSingleSegmentRoute("/real-slug"), true);
assert.equal(isSingleSegmentRoute("/codes/foo"), false);
assert.equal(isKnownSingleSegmentRoute("/definitely-not-a-static-route"), false);

const variants = postSlugVariants("/%D7%AA%D7%A9%D7%A4%D7%96");
assert.ok(variants.decoded.length > 0);
assert.ok(variants.encodedLower == null || variants.encodedLower === variants.encodedLower.toLowerCase());

// DB lookup is exact, indexed, public-read-safe and not SECURITY DEFINER.
assert.match(migration, /create index if not exists idx_posts_slug_route[\s\S]*on public\.posts \(slug\)/i);
assert.match(migration, /create or replace function public\.public_post_slug_exists/i);
assert.match(migration, /where p\.slug = btrim\(p_slug\)[\s\S]*p\.slug = btrim\(p_encoded_slug\)/i);
assert.doesNotMatch(migration, /security\s+definer/i);

// Edge check is bounded, cached, fail-open and returns a real 404 only on known false.
assert.match(middleware, /POST_ROUTE_CACHE_MS = 10 \* 60 \* 1000/);
assert.match(middleware, /POST_ROUTE_CACHE_MAX = 512/);
assert.match(middleware, /rpc\/public_post_slug_exists/);
assert.match(middleware, /if \(!r\.ok\) return null/);
assert.match(middleware, /if \(exists === false\) return routeNotFoundResponse\(\)/);
assert.match(middleware, /status: 404/);
assert.match(middleware, /x-sod-route': 'not-found'/);
assert.match(app2029, /path="\/post\/:slug"/);
assert.match(app2029, /path="\/video\/:assetId"/);
assert.match(middleware, /const post2029 = path\.match\(\/\^\\\/post\\\/\(\[\^\/\]\+\)\\\/\?\$\//);
assert.match(middleware, /publicPostSlugExists\('\/' \+ post2029\[1\], \{ fresh: docChanged \}\)/);
// Post document freshness (17.11.2026): a Post changed in the last 20 minutes is looked up again, never answered from this instance's memory.
assert.match(middleware, /const exists = await publicPostSlugExists\(path, \{ fresh: docChanged \}\);/);
assert.match(middleware, /if \(!fresh && cached && now - cached\.at < POST_ROUTE_CACHE_MS\) return cached\.exists;/);
assert.match(middleware, /const video2029 = path\.match\(\/\^\\\/video\\\/\(\[\^\/\]\+\)\\\/\?\$\//);
assert.match(middleware, /!\/\^\[0-9a-f\]\{32\}\$\/i\.test\(video2029\[1\]\)/);

// 16.11.2026: the edge lookup is for crawlers only (cheap cacheable 404 without a function invocation), bounded and fail-open. A browser's Post
// document gets its 404/503 from the public document handler, which reads the same exact post (public-reading-production-artifact.test.mjs).
assert.match(middleware, /export function edgePostLookupRequired\(kind\) \{\s*return kind === 'goodbot' \|\| kind === 'ai';\s*\}/);
assert.match(middleware, /const postLookup = edgePostLookupRequired\(kind\);/);
assert.match(middleware, /if \(postLookup && isSingleSegmentRoute\(path\) && !isKnownSingleSegmentRoute\(path\)\)/);
assert.match(middleware, /if \(postLookup && post2029\)/);
assert.match(middleware, /POST_ROUTE_LOOKUP_TIMEOUT_MS = 800;/);
assert.match(middleware, /signal: AbortSignal\.timeout\(POST_ROUTE_LOOKUP_TIMEOUT_MS\)/);

// Security/country policy must run before route legitimacy, so this slice changes routing only.
const quarantinePos = middleware.indexOf("Smart Quarantine 2029");
const routePos = middleware.indexOf("Route legitimacy runs only after security/quarantine decisions");
assert.ok(quarantinePos >= 0 && routePos > quarantinePos, "route legitimacy must run after quarantine policy");

// SPA wildcard no longer soft-redirects home; it is noindex.
assert.match(app, /<Route path="\*" element=\{<PublicServices2029Page kind="not-found" \/>\} \/>/);
assert.doesNotMatch(app, /<Route path="\*" element=\{<Navigate to="\/" replace \/>\} \/>/);
assert.match(notFound, /noindex: true/);
assert.match(notFound, /404 · \{SITE_NAME\}/);

// Closure doc stays honest about residual dynamic-route false IDs.
assert.match(closure, /LIVE_VERIFY/);
assert.match(closure, /RESIDUAL/);
assert.match(closure, /fail-open/);

console.log("route-legitimacy-2029: PASS");
