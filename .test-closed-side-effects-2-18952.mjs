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
var GOOGLE_ADS_ENABLED = !!GOOGLE_ADS_ID;
var CAPI_URL = "https://linswmnnkjxvweumprav.supabase.co/functions/v1/meta-capi";
var metaInited = false;
var adsInited = false;
function initMarketing() {
  if (typeof window !== "undefined" && !sideEffectAllowed("meta_pixel_init")) return;
  initMetaPixel();
  initGoogleAds();
}
function initMetaPixel() {
  if (metaInited || !META_PIXEL_ID || typeof window === "undefined") return;
  metaInited = true;
  !(function(f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function() {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", META_PIXEL_ID);
}
function initGoogleAds() {
  if (adsInited || !GOOGLE_ADS_ID || typeof window === "undefined") return;
  adsInited = true;
  if (!window.gtag) {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", /* @__PURE__ */ new Date());
  }
  window.gtag("config", GOOGLE_ADS_ID);
}
function trackMarketingPageview() {
  if (typeof window === "undefined") return;
  if (!sideEffectAllowed("meta_capi_pageview")) return;
  const eventId = genEventId();
  if (META_PIXEL_ID && window.fbq) window.fbq("track", "PageView", {}, { eventID: eventId });
  sendCAPI("PageView", eventId, {});
}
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
var trackSubscribe = (p) => trackConversion("subscribe", p);
var trackShare = (p) => trackConversion("share", p);
var trackMembersSignup = (p) => trackConversion("members_signup", p);
var trackContact = (p) => trackConversion("contact", p);
export {
  GOOGLE_ADS_ENABLED,
  META_ENABLED,
  initMarketing,
  trackContact,
  trackConversion,
  trackMarketingPageview,
  trackMembersSignup,
  trackShare,
  trackSubscribe
};
