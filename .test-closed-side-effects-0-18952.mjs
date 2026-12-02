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

// fixture:supabase.js
var hit = (...args) => {
  globalThis.__closedEffects.push(args);
  return Promise.resolve({});
};
var supabase = { from: (table) => ({ insert: (body) => hit(table, body) }), rpc: hit };
var SUPABASE_URL = "https://fixture.invalid";
var SUPABASE_ANON = "fixture-anon";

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
var _suppressed = /* @__PURE__ */ Object.create(null);
function noteSuppressed(sink) {
  _suppressed[sink] = (_suppressed[sink] || 0) + 1;
}
function sideEffectAllowed(sink) {
  let bot = false;
  try {
    bot = isBot();
  } catch {
    bot = false;
  }
  if (bot) {
    noteSuppressed(sink);
    return false;
  }
  return true;
}

// src/lib/marketing.js
var META_PIXEL_ID = "fixture-meta";
var GOOGLE_ADS_ID = "AW-fixture";
var META_ENABLED = !!META_PIXEL_ID;
var CAPI_URL = "https://linswmnnkjxvweumprav.supabase.co/functions/v1/meta-capi";
var META_STD = {
  subscribe: "Lead",
  // הרשמה לרשימת התפוצה (אימות מייל)
  members_signup: "CompleteRegistration",
  // הצטרפות לבני ההיכל
  contact: "Contact"
  // share — אין אירוע סטנדרטי במטא; יישלח כ-trackCustom "Share".
  // app_install — אין אירוע סטנדרטי במטא; יישלח כ-trackCustom "app_install".
};
var ADS_LABELS = {};
function genEventId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}
function getCookie(name) {
  if (typeof document === "undefined") return void 0;
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : void 0;
}
function sendCAPI(eventName, eventId, params = {}) {
  if (!META_ENABLED || typeof fetch === "undefined") return;
  try {
    fetch(CAPI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_name: eventName,
        event_id: eventId,
        // Origin and path only: queries and fragments (searches, expressions, share state) never leave the browser (privacy projection).
        event_source_url: typeof location !== "undefined" ? location.origin + location.pathname : void 0,
        fbp: getCookie("_fbp"),
        fbc: getCookie("_fbc"),
        custom_data: params
      }),
      keepalive: true
      // נשלח גם אם המשתמש עוזב את הדף
    }).catch(() => {
    });
  } catch {
  }
}
function trackConversion(name, params = {}) {
  if (typeof window === "undefined") return;
  if (window.gtag) window.gtag("event", name, params);
  if (META_ENABLED) {
    const metaName = META_STD[name] || name;
    const eventId = genEventId();
    if (window.fbq) {
      if (META_STD[name]) window.fbq("track", metaName, params, { eventID: eventId });
      else window.fbq("trackCustom", metaName, params, { eventID: eventId });
    }
    sendCAPI(metaName, eventId, params);
  }
  if (GOOGLE_ADS_ID && window.gtag && ADS_LABELS[name]) {
    window.gtag("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${ADS_LABELS[name]}` });
  }
}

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

// src/lib/runtimeErrorCapture.js
var RUNTIME_ERROR_LIMITS = Object.freeze({
  perSession: 10,
  // סה"כ דיווחים לטעינת-דף
  perMinute: 3,
  // קצב
  perFingerprint: 1
  // אותה שגיאה מדווחת פעם אחת בלבד
});
var RUNTIME_ERROR_FIELD_LIMITS = Object.freeze({ message: 240, name: 80, source: 160, route: 160, stack: 600 });
var IGNORED = /ResizeObserver loop|Script error\.?$|Non-Error promise rejection/i;
function sanitizeRoute(value, max = RUNTIME_ERROR_FIELD_LIMITS.route) {
  let s = String(value ?? "");
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "");
  s = s.split(/[?#]/)[0];
  return s.slice(0, max);
}
function sanitizeText(value, max = RUNTIME_ERROR_FIELD_LIMITS.message) {
  let s = String(value ?? "");
  s = s.replace(/https?:\/\/[^\s"'<>)]+/gi, (u) => sanitizeRoute(u) || "[url]");
  s = s.replace(/[?&][\w.%-]+=[^\s&"'<>)]*/g, "");
  s = s.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]");
  s = s.replace(/\b(?:eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*|[A-Za-z0-9_-]{32,})\b/g, "[token]");
  s = s.replace(/\b\d{7,}\b/g, "[num]");
  return s.replace(/\s+/g, " ").trim().slice(0, max);
}
function buildIncidentMeta(message, meta = {}) {
  const L = RUNTIME_ERROR_FIELD_LIMITS;
  const out = { message: sanitizeText(message || "unknown", L.message) };
  if (meta.name) out.name = sanitizeText(meta.name, L.name);
  if (meta.source) out.source = sanitizeRoute(meta.source, L.source);
  if (Number.isFinite(meta.line)) out.line = meta.line;
  if (Number.isFinite(meta.col)) out.col = meta.col;
  if (meta.component_stack) out.component_stack = sanitizeText(meta.component_stack, L.stack);
  return out;
}
function fingerprint(kind, message, source) {
  return `${kind}|${String(message || "").slice(0, 160)}|${String(source || "").slice(0, 120)}`;
}
function createRuntimeErrorCapture(report, now = () => Date.now()) {
  const seen = /* @__PURE__ */ new Set();
  let total = 0;
  let windowStart = 0;
  let inWindow = 0;
  return function capture(kind, message, meta = {}) {
    try {
      const msg = sanitizeText(message || "unknown", RUNTIME_ERROR_FIELD_LIMITS.message);
      if (IGNORED.test(msg)) return false;
      const fp = fingerprint(kind, msg, meta.source);
      if (seen.has(fp)) return false;
      if (total >= RUNTIME_ERROR_LIMITS.perSession) return false;
      const t = now();
      if (t - windowStart >= 6e4) {
        windowStart = t;
        inWindow = 0;
      }
      if (inWindow >= RUNTIME_ERROR_LIMITS.perMinute) return false;
      seen.add(fp);
      total++;
      inWindow++;
      report(kind, msg, buildIncidentMeta(msg, meta));
      return true;
    } catch {
      return false;
    }
  };
}
var shared = null;
function getSharedCapture(report, win = typeof window !== "undefined" ? window : null) {
  if (shared) return shared;
  shared = createRuntimeErrorCapture((kind, message, meta) => {
    const route = sanitizeRoute(win?.location?.pathname ?? "");
    report("runtime_error", route || null, kind, meta);
  });
  return shared;
}
var installed = false;
function installRuntimeErrorCapture(report, win = typeof window !== "undefined" ? window : null) {
  if (installed || !win?.addEventListener) return false;
  installed = true;
  const capture = getSharedCapture(report, win);
  win.addEventListener("error", (e) => {
    if (!e || !e.message) return;
    capture("window_error", e.message, {
      name: e.error?.name || "Error",
      source: e.filename || "",
      line: e.lineno ?? null,
      col: e.colno ?? null
    });
  });
  win.addEventListener("unhandledrejection", (e) => {
    const r = e?.reason;
    capture("unhandled_rejection", r?.message ?? (typeof r === "string" ? r : "unhandled rejection"), {
      name: r?.name || "Rejection"
    });
  });
  return true;
}

// src/lib/tracking.js
var pending = /* @__PURE__ */ new Map();
function track(section, slug = null, eventType = "view", meta = null) {
  if (PUBLIC_READING_RELEASE) {
    if (section === "runtime_error") {
      try {
        console.warn(
          "SOD1820 runtime incident",
          sanitizeRoute(slug),
          eventType,
          buildIncidentMeta(meta?.message, meta || {})
        );
      } catch {
      }
      return;
    }
    return trackPublicReading(section, eventType, meta);
  }
  if (!supabase) return;
  if (!sideEffectAllowed("visitor_events")) return;
  const key = `${section}:${slug ?? ""}:${eventType}`;
  if (eventType === "view") {
    if (pending.has(key)) return;
    pending.set(key, setTimeout(() => {
      pending.delete(key);
    }, 2e3));
  }
  try {
    emit(section, eventType, { props: slug || meta ? { slug: slug ?? null, ...meta || {} } : null });
  } catch {
  }
}
function trackPublicReading(section, eventType, meta) {
  try {
    emit(section, eventType, { props: meta || null });
  } catch {
  }
}
var trackShare = (platform, slug, extraMeta = null) => {
  if (PUBLIC_READING_RELEASE) return track("share", null, "share", { platform });
  const m = (() => {
    try {
      return appMeta();
    } catch {
      return {};
    }
  })();
  track("share", slug, "share", { platform, ...m, ...extraMeta || {} });
  try {
    trackConversion("share", { platform, source: m.source, device: m.device });
  } catch {
  }
  try {
    supabase?.rpc("award_share_credit");
  } catch {
  }
};
var trackImageClick = (imageId, value) => track("reality-stream", null, "image_click", { image_id: imageId, value });
function trackStreamEntry(prev = null) {
  let explicit = null;
  try {
    explicit = new URLSearchParams(window.location.search).get("from");
  } catch {
  }
  const entry_kind = explicit ? explicit : prev == null ? "direct/external" : prev === "/" ? "home" : prev.startsWith("/number") ? "number-page" : prev.startsWith("/archive") ? "internal-archive" : "internal-page";
  track("reality-stream", null, "enter", { entry_kind, from: prev || null, explicit: !!explicit });
}
var trackAi = (kind, where = null) => track("ai", kind, "use", { where });
var trackJourneyStep = (from, to, { via: via2 = null, surface = null } = {}) => {
  let ai_log = null, ai_subject = null;
  try {
    const l = typeof window !== "undefined" ? window.__sodAiLog : null;
    if (l && Date.now() - l.at < 10 * 60 * 1e3) {
      ai_log = l.id ?? null;
      ai_subject = l.subject || null;
    }
  } catch {
  }
  return track(
    "journey_trace",
    to != null ? String(to).slice(0, 120) : null,
    "step",
    { from: from != null ? String(from).slice(0, 120) : null, via: via2, surface, ...ai_log ? { ai_log, ai_subject } : {} }
  );
};
var trackWhatsapp = (slug) => trackShare("whatsapp", slug);
var trackWhatsappJoin = (surface = null) => {
  if (PUBLIC_READING_RELEASE) return track("join", null, "click", { surface: surface || null });
  track("join", "whatsapp-group", "click", { surface: surface || null });
  try {
    trackConversion("whatsapp_join_click", { surface: surface || null });
  } catch {
  }
};
var trackRareSearch = (query, meta = null) => track("search", query != null ? String(query).slice(0, 120) : null, "rare", meta || void 0);
function isStandalone() {
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  } catch {
  }
  return window.navigator?.standalone === true;
}
function deviceInfo() {
  const ua = window.navigator?.userAgent || "";
  let browser = "\u05D0\u05D7\u05E8";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/samsungbrowser/i.test(ua)) browser = "Samsung";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/crios|chrome/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua)) browser = "Safari";
  let os = "\u05D0\u05D7\u05E8";
  if (/android/i.test(ua)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/mac os|macintosh/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";
  const device2 = /android|iphone|ipad|ipod|mobile/i.test(ua) ? "mobile" : "desktop";
  return { browser, os, device: device2 };
}
function campaignTag() {
  try {
    const q = new URLSearchParams(window.location.search);
    const raw = q.get("utm_source") || q.get("src");
    return raw ? raw.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}
function normalizeSource(raw) {
  const v = (raw || "").toLowerCase();
  if (/^(ig|insta|instagram)/.test(v)) return "instagram";
  if (/^(fb|facebook)/.test(v)) return "facebook";
  if (/^(wa|whatsapp)/.test(v)) return "whatsapp";
  if (/^(tg|telegram)/.test(v)) return "telegram";
  if (/^(yt|youtube)/.test(v)) return "youtube";
  return v;
}
function sourceInfo() {
  const tag = campaignTag();
  if (tag) return normalizeSource(tag);
  const ref = typeof document !== "undefined" && document.referrer || "";
  if (!ref) return "\u05D9\u05E9\u05D9\u05E8";
  if (/facebook|fb\./i.test(ref)) return "facebook";
  if (/whatsapp|wa\.me/i.test(ref)) return "whatsapp";
  if (/t\.me|telegram/i.test(ref)) return "telegram";
  if (/instagram/i.test(ref)) return "instagram";
  if (/google/i.test(ref)) return "google";
  try {
    return new URL(ref).hostname;
  } catch {
    return "\u05D0\u05D7\u05E8";
  }
}
function appMeta() {
  return { ...deviceInfo(), source: sourceInfo() };
}
function captureArrivalSource() {
  if (PUBLIC_READING_RELEASE) return;
  if (typeof window === "undefined" || !supabase) return;
  try {
    if (sessionStorage.getItem("sod_src")) return;
    sessionStorage.setItem("sod_src", "1");
  } catch {
  }
  const tag = campaignTag();
  const source = sourceInfo();
  const landing = window.location.pathname.replace(/^\//, "") || "home";
  try {
    sessionStorage.setItem("sod_land", JSON.stringify({ landing, source }));
  } catch {
  }
  track("arrival", null, "source", { source, tag: tag || null, tagged: !!tag, landing });
}
var ACQ_FIRST = "sod_acq_first";
var ACQ_LAST = "sod_acq_last";
function externalReferrer() {
  try {
    const ref = typeof document !== "undefined" && document.referrer || "";
    if (!ref) return null;
    const host = new URL(ref).hostname;
    return /(^|\.)sod1820\.co\.il$/i.test(host) ? null : host;
  } catch {
    return null;
  }
}
function currentTouch() {
  const tag = campaignTag();
  let rid = null;
  try {
    rid = new URLSearchParams(window.location.search).get("rid");
  } catch {
  }
  let landing = "home";
  try {
    landing = window.location.pathname.replace(/^\//, "") || "home";
  } catch {
  }
  return {
    channel: tag ? normalizeSource(tag) : sourceInfo(),
    // whatsapp/facebook/google/ישיר…
    tag: tag || null,
    // התג הדק (wa/fb-code/ig…) — פילוח ברמת-ערוץ
    tagged: !!tag,
    // אמין (תיוג מפורש) מול מנוחש מ-referrer
    rid: rid || null,
    // מזהה-המשתף — מי שלח את הקישור
    ref: externalReferrer(),
    // דומיין-מפנה חיצוני (google/…)
    landing,
    at: (/* @__PURE__ */ new Date()).toISOString()
  };
}
var _firstEverVisit = false;
try {
  _firstEverVisit = typeof localStorage !== "undefined" && !localStorage.getItem("sod_acq_first");
} catch {
  _firstEverVisit = false;
}
function captureAcquisition() {
  if (PUBLIC_READING_RELEASE) return;
  if (typeof window === "undefined") return;
  try {
    const t = currentTouch();
    const real = t.tagged || !!t.rid || !!t.ref;
    const hadFirst = !!localStorage.getItem(ACQ_FIRST);
    _firstEverVisit = !hadFirst;
    if (!hadFirst) localStorage.setItem(ACQ_FIRST, JSON.stringify(t));
    if (real) localStorage.setItem(ACQ_LAST, JSON.stringify(t));
  } catch {
  }
}
function isSearchLanding() {
  return !!externalReferrer();
}
function isFreshSearchLanding() {
  return _firstEverVisit && isSearchLanding();
}
function getAcquisition() {
  try {
    const first = JSON.parse(localStorage.getItem(ACQ_FIRST) || "null");
    const last = JSON.parse(localStorage.getItem(ACQ_LAST) || "null") || first;
    return first || last ? { first, last } : null;
  } catch {
    return null;
  }
}
function sourceUrl(path = "/", src = "ig") {
  try {
    const origin = typeof window !== "undefined" && window.location.origin || "https://sod1820.co.il";
    const u = new URL(path, origin);
    u.searchParams.set("src", src);
    return u.toString();
  } catch {
    return path;
  }
}
function trackOncePerSession(flag, eventType, meta) {
  try {
    if (sessionStorage.getItem(flag)) return;
    sessionStorage.setItem(flag, "1");
  } catch {
  }
  track("app", null, eventType, meta);
}
var appInstallInited = false;
function initAppInstallTracking() {
  if (PUBLIC_READING_RELEASE) return;
  if (appInstallInited || typeof window === "undefined") return;
  appInstallInited = true;
  window.addEventListener("beforeinstallprompt", () => {
    trackOncePerSession("sod_app_offer", "offer", appMeta());
  });
  window.addEventListener("appinstalled", () => {
    const m = appMeta();
    markInstalledOnce("real", m);
  });
  if (isStandalone()) {
    trackOncePerSession("sod_app_launched", "launch", appMeta());
    markInstalledOnce("inferred", appMeta());
  }
}
function markInstalledOnce(kind, meta) {
  try {
    if (localStorage.getItem("sod_app_installed")) return;
    localStorage.setItem("sod_app_installed", "1");
  } catch {
    if (kind === "inferred") return;
  }
  const m = { ...meta, ...kind === "inferred" ? { inferred: true } : {} };
  track("app", null, "install", m);
  trackConversion("app_install", m);
}
var initRuntimeErrorCapture = () => installRuntimeErrorCapture(track);
var reportRuntimeIncident = (kind, message, meta = {}) => getSharedCapture(track)(kind, message, meta);
export {
  appMeta,
  captureAcquisition,
  captureArrivalSource,
  getAcquisition,
  getVisitorId,
  initAppInstallTracking,
  initRuntimeErrorCapture,
  isFreshSearchLanding,
  isSearchLanding,
  isStandalone,
  reportRuntimeIncident,
  sourceUrl,
  track,
  trackAi,
  trackImageClick,
  trackJourneyStep,
  trackRareSearch,
  trackShare,
  trackStreamEntry,
  trackWhatsapp,
  trackWhatsappJoin
};
