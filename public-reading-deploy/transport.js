import { verifyReadingAdmin, verifyReadingPrincipal, isPublicNameReadingBody, isPublicNumberReadingBody } from "./admin-request.js";
import { readingPersonalResponse } from "./personal-request.js";
import { interceptOpeningMail } from "../preview-deploy/opening-mail-transport.js";
import { interceptPublicReadingAdminAuth } from "../preview-deploy/admin-readonly-auth.js";
import { PLACE_RULES, placeContributionDecision } from "../src/lib/community/placeContributionPolicy2029.js";
import { COMMUNITY_UPLOAD_POLICY } from "../src/lib/community/communityUploadPolicy.js";
import { publicMediaTimeRange, publicStorageMedia } from "../src/lib/mediaEgressGuard.js";
import { readingTelemetryPath, readingWebVitalBody, readingVisitBody, readingSearchBody, readingEngagementBody, readingActionSpec, readingActionBody, readingMeasurementPath, readingMeasurementBody } from "../src/lib/publicReadingTelemetry2029.js";
import { readingStorySpec } from "../src/lib/publicReadingStorySpec2029.js";
import { readingVideoSpec } from "../src/lib/publicReadingVideoSpec2029.js";
import { readingNavSpec } from "../src/lib/publicReadingNavSpec2029.js";
import { readingAppHealthSpec } from "../src/lib/publicReadingAppHealthSpec2029.js";
import { registerMeasurementFamilies2029 } from "../src/lib/measurementFamilies2029.js";
// Deployment transport for the existing public-reading profile. This is not
// an Auth/RLS policy: canonical public readers and server permissions still own
// which records are public. Explicit verified-admin actions retain the existing
// server policies; authentication itself starts no model, write or credit action.
export const PUBLIC_READING_READ_RPCS = Object.freeze([
  "research_pulse_2029",
  // "עולם הגילויים והתרומות" (ZURIEL 26.11.2026): two argument-less public readers over public material only (profiles gate credit and links on the server).
  "discovery_center_feed_v1", "discovery_center_stats_v1",
  "gematria_api", "fn_method_value", "fn_method_profile", "gematria_method_trace", "fn_zero_scale",
  "posts_by_number_strict", "fn_number_lookup", "fn_number_dossier", "fn_number_journey",
  "fn_verses_by_gematria", "lang_links_list", "number_neighbors", "fn_all_methods",
  "world_group_source_arrivals_v2", "rd_is_admin", "fn_list_family", "fn_name_protocol", "fn_cross_research",
  "is_number_indexable", "is_phrase_indexable",
  // Community reads the database already grants to anon/authenticated (ZURIEL, 8.11.2026):
  // tree-hint pins and the online-now list are public by design; this worker's own allowlist
  // had not caught up, so every caller without a verified admin token fell to the admin-only
  // fallback and was denied. community_tree_hint_set (admin marks a hint) stays off this list.
  // Only public staff account UUIDs, already granted to anon/authenticated by the
  // canonical database RPC. No role writes or private profile fields are exposed.
  "community_tree_hints_list", "community_tree_hints_by_number", "community_presence_online", "community_staff_user_ids_v1", "community_verified_user_ids_v1",
]);
export const PUBLIC_READING_GET_RPCS = Object.freeze([
  ...PUBLIC_READING_READ_RPCS, "writer_public_contributions_page_v1", "canonical_follow_subject",
  // The canonical writer reader (STABLE, granted to anon, public material only; profiles gate visibility on the server).
  "writer_public_material_v1",
]);
export const PUBLIC_READING_POLICY_ID = "public-reading-password-recovery-20261111";
export const COMMUNITY_PUBLIC_FIELDS = "id,parent_id,author_name,author_user_id,author_contributor_id,title,body,reactions,origin,created_at,edited_at,is_deleted,total_count";
// The feed page with each root's public reply count (ZURIEL 16.11.2026, Community layout shifts): community_feed_page_v2 is an invoker wrapper
// over community_feed_page and community_reply_counts, so it adds no new reach; it is admitted only with exactly these fields.
export const COMMUNITY_FEED_FIELDS = COMMUNITY_PUBLIC_FIELDS + ",reply_count";

// Kept as a function so Node VM tests execute precisely the emitted worker.
function installPublicReadingWorker(policy) {
  const authOrigin = "https://linswmnnkjxvweumprav.supabase.co";
  const reads = new Set(policy.reads);
  const getReads = new Set(policy.getReads);
  const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
  // GA4 transports: the regional/global analytics hosts, Google's collector and the consent/stats beacons gtag.js really sends
  // (docs/reviews/main-live-state-reconciliation-20261104/public-observability/real-sdk-offline-result.json).
  const isGoogleAnalyticsRequest = url => url.protocol === "https:" && (
    (url.hostname === "google-analytics.com" || url.hostname.endsWith(".google-analytics.com")
      || url.hostname === "analytics.google.com" || url.hostname.endsWith(".analytics.google.com")
      || url.hostname === "stats.g.doubleclick.net" || url.hostname === "www.googletagmanager.com")
    || url.hostname === "www.google.com" && /^\/(?:g\/|ccm\/|j\/)/.test(url.pathname));
  // Meta Pixel and Google AdSense transports (ZURIEL 11.11.2026: no blocking of measurement or monetisation on 2029). Exact HTTPS hosts the
  // real fbevents.js / adsbygoogle.js use (observed under the deployment CSP, docs/reviews/pixel-adsense-2029-20261111); the worker only
  // lets the browser send them, nothing is read or rewritten. Any other cross-origin write stays denied.
  const isMarketingRequest = url => url.protocol === "https:" && (
    url.hostname === "connect.facebook.net" || url.hostname === "facebook.com" || url.hostname.endsWith(".facebook.com") || url.hostname.endsWith(".facebook.net")
    || url.hostname === "googlesyndication.com" || url.hostname.endsWith(".googlesyndication.com")
    || url.hostname === "doubleclick.net" || url.hostname.endsWith(".doubleclick.net")
    || url.hostname.endsWith(".adtrafficquality.google") || url.hostname === "googleadservices.com" || url.hostname.endsWith(".googleadservices.com")
    || url.hostname === "adservice.google.com" || url.hostname === "adservice.google.co.il"
    || url.hostname === "fundingchoicesmessages.google.com"
    || url.hostname === "www.google.com" && /^\/(?:pagead\/|ads\/)/.test(url.pathname));
  const denied = () => new Response(JSON.stringify({ error: "public_reading_operation_denied" }), {
    status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  const plainObject = body => body && typeof body === "object" && !Array.isArray(body);
  const libraryConsent = value => plainObject(value) && Object.keys(value).join(",") === "central_library" && value.central_library === "v1";
  async function jsonBody(req) {
    const text = await req.clone().text();
    if (text.length > 65536) throw new Error("request_too_large");
    const body = JSON.parse(text);
    if (!plainObject(body)) throw new Error("invalid_body");
    return body;
  }
  const uuid = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  const readFetch = req => fetch(new Request(req, { cache: "no-store", credentials: "omit", redirect: "error" }));
  const metricDocuments = new Map();
  // story_2029 has its own count (at most 30 per window per 10 minutes) and never draws on the 60 shared by saves, calculations,
  // shares and the other action families (Traffic Intelligence v12, ZURIEL 24.11.2026). Same counter function, same intake.
  const actionWindows = new Map(), storyWindows = new Map();
  const measurementClient = async event => {
    if (!event.clientId || !["https://sod1820.co.il", "https://www.sod1820.co.il"].includes(self.location.origin)) return null;
    const client = await self.clients.get(event.clientId);
    if (!client || client.type !== "window") return null;
    const source = new URL(client.url);
    return source.origin === self.location.origin ? readingTelemetryPath(source.pathname) : null;
  };
  // A window of the public site, whatever address it was opened on. Client.url is the address the document was CREATED with;
  // it does not follow in-app navigation (history.pushState). Requiring a visit's or an action's route to equal it refused
  // every page view and action after an in-app move to another page family (found 13.11.2026), so those are bound to the
  // window and to a per-window budget instead. Hard-load Web Vitals keep measurementClient: their route IS the creation address.
  const publicSiteWindow = async event => {
    if (!event.clientId || !["https://sod1820.co.il", "https://www.sod1820.co.il"].includes(self.location.origin)) return false;
    const client = await self.clients.get(event.clientId);
    return Boolean(client && client.type === "window" && new URL(client.url).origin === self.location.origin);
  };
  const visitWindows = new Map(), searchWindows = new Map(), engagementWindows = new Map(), nameReadingWindows = new Map();
  const withinWindowBudget = (windows, clientId, limit) => {
    const now = Date.now();
    for (const [key, value] of windows) if (now - value.at > 600000) windows.delete(key);
    let record = windows.get(clientId);
    if (!record) {
      if (windows.size >= 500) return false;
      record = { at: now, count: 0 };
      windows.set(clientId, record);
    }
    return ++record.count <= limit;
  };
  // Existing Community contracts restored from the accepted working weekly
  // Preview. This admits only explicit authenticated Community operations;
  // the canonical RPCs retain authorship, moderation and ownership authority.
  const communityResponse = async req => {
    const url = new URL(req.url);
    const rpc = /^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/.exec(url.pathname)?.[1];
    const names = new Set(["add_contribution", "toggle_contribution_reaction", "contributors_claim_legacy", "community_message_actions_v1", "community_edit_message", "community_delete_message",
      // Presence heartbeat and guest-review moderation (ZURIEL, 8.11.2026): each DB function
      // already requires a real signed-in account (grant to authenticated, or self-checked
      // inside); missing from this worker's allowlist, both fell to the admin-only fallback.
      "community_presence_ping", "community_guest_unreviewed", "community_guest_review",
      // Guest-harassment management (ZURIEL 26.11.2026): staff-only RPCs that check community_can_moderate_guests() themselves (moderators who are not admins included).
      // The two permanent-block RPCs are deliberately NOT here: permanent blocks stay disabled and the transport never admits them.
      "community_guest_recent_v1", "community_net_blocks_list_v1", "community_guest_hide_v1", "community_guest_block_from_message_v1", "community_net_block_lift_v1"]);
    const upload = url.pathname.startsWith("/storage/v1/object/gallery/community/") && !safeMethods.has(req.method);
    const sso = url.pathname === "/functions/v1/openweb-sso";
    if (url.origin !== authOrigin || !names.has(rpc) && !upload && !sso) return null;
    if (req.method !== "POST" || url.search || req.signal.aborted) return denied();
    const parsed = names.has(rpc) ? await jsonBody(req) : null;
    const reaction = rpc === "toggle_contribution_reaction";
    // Guest like (unchanged from main; ZURIEL 7.12.2026: no hard block, listed as a guest): anonymous, repeatable, no identity.
    const repeatableLike = reaction && Object.keys(parsed).sort().join(",") === "p_emoji,p_id,p_visitor"
      && parsed.p_emoji === "👍" && parsed.p_visitor === "community-repeatable-like" && uuid(parsed.p_id);
    const namedLike = reaction && parsed.p_emoji === "👍"
      && ["community-registered-like:on", "community-registered-like:off"].includes(parsed.p_visitor);
    const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
    const registeredOnly = rpc === "add_contribution" || namedLike || (reaction && parsed.p_emoji === "👎");
    const uid = repeatableLike ? null : await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal, registeredOnly });
    if ((!repeatableLike && !uid) || req.signal.aborted) return denied();
    if (upload) {
      const path = /^\/storage\/v1\/object\/gallery\/community\/([0-9a-f-]{36})\/([0-9a-f-]{36})\.([a-z0-9]+)$/i.exec(url.pathname);
      if (!path || path[1] !== uid || !uuid(path[2]) || req.headers.get("x-upsert") !== "false"
        || !req.headers.get("Content-Type")?.startsWith("multipart/form-data;")) return denied();
      const form = await req.clone().formData();
      if ([...form.keys()].some(key => !["", "cacheControl"].includes(key)) || form.getAll("").length !== 1) return denied();
      const file = form.get(""), type = policy.communityUpload.types[file?.type?.toLowerCase()];
      if (!type || !type.extensions.includes(path[3].toLowerCase()) || !(file.size > 0)
        || file.size > (type.kind === "video" ? policy.communityUpload.videoMaxBytes : policy.communityUpload.fileMaxBytes)) return denied();
      return readFetch(req);
    }
    const body = parsed || await jsonBody(req), keys = Object.keys(body).sort().join(",");
    if (sso) return keys === "code_a" && typeof body.code_a === "string" && body.code_a.trim()
      && body.code_a.length <= 512 ? readFetch(req) : denied();
    if (rpc === "contributors_claim_legacy") return keys === "p_contributor_id" && uuid(body.p_contributor_id) ? readFetch(req) : denied();
    if (rpc === "community_message_actions_v1") return keys === "p_ids" && Array.isArray(body.p_ids)
      && body.p_ids.length <= 100 && body.p_ids.every(uuid) ? readFetch(req) : denied();
    if (rpc === "community_delete_message") return keys === "p_id" && uuid(body.p_id) ? readFetch(req) : denied();
    if (rpc === "community_edit_message") return keys === "p_body,p_id" && uuid(body.p_id)
      && typeof body.p_body === "string" && body.p_body.trim().length > 0
      && Array.from(body.p_body.trim()).length <= 6000 ? readFetch(req) : denied();
    if (rpc === "community_presence_ping") return keys === "" ? readFetch(req) : denied();
    if (rpc === "community_guest_unreviewed") return (keys === "" || keys === "p_ids")
      && (!("p_ids" in body) || body.p_ids === null || Array.isArray(body.p_ids) && body.p_ids.length <= 200 && body.p_ids.every(uuid))
      ? readFetch(req) : denied();
    if (rpc === "community_guest_review") return keys === "p_action,p_id" && uuid(body.p_id)
      && ["approve", "hide"].includes(body.p_action) ? readFetch(req) : denied();
    if (rpc === "community_guest_recent_v1") return keys === "p_limit" && Number.isInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 100 ? readFetch(req) : denied();
    if (rpc === "community_net_blocks_list_v1") return keys === "p_include_ended,p_limit" && typeof body.p_include_ended === "boolean"
      && Number.isInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 200 ? readFetch(req) : denied();
    if (rpc === "community_guest_hide_v1") return keys === "p_message_id,p_reason" && uuid(body.p_message_id) && typeof body.p_reason === "string" && Array.from(body.p_reason.trim()).length >= 10 && Array.from(body.p_reason.trim()).length <= 300 ? readFetch(req) : denied();
    if (rpc === "community_guest_block_from_message_v1") return keys === "p_duration,p_message_id,p_reason" && uuid(body.p_message_id)
      && ["h24", "d3", "d7"].includes(body.p_duration) && typeof body.p_reason === "string" && Array.from(body.p_reason.trim()).length >= 10 && Array.from(body.p_reason.trim()).length <= 300 ? readFetch(req) : denied();
    if (rpc === "community_net_block_lift_v1") return keys === "p_block_id,p_reason" && uuid(body.p_block_id) && typeof body.p_reason === "string" && Array.from(body.p_reason.trim()).length >= 10 && Array.from(body.p_reason.trim()).length <= 300 ? readFetch(req) : denied();
    let publicTarget = null;
    if (reaction) {
      if (keys !== "p_emoji,p_id,p_visitor" || !uuid(body.p_id) || (body.p_visitor !== null && !namedLike && !repeatableLike)
        || !["👍", "👎", "💡", "🔥", "🙏", "✨"].includes(body.p_emoji)) return denied();
      publicTarget = body.p_id;
    } else {
      // One shape table for every door (src/lib/community/placeContributionPolicy2029.js): the Community chat and a public post exactly as before, every other place only
      // when its PLACE_WRITE entry is open. Whether a place is public, a method registered or a picture the writer's own is decided by the database guard, not here.
      const decision = placeContributionDecision(body, uid, policy.placeRules);
      if (!decision.ok) return denied();
      publicTarget = body.p_parent_id;
      if (decision.route === "post") {
        // Only a verified PUBLIC post takes a comment: the same public-post boundary the readers use (not a draft, not the forum). Read with the publishable key.
        const key = policy.anonKey || req.headers.get("apikey") || "";
        const boundary = "(tags.is.null,tags.not.ov.{טיוטה,פורום})";
        const found = await fetch(authOrigin + "/rest/v1/posts?select=id&id=eq." + body.p_target_id + "&or=" + encodeURIComponent(boundary) + "&limit=2", {
          method: "GET", headers: { apikey: key, Authorization: "Bearer " + key }, cache: "no-store", credentials: "omit", redirect: "error", signal: req.signal });
        if (!found.ok) return new Response(JSON.stringify({ error: "public_post_unavailable" }), { status: 503 });
        const rows = await found.json();
        if (!Array.isArray(rows) || rows.length !== 1 || String(rows[0]?.id) !== body.p_target_id) return denied();
      }
    }
    if (publicTarget) {
      const context = await fetch(authOrigin + "/rest/v1/rpc/community_message_context?select=" + encodeURIComponent(policy.communityFields), {
        method: "POST", headers: { apikey: policy.anonKey || req.headers.get("apikey") || "", Authorization: "Bearer " + (policy.anonKey || req.headers.get("apikey") || ""), "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: publicTarget }), cache: "no-store", credentials: "omit", redirect: "error", signal: req.signal,
      });
      if (!context.ok) return new Response(JSON.stringify({ error: "public_reply_context_unavailable" }), { status: 503 });
      const chain = await context.json();
      if (!Array.isArray(chain) || !chain.some(row => row.id === publicTarget)) return denied();
    }
    if (req.signal.aborted) return denied();
    if (repeatableLike) {
      const key = policy.anonKey || req.headers.get("apikey") || "";
      return readFetch(new Request(req, { headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" } }));
    }
    return readFetch(req);
  };
  const adminFunctions = new Set(["ai-analyze", "research-run", "els-search-bridge", "media-upload-intent", "journey-message", "number-researcher", "raziel-attention", "lab-teacher", "gallery-ocr", "post-save", "post-ai-edit"]);
  const blockedRpc = /^(?:credit_|membership_|claim_daily_credit$|claim_research_lead$|cardcom_|checkout_|billing_|newsletter_|subscribe_email|send_|wa_system_|meta_capi)/;
  const blockedTables = new Set(["site_flags", "profiles", "credit_ledger", "credit_action_prices", "membership_credit_cycles", "credit_reservations", "credit_reservation_allocations", "subscribers", "events", "visitor_events"]);
  // Admit only the existing mail composer's three POST shapes from a live site
  // window. Authentication and the per-request role check below still apply.
  const newsletterRequest = async (req, event) => {
    if (req.method !== "POST" || new URL(req.url).search || !event || !await publicSiteWindow(event)
      || !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get("Content-Type") || "")) return false;
    const body = await jsonBody(req);
    const fields = ["subject", "html", "source", "test_email", "dry_run", "purpose", "campaign_key", "expected_count"];
    if (Object.keys(body).some(k => !fields.includes(k))
      || typeof body.subject !== "string" || body.subject.length > 200 || typeof body.html !== "string"
      || !["general", "site-updates", "site-openings"].includes(body.purpose)
      || !(body.source === null || typeof body.source === "string" && body.source.length > 0 && body.source.length <= 60)
      || ("campaign_key" in body && !(typeof body.campaign_key === "string" && /^[A-Za-z0-9][A-Za-z0-9.-]{5,63}$/.test(body.campaign_key)))) return false;
    if (body.dry_run === true) return body.test_email === null && !("expected_count" in body);
    if (body.dry_run !== false || !body.subject.trim() || !body.html.trim()) return false;
    if (typeof body.test_email === "string")
      return !("expected_count" in body) && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(body.test_email);
    return body.test_email === null && "campaign_key" in body
      && Number.isSafeInteger(body.expected_count) && body.expected_count > 0;
  };
  const adminFetch = async (req, event) => {
    const community = await communityResponse(req);
    if (community) return community;
    const personal = await readingPersonalResponse(req, { apiKey:req.headers.get("apikey")||policy.anonKey, clientOrigin:self.location.origin, verify:verifyReadingPrincipal });
    if (personal) return personal;
    const target = new URL(req.url);
    if (req.signal.aborted) return denied();
    const rpcName = /^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/.exec(target.pathname)?.[1];
    const table = /^\/rest\/v1\/([a-z_][a-z0-9_]*)$/.exec(target.pathname)?.[1];
    const functionName = /^\/functions\/v1\/([a-z][a-z0-9-]*)$/.exec(target.pathname)?.[1];
    const selfApi = target.origin === self.location.origin && target.pathname === "/api/contributor-self";
    const tus = target.origin === "https://linswmnnkjxvweumprav.storage.supabase.co"
      && /^\/storage\/v1\/upload\/resumable(?:\/[^/?#]+)?$/.test(target.pathname) && !target.search
      && ["POST", "PATCH", "HEAD"].includes(req.method) && req.headers.get("Tus-Resumable") === "1.0.0";
    const canonical = tus || target.origin === authOrigin && (rpcName && !blockedRpc.test(rpcName)
      || table && (!blockedTables.has(table) || safeMethods.has(req.method))
      || functionName && adminFunctions.has(functionName)
      || functionName === "send-newsletter" && await newsletterRequest(req, event)
      || /^\/storage\/v1\/(?:object|upload)\//.test(target.pathname));
    if (!selfApi && !canonical) return denied();
    const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
    // The same-origin adapter independently verifies JWT + admin on the server.
    // Its fetch caller has no apikey; never substitute a privileged credential.
    if (selfApi) return token ? fetch(new Request(req, { cache: "no-store", credentials: "same-origin", redirect: "error" })) : denied();
    if (!await verifyReadingAdmin({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal })) return denied();
    if (req.signal.aborted) return denied();
    return readFetch(req);
  };
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
  self.addEventListener("message", event => {
    if (event.data?.type === "public-reading-policy" && event.ports?.[0])
      event.ports[0].postMessage({ policy: policy.id, sourceSha: policy.sourceSha });
    // A navigation can finish between activation and clients.claim(). Updating
    // an identical active script does not activate it again. Reclaim only our
    // exact admitted worker, then the caller still validates its handshake.
    if (event.data?.type === "public-reading-claim" && event.data.policy === policy.id
      && event.data.sourceSha === policy.sourceSha && event.source?.type === "window") {
      try { if (new URL(event.source.url).origin === self.location.origin) event.waitUntil(self.clients.claim()); }
      catch { /* Foreign/malformed client messages never change control. */ }
    }
  });
  self.addEventListener("fetch", event => {
    const req = event.request, url = new URL(req.url);
    const rpc = /^\/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)$/.exec(url.pathname)?.[1];
    // Google Analytics 4 measurement is NOT restricted (ZURIEL, 10.11.2026: no blocking on the 2029 public site; nothing here is secret).
    // Every GA4 transport host and collection path passes straight through to the network: no event, parameter, page-title or referrer
    // validation, and no method denial. Only the GA4 collection hosts below are exempt from the read-only POST rule; nothing else is.
    if (isGoogleAnalyticsRequest(url)) return;
    if (isMarketingRequest(url)) return;
    if (url.origin === self.location.origin && ["/api/ga-insights", "/api/vercel-insights", "/api/search-console"].includes(url.pathname)) {
      event.respondWith((async () => {
        if (req.method !== "GET" || [...url.searchParams.keys()].some(key => key !== "days") || url.searchParams.getAll("days").length > 1
          || !/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(req.headers.get("Authorization") || "")) return denied();
        // The deployment adapter and original handler independently verify
        // JWT/current admin role. No browser role claim grants access.
        return fetch(new Request(req, { cache: "no-store", credentials: "omit", redirect: "error" }));
      })().catch(() => denied())); return;
    }
    if (url.origin === self.location.origin && url.pathname === "/api/els-census") {
      if (req.method !== "GET" || !/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(req.headers.get("Authorization") || ""))
        event.respondWith(Promise.resolve(denied()));
      else event.respondWith(fetch(new Request(req, { cache: "no-store", credentials: "omit", redirect: "error" })).catch(() => denied()));
      return;
    }
    // The restored original OpenWeb box uses its own guest/login/publication
    // API. Preserve that working service instead of applying native read-only
    // restrictions to its bootstrap and explicit chat actions.
    if (url.protocol === "https:" && (url.hostname === "spot.im" || url.hostname.endsWith(".spot.im"))
      && ["GET", "HEAD", "POST", "OPTIONS"].includes(req.method)) return;
    if (interceptPublicReadingAdminAuth(event, authOrigin, { accountAccess: true, clientOrigin: self.location.origin }) || interceptOpeningMail(event, authOrigin)) return;
    if (url.origin === "https://linswmnnkjxvweumprav.storage.supabase.co" && url.pathname.startsWith("/storage/v1/upload/")) {
      event.respondWith(adminFetch(req).catch(() => denied())); return;
    }
    // Canonical schema-only review: this existing SECURITY DEFINER reader can
    // include visitor drafts when p_visitor is supplied. Public launch admits
    // approved links only, without changing the shared function or Preview.
    if (url.origin === authOrigin && rpc === "lang_links_list") {
      event.respondWith((async () => {
        if (url.search) return denied();
        if (safeMethods.has(req.method)) return readFetch(req);
        if (req.method !== "POST") return denied();
        const body = await jsonBody(req);
        return Object.keys(body).length === 0
          || Object.keys(body).join(",") === "p_visitor" && (body.p_visitor === null || body.p_visitor === "")
          ? readFetch(req) : adminFetch(req);
      })().catch(() => denied()));
      return;
    }
    // Signed unsubscribe retains its separate link-bound public admission. The server remains
    // the HMAC authority; the worker only narrows transport to its existing UI.
    if (url.origin === authOrigin && url.pathname === "/functions/v1/newsletter-unsubscribe") {
      event.respondWith((async () => {
        const exactKeys = [...url.searchParams.keys()].sort().join(",") === "e,format,t";
        if (req.method !== "GET" || !exactKeys || url.searchParams.get("format") !== "json"
          || !/^[A-Za-z0-9_-]{1,320}$/.test(url.searchParams.get("e") || "")
          || !/^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get("t") || "") || !event.clientId) return denied();
        const client = await self.clients.get(event.clientId);
        if (!client || client.type !== "window") return denied();
        const source = new URL(client.url);
        if (source.origin !== self.location.origin || source.pathname !== "/unsubscribe") return denied();
        // Bind exactly to the link open in that controlled document. No
        // background caller, redirect/callback parameter, or foreign token.
        if (source.searchParams.getAll("e").length !== 1 || source.searchParams.getAll("t").length !== 1
          || source.searchParams.get("e") !== url.searchParams.get("e")
          || source.searchParams.get("t") !== url.searchParams.get("t")) return denied();
        return fetch(new Request(req, { cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" }));
      })().catch(() => denied()));
      return;
    }
    // Already-public storage media load natively (PUBLIC_STORAGE_MEDIA_V1, the same shared rule the public readers use).
    // readFetch rebuilds a request with redirect=error: a no-cors media/image request then fails before it reaches the network
    // (net::ERR_FAILED: videos and audio never played, images with a version key and renditions broke), and the rebuild also
    // drops Range, so seeking could not work. Native loading keeps redirects, Range/206 and the HTTP cache as the browser does
    // them. Only public buckets of this project, version/cache keys (v, _) and image sizing keys qualify; signed objects,
    // private buckets, any other parameter, script-initiated reads and writes stay with the API wrapper.
    if (url.origin === authOrigin && req.method === "GET" && ["image", "video", "audio", "track"].includes(req.destination)
      && publicStorageMedia(req.url)) return;
    if (url.origin === authOrigin && req.method === "POST"
      && ["/rest/v1/rpc/ingest_event", "/rest/v1/rpc/track_visit", "/rest/v1/rpc/log_search_2029", "/rest/v1/contact_messages"].includes(url.pathname)) {
      event.respondWith((async () => {
        const columns = url.searchParams.get("columns");
        const contactColumns = url.pathname.endsWith("/contact_messages") && url.searchParams.size === 1
          && columns?.split(",").sort().join(",") === '\"email\",\"message\",\"name\",\"subject\"';
        // An engagement beacon sent at pagehide carries only the public anon key in its address.
        const beaconKey = url.pathname.endsWith("/ingest_event") && url.searchParams.size === 1
          && Boolean(policy.anonKey) && url.searchParams.get("apikey") === policy.anonKey;
        if (url.search && !contactColumns && !beaconKey) return denied();
        const raw = await req.clone().text();
        if (raw.length > 8192) return denied();
        const parsed = JSON.parse(raw);
        const body = url.pathname.endsWith("/contact_messages") && Array.isArray(parsed) && parsed.length === 1 ? parsed[0] : parsed;
        if (!plainObject(body)) return denied();
        const anonymous = () => readFetch(new Request(req, { headers: { apikey: policy.anonKey, Authorization: `Bearer ${policy.anonKey}`, "Content-Type": "application/json" } }));
        // First-party visit counter: exact track_visit shape from a window of the public site, at most 120 per window per 10 minutes.
        if (url.pathname.endsWith("/track_visit"))
          return policy.anonKey && readingVisitBody(body) && await publicSiteWindow(event)
            && withinWindowBudget(visitWindows, event.clientId, 120) ? anonymous() : denied();
        // The private search wall: one settled search from a window of the public site, always without identity, at most 60 per window per 10 minutes.
        if (url.pathname.endsWith("/log_search_2029"))
          return policy.anonKey && readingSearchBody(body) && await publicSiteWindow(event)
            && withinWindowBudget(searchWindows, event.clientId, 60) ? anonymous() : denied();
        // Identity-enabled events retain the occurrence-time Authorization header.
        // PostgREST verifies it; ingest_event derives auth.uid(), never a client ID.
        // Old anonymous events/RUM still use the unchanged paths below.
        if (url.pathname.endsWith("/ingest_event") && body.p_props?.measurement) {
          if (beaconKey || !policy.anonKey || !readingMeasurementBody(body) || !await publicSiteWindow(event)) return denied();
          const auth = req.headers.get("Authorization") || `Bearer ${policy.anonKey}`;
          if (!/^Bearer [A-Za-z0-9_.-]{1,8192}$/.test(auth)) return denied();
          const page = body.p_surface === 'page';
          // Separate existing counter budget: events and site_visits are distinct writes for the same view.
          const story = body.p_surface === "story_2029";
          const budget = page ? engagementWindows : story ? storyWindows : actionWindows;
          if (!withinWindowBudget(budget, event.clientId, page ? 240 : story ? 30 : 60)) return denied();
          return readFetch(new Request(req, { headers: { apikey: policy.anonKey, Authorization: auth, "Content-Type": "application/json" } }));
        }
        if (beaconKey && body.p_surface !== "page") return denied();
        if (url.pathname.endsWith("/ingest_event") && body.p_surface === "page") {
          // Page engagement is flushed on route change (the window has already moved on) or at pagehide,
          // so it is bound to a public-site window rather than to that window's current route.
          // At most 240 per window per 10 minutes: one flush per page view (at most 120 are admitted) plus the pagehide flush, with room to spare.
          return policy.anonKey && readingEngagementBody(body) && await publicSiteWindow(event)
            && withinWindowBudget(engagementWindows, event.clientId, 240) ? anonymous() : denied();
        }
        // Product actions and public content views (ZURIEL 12.11.2026): the exact bounded family from a window of the public
        // site, anonymous key only, at most 60 per window per 10 minutes.
        if (url.pathname.endsWith("/ingest_event") && readingActionBody(body)) {
          if (!policy.anonKey || !await publicSiteWindow(event)) return denied();
          if (body.p_surface === "story_2029") return withinWindowBudget(storyWindows, event.clientId, 30) ? anonymous() : denied();
          return withinWindowBudget(actionWindows, event.clientId, 60) ? anonymous() : denied();
        }
        if (url.pathname.endsWith("/ingest_event")) {
          if (body.p_surface === "performance") {
            if (!readingWebVitalBody(body) || await measurementClient(event) !== body.p_path || !policy.anonKey) return denied();
            const now = Date.now();
            for (const [key, value] of metricDocuments) if (now - value.at > 1800000) metricDocuments.delete(key);
            let record = metricDocuments.get(event.clientId);
            if (!record) {
              if (metricDocuments.size >= 500) return denied();
              record = { at: now, sample: body.p_props.sample_id, phases: new Set() };
              metricDocuments.set(event.clientId, record);
            }
            if (record.sample !== body.p_props.sample_id || record.phases.has(body.p_props.phase)) return denied();
            record.phases.add(body.p_props.phase);
            return readFetch(new Request(req, { headers: { apikey: policy.anonKey, Authorization: `Bearer ${policy.anonKey}`, "Content-Type": "application/json" } }));
          }
          const fields = ["path","source_href","surface","capability","concept","learn_stage","action_tried","at","locale","viewport","auth","interaction_id","message"];
          if (!["p_event_type,p_is_bot,p_path,p_props,p_sod_id,p_surface", "p_event_type,p_is_bot,p_path,p_props,p_session_id,p_sod_id,p_surface"].includes(Object.keys(body).sort().join(","))
            || body.p_session_id != null && !uuid(body.p_session_id)
            || body.p_sod_id !== null || body.p_is_bot !== false || body.p_surface !== "issue_report" || body.p_event_type !== "issue_report"
            || typeof body.p_path !== "string" || body.p_path.length > 200 || !body.p_path.startsWith("/") || /[?#]/.test(body.p_path)
            || !plainObject(body.p_props) || Object.keys(body.p_props).some(key => !fields.includes(key))
            || Object.values(body.p_props).some(value => value !== null && typeof value !== "string")
            || JSON.stringify(body.p_props).length > 4000 || String(body.p_props.message || "").length > 500) return denied();
        } else if (Object.keys(body).sort().join(",") !== "email,message,name,subject"
          || Object.values(body).some(value => typeof value !== "string")
          || body.name.length < 1 || body.name.length > 100 || body.email.length < 3 || body.email.length > 200
          || body.subject.length > 200 || body.message.length < 1 || body.message.length > 3000) return denied();
        return readFetch(req); // acknowledge only committed canonical RPC/insert
      })().catch(() => denied())); return;
    }
    if (url.origin === authOrigin) {
      if (["GET","HEAD"].includes(req.method) && /^\/rest\/v1\/(?:profiles|user_notes|research_items|user_research|notification_prefs|user_notifications|wa_account_links)$/.test(url.pathname)) {
        event.respondWith(readingPersonalResponse(req, {apiKey:req.headers.get("apikey")||policy.anonKey,clientOrigin:self.location.origin,verify:verifyReadingPrincipal}).then(result=>result||denied()).catch(()=>denied()));return;
      }
      const ambiguous = url.pathname.includes("//") || url.pathname.includes("%") && !url.pathname.startsWith("/storage/v1/");
      if (ambiguous || url.pathname.startsWith("/realtime/v1")) {
        event.respondWith(Promise.resolve(denied())); return;
      }
      // Community link preview (Open Graph): a read-only GET of the public preview service with exactly one
      // https address. The request is rebuilt without any session or key, so no account data leaves the browser.
      if (url.pathname === "/functions/v1/link-preview") {
        const target = url.searchParams.get("url") || "";
        if (req.method !== "GET" || url.searchParams.size !== 1 || target.length > 2048 || !/^https:\/\/[^\s]+$/i.test(target)) { event.respondWith(Promise.resolve(denied())); return; }
        event.respondWith(fetch(new Request(url.href, { method: "GET", headers: { accept: "application/json" }, credentials: "omit", redirect: "error" })).catch(() => denied()));
        return;
      }
      // Publish-time cipher images use the existing authenticated, insert-only gallery path.
      if (req.method === "POST" && req.headers.get("x-upsert") === "false"
        && /^\/storage\/v1\/object\/gallery\/sod1820\/ciphers\/c-[a-z0-9]{1,16}-[a-z0-9]{1,12}\.png$/.test(url.pathname)) {
        event.respondWith((async () => {
          if (url.search || req.headers.get("Content-Type") !== "image/png" || !req.body) return denied();
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal });
          if (!uid || req.signal.aborted) return denied();
          const reader = req.clone().body.getReader();
          const prefix = new Uint8Array(8);
          let length = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (length < prefix.length) prefix.set(value.subarray(0, prefix.length - length), length);
            length += value.byteLength;
            if (length > 1048576) { void reader.cancel().catch(() => {}); return denied(); }
          }
          if (length < 24) return denied();
          const signature = new DataView(prefix.buffer);
          if (signature.getUint32(0) !== 0x89504e47 || signature.getUint32(4) !== 0x0d0a1a0a) return denied();
          return readFetch(req);
        })().catch(() => denied()));
        return;
      }
      // Bible code (Classic mode): the engine verifies every candidate through the canonical bridge. The bridge is rate-limited,
      // traced and gated by the server flag, so it is open to visitors; the worker only admits its three operations with a bounded
      // JSON body and sends the public key (or the verified member's own session), never a role claim.
      if (url.pathname === "/functions/v1/els-search-bridge") {
        event.respondWith((async () => {
          if (req.method !== "POST" || url.search || req.signal.aborted) return denied();
          const raw = await req.clone().text();
          if (raw.length > 262144) return denied();
          let body; try { body = JSON.parse(raw); } catch { return denied(); }
          if (!plainObject(body) || !["verify", "page", "verify_batch"].includes(body.op)
            || typeof body.term !== "string" || body.term.trim().length < 2 || body.term.length > 200
            || body.scope !== undefined && !["torah", "tanakh"].includes(body.scope)) return denied();
          const registeredRange = body.access_mode === "registered_range_v1";
          if (body.access_mode !== undefined && !registeredRange) return denied();
          if (registeredRange && (body.op !== "page"
            || !Number.isInteger(body.skip_min) || body.skip_min < 2
            || !Number.isInteger(body.skip_max) || body.skip_max < body.skip_min || body.skip_max > 500
            || !Number.isInteger(body.page_size) || body.page_size < 1 || body.page_size > 20
            || body.term.length > 80)) return denied();
          const key = policy.anonKey || req.headers.get("apikey") || "";
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = token && token !== key ? await verifyReadingPrincipal({ token, apiKey: key, signal: req.signal, registeredOnly: registeredRange }) : null;
          if (registeredRange && !uid) return denied();
          if (req.signal.aborted) return denied();
          return readFetch(new Request(url.href, { method: "POST", signal: req.signal,
            headers: { apikey: key, Authorization: "Bearer " + (uid ? token : key), "Content-Type": "application/json" }, body: raw }));
        })().catch(() => denied()));
        return;
      }
      // Meta Conversions API relay (server-side twin of the Pixel event, deduplicated by event_id). Anonymous, bounded, fixed shape; the
      // request is rebuilt without any session so no account data can reach it.
      if (url.pathname === "/functions/v1/meta-capi") {
        event.respondWith((async () => {
          if (req.method !== "POST" || url.search || req.signal.aborted) return denied();
          const raw = await req.clone().text();
          if (raw.length > 8192) return denied();
          let body; try { body = JSON.parse(raw); } catch { return denied(); }
          const allowed = ["event_name", "event_id", "event_source_url", "fbp", "fbc", "custom_data"];
          if (!plainObject(body) || Object.keys(body).some(key => !allowed.includes(key))
            || typeof body.event_name !== "string" || body.event_name.length < 1 || body.event_name.length > 64
            || typeof body.event_id !== "string" || body.event_id.length > 80
            || body.event_source_url !== undefined && (typeof body.event_source_url !== "string" || body.event_source_url.length > 2048)
            || body.custom_data !== undefined && !plainObject(body.custom_data)) return denied();
          // The function is public (verify_jwt off) and its CORS answer allows only the content-type header, so sending apikey/Authorization
          // makes the browser's preflight fail and the POST never leaves (seen live on 11.11: only OPTIONS reached the function). No key, no session.
          return readFetch(new Request(url.href, { method: "POST", signal: req.signal, headers: { "Content-Type": "application/json" }, body: raw }));
        })().catch(() => denied()));
        return;
      }
      // Name readings from the community calculator (ZURIEL 18.12.2026) and number-page readings (ZURIEL 20.12.2026): the TWO public ai-analyze shapes (isPublicNameReadingBody, isPublicNumberReadingBody), a guest, a registered account
      // or an admin, bounded per window. The server keeps the quota tier, budget and entitlement; every other ai-analyze body stays on the admin path below.
      if (url.pathname === "/functions/v1/ai-analyze" && req.method === "POST") {
        event.respondWith((async () => {
          if (url.search || req.signal.aborted) return denied();
          const raw = await req.clone().text();
          let body = null;
          if (raw.length <= 4096 && /^application\/json/i.test(req.headers.get("Content-Type") || "")) { try { body = JSON.parse(raw); } catch { body = null; } }
          if (!isPublicNameReadingBody(body) && !isPublicNumberReadingBody(body)) return adminFetch(req, event);
          if (!await publicSiteWindow(event) || !withinWindowBudget(nameReadingWindows, event.clientId, 12)) return denied();
          const key = policy.anonKey || req.headers.get("apikey") || "";
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = token && token !== key ? await verifyReadingPrincipal({ token, apiKey: key, signal: req.signal }) : null;
          if (req.signal.aborted) return denied();
          // A number reading may ask to be shown while it is written; only that one exact header is passed on.
          const stream = isPublicNumberReadingBody(body) && req.headers.get("Accept") === "text/event-stream" ? { Accept: "text/event-stream" } : {};
          return readFetch(new Request(url.href, { method: "POST", signal: req.signal,
            headers: { apikey: key, Authorization: "Bearer " + (uid ? token : key), "Content-Type": "application/json", ...stream }, body: raw }));
        })().catch(() => denied()));
        return;
      }
      if (url.pathname.startsWith("/functions/v1")) { event.respondWith(adminFetch(req, event).catch(() => denied())); return; }
      if (url.pathname.startsWith("/auth/v1/") && !["/auth/v1/user", "/auth/v1/settings"].includes(url.pathname)
        || url.pathname.startsWith("/rest/v1/rpc/") && safeMethods.has(req.method) && !getReads.has(rpc)) {
        event.respondWith(adminFetch(req).catch(() => denied())); return;
      }
      if (safeMethods.has(req.method)) { event.respondWith(readFetch(req)); return; }
      if (req.method !== "POST" || !rpc) { event.respondWith(adminFetch(req).catch(() => denied())); return; }
      event.respondWith((async () => {
        // Bible code: unversioned public saves are page-only. The server owns authorship, status and
        // moderation. The worker forwards a library choice only when already present on an explicit public save.
        if ((rpc === "save_els_matrix" || rpc === "update_els_matrix") && !url.search) {
          const raw = await req.clone().text();
          if (raw.length > 200000) return denied();
          let body; try { body = JSON.parse(raw); } catch { return denied(); }
          if (!plainObject(body)) return denied();
          const keys = Object.keys(body).sort().join(",");
          const text = (value, max) => value === null || typeof value === "string" && value.length <= max;
          const int = value => value === null || Number.isSafeInteger(value);
          const object = value => value === null || plainObject(value);
          const imageOk = value => value === null || typeof value === "string" && value.length <= 400
            && value.startsWith(authOrigin + "/storage/v1/object/public/gallery/sod1820/ciphers/");
          const exact = rpc === "save_els_matrix"
            ? (keys === "p_direction,p_engine_detail,p_from_topic,p_image_url,p_note,p_positions,p_public,p_scope,p_skip,p_start_index,p_term,p_title"
                || (keys === "p_direction,p_engine_detail,p_from_topic,p_image_url,p_library_consent,p_note,p_positions,p_public,p_scope,p_skip,p_start_index,p_term,p_title"
                  && body.p_public === true && libraryConsent(body.p_library_consent)))
              && typeof body.p_term === "string" && body.p_term.trim().length >= 2 && body.p_term.length <= 200
              && ["torah", "tanakh"].includes(body.p_scope) && int(body.p_skip) && text(body.p_direction, 20) && object(body.p_positions)
              && imageOk(body.p_image_url) && text(body.p_title, 300) && text(body.p_note, 4000) && typeof body.p_public === "boolean"
              && text(body.p_from_topic, 200) && int(body.p_start_index) && object(body.p_engine_detail)
            : keys === "p_description,p_engine_detail,p_id,p_image_url,p_positions"
              && uuid(body.p_id) && object(body.p_positions) && imageOk(body.p_image_url) && text(body.p_description, 4000) && object(body.p_engine_detail);
          if (!exact) return denied();
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal });
          if (!uid || req.signal.aborted) return denied();
          return readFetch(req);
        }
        // Bible code: a verified member renames or deletes their own cipher. The database function owns the ownership check and
        // refuses moderated (published) records; the worker admits only the exact bodies, so publication stays administrator-only.
        if ((rpc === "rename_my_els_matrix" || rpc === "delete_my_els_matrix") && !url.search) {
          const raw = await req.clone().text();
          if (raw.length > 2000) return denied();
          let body; try { body = JSON.parse(raw); } catch { return denied(); }
          if (!plainObject(body)) return denied();
          const exact = rpc === "rename_my_els_matrix"
            ? Object.keys(body).sort().join(",") === "p_id,p_title" && uuid(body.p_id) && typeof body.p_title === "string" && body.p_title.length <= 400
            : Object.keys(body).join(",") === "p_id" && uuid(body.p_id);
          if (!exact) return denied();
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal });
          if (!uid || req.signal.aborted) return denied();
          return readFetch(req);
        }
        // Unversioned publication remains page-only. A review request never doubles as consent to automatic
        // library review. The database functions own ownership, the replay gate and the private guarantee; the worker admits only the exact bodies.
        // Library approval itself (moderate_els_matrix) stays administrator-only and is not admitted here.
        if ((rpc === "self_publish_matrix" || rpc === "request_els_library_review") && !url.search) {
          const raw = await req.clone().text();
          if (raw.length > 500) return denied();
          let body; try { body = JSON.parse(raw); } catch { return denied(); }
          if (!plainObject(body) || !uuid(body.p_id) || typeof body.p_on !== "boolean") return denied();
          const keys = Object.keys(body).sort().join(",");
          if (keys !== "p_id,p_on" && !(rpc === "self_publish_matrix" && keys === "p_id,p_library_consent,p_on"
              && body.p_on && libraryConsent(body.p_library_consent))) return denied();
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal });
          if (!uid || req.signal.aborted) return denied();
          return readFetch(req);
        }
        if (rpc === "els_my_strong_ciphers" && !url.search) {
          const raw = await req.clone().text();
          if (raw.trim() && raw.trim() !== "{}") return denied();
          const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
          const uid = await verifyReadingPrincipal({ token, apiKey: req.headers.get("apikey") || policy.anonKey, signal: req.signal });
          if (!uid || req.signal.aborted) return denied();
          return readFetch(req);
        }
        if (rpc === "research_pulse_2029" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_hours" && [24,168,336,720].includes(body.p_hours) ? readFetch(req) : denied();
        }
        // "פעילות מצטברת" on /stats: the public reader of what was opened (granted to anon since 27.11.2026). The site layer refused it, so the section never drew.
        if (rpc === "research_open_activity_2029" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_window" && ["day","week","month"].includes(body.p_window) ? readFetch(req) : denied();
        }
        // Package 20A: the findings total, the findings list of one number and the community's days. Exactly the questions researchMetrics2029.js asks.
        if (rpc === "research_findings_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).sort().join(",") === "p_ref,p_scope" && (body.p_scope === "all" && body.p_ref === null
            || body.p_scope === "number" && typeof body.p_ref === "string" && /^[1-9]\d{0,9}$/.test(body.p_ref)
            || body.p_scope === "researcher" && typeof body.p_ref === "string" && /^[^\s/?#]{1,120}$/u.test(body.p_ref)) ? readFetch(req) : denied();
        }
        if (rpc === "research_findings_list_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).sort().join(",") === "p_after,p_limit,p_number" && Number.isSafeInteger(body.p_number) && body.p_number >= 1 && body.p_number <= 2147483647
            && Number.isSafeInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 40
            && (body.p_after === null || typeof body.p_after === "string" && /^\d{1,17}\|[0-9a-f]{32}$/.test(body.p_after)) ? readFetch(req) : denied();
        }
        if (rpc === "community_rhythm_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_after" && typeof body.p_after === "string" && /^\d{4}-\d\d-\d\d$/.test(body.p_after) ? readFetch(req) : denied();
        }
        // Package 20A: the findings total, the findings list of one number and the community's days. Exactly the questions researchMetrics2029.js asks.
        if (rpc === "research_findings_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).sort().join(",") === "p_ref,p_scope" && (body.p_scope === "all" && body.p_ref === null
            || body.p_scope === "number" && typeof body.p_ref === "string" && /^[1-9]\d{0,9}$/.test(body.p_ref)
            || body.p_scope === "researcher" && typeof body.p_ref === "string" && /^[^\s/?#]{1,120}$/u.test(body.p_ref)) ? readFetch(req) : denied();
        }
        if (rpc === "research_findings_list_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).sort().join(",") === "p_after,p_limit,p_number" && Number.isSafeInteger(body.p_number) && body.p_number >= 1 && body.p_number <= 2147483647
            && Number.isSafeInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 40
            && (body.p_after === null || typeof body.p_after === "string" && /^\d{1,17}\|[0-9a-f]{32}$/.test(body.p_after)) ? readFetch(req) : denied();
        }
        if (rpc === "community_rhythm_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_after" && typeof body.p_after === "string" && /^\d{4}-\d\d-\d\d$/.test(body.p_after) ? readFetch(req) : denied();
        }
        if (rpc === "community_like_accounts_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).sort().join(",") === "p_id,p_page" && uuid(body.p_id)
            && Number.isSafeInteger(body.p_page) && body.p_page >= 0 && body.p_page <= 10000 ? readFetch(req) : denied();
        }
        if (rpc === "community_like_summaries_v1" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_ids" && Array.isArray(body.p_ids) && body.p_ids.length >= 1 && body.p_ids.length <= 40
            && body.p_ids.every(uuid) && new Set(body.p_ids).size === body.p_ids.length ? readFetch(req) : denied();
        }
        if (reads.has(rpc) && !url.search) { await jsonBody(req); return readFetch(req); }
        if (rpc === "convergence_meter" && !url.search) {
          const body = await jsonBody(req);
          return Object.keys(body).join(",") === "p_n" && Number.isSafeInteger(body.p_n)
            && body.p_n > 0 && body.p_n <= 2147483647 ? readFetch(req) : denied();
        }
        if (rpc === "community_thread_updates") {
          if (url.searchParams.size !== 1 || url.searchParams.get("select") !== "root_id,new_count,first_reply_id,first_path") return denied();
          const body = await jsonBody(req);
          if (Object.keys(body).join(",") !== "p_cursors" || !Array.isArray(body.p_cursors) || body.p_cursors.length > 40
            || body.p_cursors.some(item => !plainObject(item) || Object.keys(item).sort().join(",") !== "created_at,message_id,root_id"
              || !uuid(item.root_id) || !uuid(item.message_id) || typeof item.created_at !== "string" || item.created_at.length > 64 || !Number.isFinite(Date.parse(item.created_at)))
            || new Set(body.p_cursors.map(item => item.root_id)).size !== body.p_cursors.length) return denied();
          const key = policy.anonKey || req.headers.get("apikey") || "";
          return readFetch(new Request(req, { headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" } }));
        }
        const communitySelect = url.searchParams.get("select");
        if (["community_feed_page", "community_feed_page_v2", "community_message_context", "community_replies_page", "community_search"].includes(rpc)
          && url.searchParams.size === 1 && (rpc === "community_feed_page_v2" ? communitySelect === policy.communityFeedFields : communitySelect === policy.communityFields)) {
          const body = await jsonBody(req);
          // Corpus-wide community search: read-only, exact body only. The database function owns visibility
          // (approved, not deleted, whole chain public); the worker bounds the query text and the page window.
          if (rpc === "community_search") {
            const text = typeof body.p_query === "string" ? body.p_query.trim() : "";
            const length = Array.from(text).length;
            return Object.keys(body).sort().join(",") === "p_limit,p_offset,p_query" && length >= 2 && length <= 80
              && Number.isSafeInteger(body.p_offset) && body.p_offset >= 0 && body.p_offset <= 1000000
              && Number.isSafeInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 50 ? readFetch(req) : denied();
          }
          if (rpc !== "community_replies_page") return readFetch(req);
          if (Object.keys(body).sort().join(",") !== "p_limit,p_offset,p_parent" || !uuid(body.p_parent)
            || !Number.isSafeInteger(body.p_offset) || body.p_offset < 0 || body.p_offset > 1000000
            || !Number.isSafeInteger(body.p_limit) || body.p_limit < 1 || body.p_limit > 100) return denied();
          const context = await fetch(authOrigin + "/rest/v1/rpc/community_message_context?select=" + encodeURIComponent(policy.communityFields), {
            method: "POST", headers: { apikey: req.headers.get("apikey") || "", Authorization: req.headers.get("Authorization") || "", "Content-Type": "application/json" },
            body: JSON.stringify({ p_id: body.p_parent }), credentials: "omit", cache: "no-store",
          });
          if (!context.ok) return new Response(JSON.stringify({ error: "public_reply_context_unavailable" }), { status: 503 });
          const chain = await context.json();
          if (!Array.isArray(chain)) return denied();
          return chain.some(row => row.id === body.p_parent) ? readFetch(req) : new Response("[]", { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
        }
        // Home follows (ZURIEL 18.11.2026 "פתוח לכולם, גם לאורחים"): the reality-stream follow and the series bells, for guests too.
        // A guest reads and changes only its own visitor follow through the canonical guest RPCs, always with the public key and the
        // exact request shape; a member's follow goes through the personal path below. The post and writer allowlists below admit only their own topic types.
        if ((rpc === "notification_prefs_guest_get_v1" || rpc === "watch_toggle") && !url.search) {
          const key = policy.anonKey || "";
          const authorization = req.headers.get("Authorization");
          if (key && (!authorization || authorization === "Bearer " + key)) {
            const body = await jsonBody(req);
            const visitor = value => typeof value === "string" && /^[A-Za-z0-9-]{8,64}$/.test(value);
            const homeTopic = value => value === "stream:reality" || typeof value === "string" && /^series:[^\s:]{1,80}$/.test(value);
            const homeSource = ["home_reality_stream_2029", "gallery_catalog_2029", "gallery_reading_2029", "home_series_2029"];
            const scopedTopic = typeof body.p_topic === "string" && body.p_topic === body.p_topic.trim()
              && !/[\x00-\x1f\x7f]/.test(body.p_topic)
              && (body.p_source === "post_follow_panel_2029" && /^(?:(?:cat|author):\S.{0,119}|series:(?=.{1,120}$)[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(body.p_topic)
                || body.p_source === "writer-2029" && /^author:\S.{0,119}$/.test(body.p_topic));
            const shape = Object.keys(body).sort().join(",");
            const ok = rpc === "notification_prefs_guest_get_v1"
              ? shape === "p_visitor" && visitor(body.p_visitor)
              : shape === "p_on,p_source,p_topic,p_visitor" && visitor(body.p_visitor) && typeof body.p_on === "boolean"
                && (scopedTopic || homeSource.includes(body.p_source) && homeTopic(body.p_topic));
            if (!ok) return denied();
            return readFetch(new Request(req, { headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" } }));
          }
        }
        if (rpc === "add_guest_community_message") return denied();
        return adminFetch(req);
      })().catch(() => denied()));
      return;
    }
    if (url.origin === self.location.origin && url.pathname === "/api/contributor-self") {
      event.respondWith(adminFetch(req).catch(() => denied())); return;
    }
    // 337 (6.12.2026, work_log abf16a54): the writer page sends a private message with one same-origin POST. The server handler
    // re-verifies the origin and the bearer token and writes only through dm_send under that caller's own token; this worker
    // only lets exactly that POST leave the browser, and only with a bearer token (the inbox path is /rest/v1/rpc/dm_send above).
    if (url.origin === self.location.origin && url.pathname === "/api/contributor-interactions" && req.method === "POST") {
      const bearer = /^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(req.headers.get("Authorization") || "");
      event.respondWith(bearer ? fetch(new Request(req, { cache: "no-store", credentials: "same-origin", redirect: "error" })).catch(() => denied()) : Promise.resolve(denied())); return;
    }
    if (!safeMethods.has(req.method)) { event.respondWith(Promise.resolve(denied())); return; }
    if (url.origin === self.location.origin) {
      // The raw engine page is an internal iframe document. A top-level navigation to it (a search-engine result, a shared link)
      // goes to the cipher page. Server rules cannot tell the two apart for a browser this worker controls, because the worker's
      // own fetch() carries Sec-Fetch-Dest: empty and the raw page would be served; so the decision is made here, from the real
      // navigation destination. The engine iframe (destination "iframe") is untouched.
      if (url.pathname === "/tzofen.html" && req.mode === "navigate" && req.destination === "document") {
        event.respondWith(Response.redirect(new URL("/code", self.location.origin).href, 307)); return;
      }
      // No same-origin proxy or Auth adapter can bypass the browser boundary.
      if (url.pathname.startsWith("/api/") && !["/api/card", "/api/public-document", "/api/public-sitemap", "/api/public-robots",
        "/api/public-contributor-rank", "/api/contributor-public-overview", "/api/contributor-interactions"].includes(url.pathname)) {
        event.respondWith(Promise.resolve(denied())); return;
      }
      const dynamic = req.mode === "navigate" || url.pathname.startsWith("/api/")
        || /\.(?:html|json)$/.test(url.pathname) || /(?:^|\/)(?:sw|public-reading-sw|preview-readonly-sw)\.js$/.test(url.pathname);
      if (dynamic) event.respondWith(fetch(new Request(req, { cache: "no-store" })));
    }
    // Ordinary static/media/font GET requests use HTTP cache policy. The
    // worker never reads/writes CacheStorage and never serves stale documents.
  });
}

export function buildPublicReadingWorker(sourceSha, options) {
  return `${publicMediaTimeRange.toString()}\n${buildWorkerSource(sourceSha, options)}`;
}

function buildWorkerSource(sourceSha, { anonKey = "", gaId = "" } = {}) {
  if (!/^[a-f0-9]{40}$/.test(sourceSha)) throw new Error("exact_source_sha_required");
  return `${publicStorageMedia.toString()}\n${placeContributionDecision.toString()}\n${readingTelemetryPath.toString()}\n${readingWebVitalBody.toString()}\n${readingVisitBody.toString()}\n${readingSearchBody.toString()}\n${readingEngagementBody.toString()}\n${registerMeasurementFamilies2029.toString()}\n${readingStorySpec.toString()}\nregisterMeasurementFamilies2029(readingStorySpec());\n${readingVideoSpec.toString()}\nregisterMeasurementFamilies2029(readingVideoSpec());\n${readingNavSpec.toString()}\nregisterMeasurementFamilies2029(readingNavSpec());\n${readingAppHealthSpec.toString()}\nregisterMeasurementFamilies2029(readingAppHealthSpec());\n${readingActionSpec.toString()}\n${readingActionBody.toString()}\n${readingMeasurementPath.toString()}\n${readingMeasurementBody.toString()}\n${verifyReadingPrincipal.toString()}\n${isPublicNameReadingBody.toString()}\n${isPublicNumberReadingBody.toString()}\n${verifyReadingAdmin.toString()}\n${readingPersonalResponse.toString()}\n${interceptPublicReadingAdminAuth.toString()}\n${interceptOpeningMail.toString()}\n(${installPublicReadingWorker.toString()})(${JSON.stringify({ id: PUBLIC_READING_POLICY_ID,
    sourceSha, anonKey, gaId: /^G-[A-Z0-9]{5,20}$/.test(gaId) ? gaId : "", reads: PUBLIC_READING_READ_RPCS, getReads: PUBLIC_READING_GET_RPCS, communityFields: COMMUNITY_PUBLIC_FIELDS, communityFeedFields: COMMUNITY_FEED_FIELDS, communityUpload: COMMUNITY_UPLOAD_POLICY, placeRules: PLACE_RULES })});\n`;
}

// One deadline covers register, install, ready, controller and policy handshake.
// A late resolution after timeout can never import the application.
// When admission fails, a document that already carries its article (article-first Post, #sod29-ssr-article) keeps it readable under
// a fixed status bar (no layout shift): only the interactive page is lost. Nothing is fetched, imported or measured on that path.
// Comments inside the function are inlined into every document, so they stay out of it.
export async function startPublicReading(config, runtime) {
  const { navigator, document, MessageChannel, setTimeout, clearTimeout, loadEntry } = runtime;
  let cancelled = false, timer, phase = "registration";
  const cleanup = [];
  const check = () => { if (cancelled) throw new Error("worker_bootstrap_expired"); };
  try {
    const admission = (async () => {
      if (!("serviceWorker" in navigator)) throw new Error("worker_required");
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }); check();
      // register() may reuse a fresh same-URL Legacy registration without an
      // update job. Explicitly refresh an already-active script before trusting
      // its handshake; a scope/script URL alone is not a policy identity.
      if (!registration.installing && registration.active) { phase = "update"; await registration.update(); check(); }
      phase = "activation";
      if (registration.installing) await new Promise((resolve, reject) => {
        const worker = registration.installing;
        const change = () => { if (worker.state === "activated") resolve(); if (worker.state === "redundant") reject(new Error("worker_redundant")); };
        cleanup.push(() => worker.removeEventListener("statechange", change));
        worker.addEventListener("statechange", change); change();
      });
      check(); phase = "readiness"; await navigator.serviceWorker.ready; check();
      phase = "control";
      if (!navigator.serviceWorker.controller && registration.active?.postMessage)
        registration.active.postMessage({ type: "public-reading-claim", policy: config.policy, sourceSha: config.sourceSha });
      if (!navigator.serviceWorker.controller) await new Promise(resolve => {
        const change = () => { if (navigator.serviceWorker.controller) resolve(); };
        cleanup.push(() => navigator.serviceWorker.removeEventListener("controllerchange", change));
        navigator.serviceWorker.addEventListener("controllerchange", change); change();
      });
      check();
      phase = "policy";
      const policy = await new Promise(resolve => {
        const channel = new MessageChannel();
        cleanup.push(() => { channel.port1.close(); channel.port2.close(); });
        channel.port1.onmessage = event => resolve(event.data);
        navigator.serviceWorker.controller.postMessage({ type: "public-reading-policy" }, [channel.port2]);
      });
      check();
      if (policy?.policy !== config.policy || policy.sourceSha !== config.sourceSha) throw new Error("worker_identity_mismatch");
    })();
    await Promise.race([admission, new Promise((_, reject) => {
      timer = setTimeout(() => { cancelled = true; reject(new Error("worker_bootstrap_timeout:" + phase)); }, config.timeoutMs);
    })]);
    check(); clearTimeout(timer);
    await loadEntry(config.entry);
    runtime.healed?.();
    return true;
  } catch (error) {
    cancelled = true;
    runtime.onFailure?.(error);
    // One safe self-heal per tab session when a stale worker/cache keeps the page from opening: drop service workers and
    // CacheStorage, then reload. Never touches the signed-in session (the SDK keeps it in its own storage).
    if (error?.message !== "worker_required" && await runtime.recover?.(error)) return false;
    const article = document.getElementById?.("sod29-ssr-article");
    const words = document.querySelector?.("[data-first-words]");
    if ((article?.isConnected || words?.isConnected) && document.createElement) {
      const bar = document.createElement("p");
      bar.setAttribute("role", "status"); bar.setAttribute("data-sod-reading-only", "");
      bar.textContent = article?.isConnected
        ? "המאמר זמין לקריאה. שאר העמוד לא נפתח; אפשר לרענן ולנסות שוב."
        : "התוכן זמין לקריאה. הכלים לא נטענו; אפשר לרענן ולנסות שוב.";
      bar.style.cssText = "position:fixed;inset-inline:0;bottom:0;z-index:2147483000;margin:0;padding:10px 16px;background:#14101d;color:#f3ead2;font:15px/1.5 sans-serif;text-align:center";
      document.body.style.paddingBottom = "64px";
      document.body.appendChild(bar);
      document.querySelector?.("#root [aria-busy]")?.removeAttribute("aria-busy");
    } else document.body.textContent = "העמוד לא נפתח. אפשר לרענן ולנסות שוב.";
    return false;
  } finally { clearTimeout(timer); for (const close of cleanup) close(); }
}

export function publicReadingBootstrap(entry, sourceSha) {
  if (!/^\/assets\/[A-Za-z0-9_.-]+\.js$/.test(entry) || !/^[a-f0-9]{40}$/.test(sourceSha)) throw new Error("invalid_build_identity");
  const config = { entry, sourceSha, policy: PUBLIC_READING_POLICY_ID, timeoutMs: 10000 };
  return `<script type="module">(${startPublicReading.toString()})(${JSON.stringify(config)},{navigator,document,MessageChannel,setTimeout,clearTimeout,loadEntry:entry=>import(entry),healed:()=>{try{sessionStorage.removeItem("sod_runtime_heal")}catch{}},recover:async()=>{try{if(sessionStorage.getItem("sod_runtime_heal")==="1")return false;sessionStorage.setItem("sod_runtime_heal","1");const registrations=await navigator.serviceWorker.getRegistrations();await Promise.all(registrations.map(registration=>registration.unregister()));if(self.caches){const keys=await caches.keys();await Promise.all(keys.map(key=>caches.delete(key)))}location.reload();return true}catch{return false}}});</script>`;
}
