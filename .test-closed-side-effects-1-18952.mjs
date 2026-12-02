// src/lib/publicReadingRelease2029.js
var PUBLIC_READING_PROFILE_ID = "public-reading-20261101";
var PUBLIC_READING_RELEASE = "public-reading-20261101" === PUBLIC_READING_PROFILE_ID;
var PUBLIC_READING_PRODUCTION_ARTIFACT = PUBLIC_READING_RELEASE && typeof __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__ !== "undefined" && __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__ === true;
var PUBLIC_HISTORICAL_LECTURE_PATHS = Object.freeze([
  "/\u05DE\u05E9\u05D9\u05D7-\u05D1\u05E9\u05E0\u05EA-\u05D4\u05EA\u05E9\u05E2\u05D5",
  "/\u05DE\u05E9\u05D9\u05D7-\u05D1\u05E9\u05E0\u05EA-\u05D4\u05EA\u05E9\u05E2\u05D5/\u05DE\u05EA\u05D9-\u05E9\u05E0\u05EA-\u05D4\u05D2\u05D0\u05D5\u05DC\u05D4",
  "/\u05D4\u05D5\u05DB\u05D7\u05D5\u05EA-\u05DC\u05D0\u05DE\u05D9\u05EA\u05D5\u05EA-\u05D4\u05EA\u05D5\u05E8\u05D4-\u05DE\u05E9\u05DE\u05D9\u05DD"
]);
var LEGACY_TAXONOMY_ALIASES = Object.freeze({
  "/category/\u05E1\u05E8\u05D8": "/category/\u05D5\u05D9\u05D3\u05D0\u05D5",
  "/category/\u05E1\u05D5\u05D3-\u05D4\u05D0\u05D5\u05EA\u05D9\u05D5\u05EA": "/category/\u05E1\u05D5\u05D3-\u05D4\u05D0\u05D5\u05EA\u05D9\u05D5\u05EA-\u05D5\u05D4\u05DE\u05E1\u05E4\u05E8\u05D9\u05DD",
  "/tag/\u05D0\u05E8\u05D9-\u05E0\u05D5\u05D5\u05D4": "/tag/\u05D0\u05E8\u05D9\u05E7-\u05E0\u05D5\u05D5\u05D4",
  "/tag/\u05D4\u05E8\u05D1-\u05E6\u05D9\u05D5\u05DF-\u05D1\u05E8\u05DB\u05D4-\u05D6\u05E6\u05DC": "/tag/\u05D4\u05E8\u05D1-\u05E6\u05D9\u05D5\u05DF-\u05D1\u05E8\u05DB\u05D4-\u05D6\u05E6%22\u05DC"
});
var externalSources = Object.freeze({
  "/464378687028017/videos/vb.464378687028017/727568620709021": "https://www.facebook.com/464378687028017/videos/727568620709021/",
  "/sod1820/videos/vb.617996338259568/1042960175763180": "https://www.facebook.com/sod1820/videos/1042960175763180/",
  // Same saved XFBML block binds relative video/cite paths to the explicit
  // facebook.com author profile and immutable video ID. Never infer a host
  // from a title or apply this conversion to arbitrary relative links.
  "/86AND26/videos/vb.103870716369907/801439149946390": "https://www.facebook.com/86AND26/videos/801439149946390/",
  "/k1820/videos/839307259461807": "https://www.facebook.com/k1820/videos/839307259461807/",
  "/k1820/videos/vb.617996338259568/839307259461807": "https://www.facebook.com/k1820/videos/839307259461807/"
});
var registeredExternalSources = new Set(Object.values(externalSources));
var PUBLIC_TEMPORARILY_CLOSED_PATHS = Object.freeze([
  "/research",
  "/name",
  "/name-lab",
  "/spatial-gematria",
  "/verse-gematria",
  "/languages",
  "/cross",
  "/reality"
]);
var PUBLIC_REALITY_STREAM_2029 = Object.freeze({
  title: "\u05D6\u05E8\u05DD \u05D4\u05DE\u05E6\u05D9\u05D0\u05D5\u05EA",
  description: "\u05EA\u05DE\u05D5\u05E0\u05D5\u05EA \u05D5\u05E8\u05DE\u05D6\u05D9\u05DD \u05E9\u05E4\u05D5\u05E8\u05E1\u05DE\u05D5 \u05D1\u05D2\u05DC\u05E8\u05D9\u05D5\u05EA. \u05DE\u05DB\u05DC \u05EA\u05DE\u05D5\u05E0\u05D4 \u05D1\u05D6\u05E8\u05DD \u05D0\u05E4\u05E9\u05E8 \u05DC\u05E4\u05EA\u05D5\u05D7 \u05D0\u05EA \u05D4\u05DE\u05E7\u05D5\u05E8 \u05E9\u05DC\u05D4."
});
var PUBLIC_READING_OPEN_ROUTES = Object.freeze(["/", "/world", "/post", "/number", "/gematria", "/gallery", "/map", "/privacy"]);

// src/lib/publicReadingTelemetry2029.js
function readingTelemetryPath(value) {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") || value.startsWith("//")) return null;
  let path;
  try {
    path = decodeURIComponent(value.split(/[?#]/, 1)[0]).replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
  if (path.startsWith("//") || /[\\\u0000-\u001f\u007f?#]/.test(path)) return null;
  if (/^\/(?:api|auth|admin|login|me|profile|traffic|reports|editor|edit|unsubscribe|updates|credits|buy)(?:\/|$)/i.test(path) || /^\/2029\/(?:me|control|preview)(?:\/|$)/i.test(path) || /^\/community\/(?:researcher\/me|whatsapp)(?:\/|$)/i.test(path)) return null;
  if (path === "/2029") return "/";
  if (path === "/\u05D4\u05D9\u05DB\u05DC") return "/heichal";
  if (/^\/(?:2029\/)?(?:calculator|gematria)(?:\/viral)?$/.test(path)) return "/gematria";
  if (/^\/(?:2029\/)?posts?$/.test(path)) return "/post";
  if (/^\/old-wordpress-post(?:-[a-z0-9-]+)?$/i.test(path)) return "/post/:item";
  const number = /^\/(?:2029\/)?number(?:\/([^/]+))?$/.exec(path);
  if (number) return number[1] ? "/number/:value" : "/number";
  if (path === "/community/chat" || path === "/community/calculator") return path;
  for (const family of ["post", "tag", "category", "topic", "book", "video", "researcher", "number"])
    if (path.startsWith("/" + family + "/") && path.split("/").length === 3) return "/" + family + (family === "number" ? "/:value" : "/:item");
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 0) return "/";
  if (/[^\x00-\x7f]/.test(segments[0])) return "/post/:item";
  const safeSegment = /^[a-z0-9][a-z0-9-]{0,63}$/i;
  if (segments.some((segment) => !safeSegment.test(segment))) return "/" + segments[0].toLowerCase() + (segments.length > 1 ? "/:item" : "");
  if (segments.length === 1) return "/" + segments[0].toLowerCase();
  return "/" + segments[0].toLowerCase() + "/:item";
}
function readingEngagementBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).sort().join(",") !== "p_app_context,p_event_type,p_is_bot,p_path,p_props,p_session_id,p_sod_id,p_surface" || body.p_sod_id !== null || body.p_session_id !== null || body.p_is_bot !== false || body.p_surface !== "page" || body.p_event_type !== "engagement" || typeof body.p_path !== "string" || readingTelemetryPath(body.p_path) !== body.p_path || !["facebook", "instagram", "whatsapp", "telegram", "line", "chrome-ios", "edge", "opera", "firefox", "android-webview", "chrome", "safari", "other"].includes(body.p_app_context)) return false;
  const p = body.p_props;
  if (!p || typeof p !== "object" || Array.isArray(p) || Object.keys(p).sort().join(",") !== "engaged_ms,engagement_version,flush_reason,idle_threshold_ms,max_scroll_pct,visible_ms" || ![1, 2].includes(p.engagement_version) || !["route_change", "pagehide"].includes(p.flush_reason)) return false;
  const bounded = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;
  return bounded(p.visible_ms, 864e5) && bounded(p.engaged_ms, 864e5) && p.engaged_ms <= p.visible_ms && bounded(p.max_scroll_pct, 100) && Number.isSafeInteger(p.idle_threshold_ms) && p.idle_threshold_ms >= 1e3 && p.idle_threshold_ms <= 6e5;
}
function readingActionSpec() {
  const T = "token", B = "bool", I = "int";
  return {
    ...globalThis.sodSpecs,
    activity_2029: {
      events: ["typing", "search", "compute", "select", "save", "share", "view"],
      fields: { operation_id: T, method: T, number: I, word_id: T, section: T }
    },
    calculator_2029: {
      events: [
        "calculator_view",
        "result_selected",
        "first_compute",
        "new_compute_from_share",
        "raziel_opened",
        "method_opened",
        "share_created",
        "classic_tile_opened",
        "words_bar_pick",
        "equals_preview_phrase_opened",
        "shared_result_opened",
        "ai_analysis_requested"
      ],
      fields: { surface: T, method: T, entry: T, kind: T, channel: T, reason: T, from_share: B, has_discovery: B, count: I, expression_length: I }
    },
    entry_2029: { events: "token", fields: {
      entry_surface: T,
      arrival: T,
      concept_key: T,
      layer: T,
      action_id: T,
      target_surface: T,
      availability: T,
      mode: T,
      guided_id: T,
      ms_bucket: T,
      manifest_version: I,
      step_index: I
    } },
    journey_2029: { events: "token", fields: { journey_kind: T, journey_mode: T, source_surface: T, root_type: T, has_path: B } },
    share: { events: ["share"], fields: { platform: T } },
    join: { events: ["click"], fields: { surface: T } },
    arrival: { events: ["source"], fields: { source: T, tag: T, tagged: B } },
    content: { events: ["view"], fields: { kind: T, item_id: I } },
    // ELS searches from the code tool: kind/scope/skip only (never the term or an account id). Same entry in ingest_event (proposal 20261118210000).
    els: { events: ["search", "cross_search", "ui_action", "operation_started", "operation_phase", "operation_finished", "cancel_requested"], fields: { kind: T, scope: T, skip: I, mode: T, region: T, control: T, control_index: I, gesture: T, operation: T, operation_id: T, phase: T, outcome: T, elapsed_ms: I, count: I } }
  };
}
function readingActionProps(surface, eventType, props) {
  const spec = readingActionSpec()[surface];
  if (!spec || typeof eventType !== "string") return null;
  if (Array.isArray(spec.events) ? !spec.events.includes(eventType) : !/^[a-z][a-z0-9_]{0,47}$/.test(eventType)) return null;
  const out = { action_version: 1 };
  const source = props && typeof props === "object" && !Array.isArray(props) ? props : {};
  for (const [key, kind] of Object.entries(spec.fields)) {
    const value = source[key];
    if (value === void 0 || value === null) continue;
    if (kind === "token" && typeof value === "string" && /^[a-z0-9][a-z0-9_:.-]{0,47}$/i.test(value)) out[key] = value.toLowerCase();
    else if (kind === "bool" && typeof value === "boolean") out[key] = value;
    else if (kind === "int" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 1e12 && String(value).trim() !== "") out[key] = Number(value);
  }
  return out;
}
function readingActionBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).sort().join(",") !== "p_app_context,p_event_type,p_is_bot,p_path,p_props,p_session_id,p_sod_id,p_surface" || body.p_sod_id !== null || body.p_session_id !== null || body.p_is_bot !== false || typeof body.p_path !== "string" || readingTelemetryPath(body.p_path) !== body.p_path || !["facebook", "instagram", "whatsapp", "telegram", "line", "chrome-ios", "edge", "opera", "firefox", "android-webview", "chrome", "safari", "other"].includes(body.p_app_context)) return false;
  const spec = readingActionSpec()[body.p_surface];
  if (!spec || typeof body.p_event_type !== "string" || (Array.isArray(spec.events) ? !spec.events.includes(body.p_event_type) : !/^[a-z][a-z0-9_]{0,47}$/.test(body.p_event_type))) return false;
  const p = body.p_props;
  if (!p || typeof p !== "object" || Array.isArray(p) || p.action_version !== 1 || JSON.stringify(p).length > 800) return false;
  for (const [key, value] of Object.entries(p)) {
    if (key === "action_version") continue;
    const kind = spec.fields[key];
    if (kind === "token" ? !(typeof value === "string" && /^[a-z0-9][a-z0-9_:.-]{0,47}$/.test(value)) : kind === "bool" ? typeof value !== "boolean" : kind === "int" ? !(Number.isSafeInteger(value) && value >= 0 && value <= 1e12) : true) return false;
  }
  return true;
}
function readingMeasurementPath(value) {
  const family = readingTelemetryPath(value);
  if (!family) return null;
  let path;
  try {
    path = decodeURIComponent(value.split(/[?#]/, 1)[0]).replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
  if (/^\/(?:post|tag|category|book|video)\/[\p{L}\p{N}_-]{1,256}$/u.test(path) || /^\/number\/[^/]{1,128}$/u.test(path)) return path;
  if (family === "/post/:item" && /[^\x00-\x7f]/.test(path) && /^\/[\p{L}\p{N}_-]{1,256}$/u.test(path)) return "/post" + path;
  return family;
}
function readingMeasurementBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).sort().join(",") !== "p_app_context,p_event_type,p_is_bot,p_path,p_props,p_session_id,p_sod_id,p_surface" || body.p_is_bot !== false || readingTelemetryPath(body.p_path) !== body.p_path || !["facebook", "instagram", "whatsapp", "telegram", "line", "chrome-ios", "edge", "opera", "firefox", "android-webview", "chrome", "safari", "other"].includes(body.p_app_context)) return false;
  const id = (value) => value === null || typeof value === "string" && /^[a-z0-9-]{8,64}$/i.test(value);
  if (!id(body.p_sod_id) || !id(body.p_session_id)) return false;
  const p = body.p_props, m = p?.measurement;
  if (!p || Array.isArray(p) || !m || Array.isArray(m) || Object.keys(m).sort().join(",") !== "page_path,version,visitor_id" || m.version !== 2 || !id(m.visitor_id) || typeof m.page_path !== "string" || m.page_path.length > 512 || readingMeasurementPath(m.page_path) !== m.page_path || readingTelemetryPath(m.page_path) !== body.p_path) return false;
  const props = { ...p };
  delete props.measurement;
  const anonymous = { ...body, p_sod_id: null, p_session_id: null, p_props: props };
  if (body.p_surface === "page" && body.p_event_type === "view") return Object.keys(props).length === 0 || Object.keys(props).length === 1 && props.page_views_version === 6;
  return readingEngagementBody(anonymous) || readingActionBody(anonymous);
}

// fixture:supabase.js
var hit = (...args) => {
  globalThis.__closedEffects.push(args);
  return Promise.resolve({});
};
var supabase = { from: (table) => ({ insert: (body) => hit(table, body) }), rpc: hit };
var SUPABASE_URL = "https://fixture.invalid";
var SUPABASE_ANON = "fixture-anon";

// fixture:identity.js
var getSodId = () => "fixture-person";
var appContext = () => "browser";
var sessionId = () => "fixture-session";

// fixture:visitorId.js
var getVisitorId = () => {
  globalThis.__closedEffects.push(["visitor"]);
  return "fixture-visitor";
};

// src/lib/measurementAuth2029.js
var current = Object.freeze({ ready: false, userId: null, token: null });
function measurementAuth() {
  return current;
}

// src/lib/engagement.js
var ENGAGEMENT_CUTOVER_MS = Date.UTC(2026, 11, 3);
var RPC_URL = `${SUPABASE_URL}/rest/v1/rpc/ingest_event?apikey=${SUPABASE_ANON}`;
var activeTracker = null;
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (activeTracker) activeTracker.flush("pagehide");
  });
}

// src/lib/measurement2029.js
function captureMeasurement(path = globalThis.location?.pathname) {
  const auth = measurementAuth(), pagePath = readingMeasurementPath(path);
  if (!auth.ready || !pagePath) return null;
  return Object.freeze({
    auth,
    pagePath,
    path: readingTelemetryPath(pagePath),
    sodId: getSodId({ bridgeLegacy: false }),
    visitorId: getVisitorId(),
    sessionId: sessionId({ accountBoundary: auth.userId || "guest" }),
    appContext: appContext()
  });
}
function measurementBody(context, surface, eventType, props = {}) {
  if (!context) return null;
  const body = {
    p_sod_id: context.sodId,
    p_session_id: context.sessionId,
    p_path: context.path,
    p_app_context: context.appContext,
    p_surface: surface,
    p_event_type: eventType,
    p_is_bot: false,
    p_props: { ...props, measurement: { version: 2, visitor_id: context.visitorId, page_path: context.pagePath } }
  };
  return readingMeasurementBody(body) ? body : null;
}
function sendMeasurement(context, body, { keepalive = false, fetchFn = globalThis.fetch } = {}) {
  if (!context || !readingMeasurementBody(body)) return Promise.resolve(false);
  return Promise.resolve().then(() => fetchFn(`${SUPABASE_URL}/rest/v1/rpc/ingest_event`, {
    method: "POST",
    credentials: "omit",
    cache: "no-store",
    keepalive,
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${context.auth.token || SUPABASE_ANON}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })).then((response) => response.ok, () => false);
}

// src/lib/botVerdict.js
var BOT_UA = /bot|crawl|spider|slurp|googlebot|bingpreview|jetmon|uptime|monitor|headless|phantom|puppeteer|playwright|python|curl|wget|libwww|okhttp|java\/|go-http|facebookexternal|externalhit|preview|lighthouse|pagespeed|gtmetrix|semrush|ahrefs|mj12|dotbot|petalbot|dataprovider|scan|um-ic|feedfetch/i;
function serverBotVerdict() {
  try {
    const m = document.cookie.match(/(?:^|;\s*)vb=([a-z]+)/i);
    return m ? m[1].toLowerCase() !== "browser" : null;
  } catch {
    return null;
  }
}
function isBot() {
  const v = serverBotVerdict();
  if (v !== null) return v;
  try {
    return BOT_UA.test(navigator.userAgent || "") || navigator.webdriver === true;
  } catch {
    return false;
  }
}

// src/lib/events.js
function param(name) {
  try {
    return new URLSearchParams(location.search).get(name);
  } catch {
    return null;
  }
}
function refHost() {
  try {
    if (!document.referrer) return null;
    const h = new URL(document.referrer).host;
    return h && h !== location.host ? h : null;
  } catch {
    return null;
  }
}
function device() {
  try {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "mobile" : "desktop";
  } catch {
    return null;
  }
}
function vcCountry() {
  try {
    const m = document.cookie.match(/(?:^|;\s*)vc=([A-Za-z]{2})/);
    return m ? m[1].toUpperCase() : null;
  } catch {
    return null;
  }
}
function via() {
  const p = param("via");
  if (p) return p;
  const src = param("src");
  if (src) return src;
  if (param("rid")) return "share";
  const s = param("utm_source");
  if (s) return s;
  const rh = refHost();
  if (!rh) return "direct";
  if (/google/i.test(rh)) return "google";
  if (/facebook|fb\./i.test(rh)) return "facebook";
  if (/instagram/i.test(rh)) return "instagram";
  if (/t\.co|twitter|x\.com/i.test(rh)) return "twitter";
  return "referral";
}
function utm() {
  try {
    const q = new URLSearchParams(location.search);
    const o = {};
    ["src", "utm_source", "utm_medium", "utm_campaign", "utm_content", "rid", "sid", "nlid"].forEach((k) => {
      const v = q.get(k);
      if (v) o[k] = v;
    });
    return Object.keys(o).length ? o : null;
  } catch {
    return null;
  }
}
function expCtx() {
  try {
    const s = sessionStorage.getItem("sod_exp_ctx");
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}
function emit(surface, eventType, opts = {}) {
  if (PUBLIC_READING_RELEASE) {
    emitPublicReadingAction(surface, eventType, opts);
    return;
  }
  if (!supabase) return;
  try {
    const country = vcCountry();
    const ex = expCtx();
    let props = opts.props ?? null;
    if (country) props = { ...props || {}, country };
    if (ex && surface !== "post_exp") props = { ...props || {}, experiment: ex.exp, variant: ex.variant };
    supabase.rpc("ingest_event", {
      p_sod_id: getSodId(),
      p_surface: surface,
      p_event_type: eventType,
      p_path: opts.path ?? (typeof location !== "undefined" ? location.pathname : null),
      p_ref_host: refHost(),
      p_via: opts.via ?? via(),
      p_app_context: appContext(),
      p_device: device(),
      p_session_id: sessionId(),
      p_journey_id: opts.journeyId ?? null,
      p_depth: opts.depth ?? null,
      p_utm: utm(),
      p_props: props,
      p_is_bot: isBot()
    }).then(() => {
    }).catch(() => {
    });
  } catch {
  }
}
function emitPublicReadingAction(surface, eventType, opts = {}) {
  try {
    if (!supabase || isBot()) return;
    const context = opts.measurementContext || captureMeasurement();
    const props = surface === "page" && eventType === "view" ? { page_views_version: 6 } : readingActionProps(surface, eventType, opts?.props);
    if (!context || !props) return;
    const body = measurementBody(context, surface, eventType, props);
    if (body) void sendMeasurement(context, body);
  } catch {
  }
}
var ARRIVAL_SOURCES = ["direct", "google", "facebook", "instagram", "twitter", "whatsapp", "telegram", "youtube", "tiktok", "share", "newsletter", "referral"];
function emitPublicArrivalOnce(context = captureMeasurement()) {
  if (!PUBLIC_READING_RELEASE || !context?.sessionId) return false;
  try {
    if (sessionStorage.getItem("sod_arrival_2029") === context.sessionId) return false;
    sessionStorage.setItem("sod_arrival_2029", context.sessionId);
  } catch {
    return false;
  }
  const raw = String(via() || "direct").toLowerCase();
  const source = ARRIVAL_SOURCES.includes(raw) ? raw : /^(?:wa|whatsapp)/.test(raw) ? "whatsapp" : /^(?:fb|facebook)/.test(raw) ? "facebook" : /^(?:ig|insta)/.test(raw) ? "instagram" : /^(?:nl|newsletter|mail)/.test(raw) ? "newsletter" : /^(?:yt|youtube)/.test(raw) ? "youtube" : /^(?:tg|telegram)/.test(raw) ? "telegram" : "referral";
  const tag = param("src");
  emit("arrival", "source", { measurementContext: context, props: { source, tag: tag && /^[a-z0-9][a-z0-9_-]{0,31}$/i.test(tag) ? tag : null, tagged: Boolean(tag || param("utm_source")) } });
  return true;
}
export {
  emit,
  emitPublicArrivalOnce,
  isBot
};
