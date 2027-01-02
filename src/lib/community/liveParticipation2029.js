// The opt-in live stream (ZURIEL 2.1.2027). Only an account that joined sends anything, only a completed action from a closed list,
// never in private research and never from a personal area. The server (supabase/proposed/living-palace-337-20270102) decides again.
// Until its functions exist every call answers "closed" and nothing is drawn.
import { isAnon } from "../privacy.js";
import { stayedPublic } from "../privacyHold.js";

export const JOINED_KEY = "sod-live-join"; // a hint that saves a call for everyone who did not join; the server holds the consent
export const LIVE_CONSENT_VERSION = 1;
export const LIVE_ACTION_NAMES = Object.freeze({
  calculator_compute: "חישוב", number_open: "מספר", cipher_search: "חיפוש צופן", hall_run: "היכל", book_open: "ספר", topic_open: "נושא",
});

// Pages whose completed searches may be shared. Anything else, including personal calculators and the life journey, stays out.
const SHARED_PATHS = /^\/(?:2029\/calculator|2029\/gematria\/|2029\/number\/|number\/|code(?:s)?(?:\/|$))/;
export const liveAllowedPath = pathname => SHARED_PATHS.test(String(pathname || ""));

export function liveRoomOfPath(pathname) {
  const p = String(pathname || "");
  if (/^\/(?:2029\/)?(?:calculator|gematria)(?:\/|$)/.test(p)) return "calculator";
  if (/^\/(?:2029\/)?number(?:\/|$)/.test(p)) return "number";
  if (/^\/(?:code|codes|els)(?:\/|$)/.test(p)) return "els";
  if (/^\/(?:heichal|%D7%94%D7%99%D7%9B%D7%9C|היכל)(?:\/|$)/i.test(p)) return "heichal";
  if (/^\/(?:books|book)(?:\/|$)/.test(p)) return "books";
  if (/^\/topic(?:\/|$)/.test(p)) return "topic";
  return null; // the whole palace
}

// A settled search becomes one shareable action; the site search is not on the list.
export function liveActionOfSearch(term, source) {
  const text = String(term || "").trim();
  if (!text) return null;
  if (source === "els") return { action: "cipher_search", text };
  if (source !== "gematria") return null;
  const digits = /^\d{1,7}$/.test(text) ? Number(text) : 0;
  return digits > 0 ? { action: "number_open", number: digits } : { action: "calculator_compute", text };
}

export function liveItemHref(item) {
  if (!item || item.masked) return null;
  if (item.action === "number_open") return item.number > 0 ? "/number/" + Number(item.number) : null;
  if (item.action === "book_open") return item.ref ? "/books/" + encodeURIComponent(item.ref) : null;
  if (item.action === "topic_open") return item.ref ? "/topic/" + encodeURIComponent(item.ref) : null;
  if (!item.label) return null;
  if (item.action === "cipher_search") return "/code?q=" + encodeURIComponent(item.label);
  if (item.action === "calculator_compute") return "/2029/calculator?q=" + encodeURIComponent(item.label);
  return item.action === "hall_run" ? "/heichal" : null;
}

const callServer = async (name, args) => (await import("../supabase.js")).supabase.rpc(name, args);
const remember = joined => { try { joined ? localStorage.setItem(JOINED_KEY, "1") : localStorage.removeItem(JOINED_KEY); } catch { /* storage refused */ } };
async function answer(rpc, name, args) {
  const result = await rpc(name, args);
  if (result?.error) throw Object.assign(new Error(result.error.message || name), { code: result.error.code });
  return result?.data;
}
const notThere = error => error?.code === "PGRST202" || error?.code === "42883";

export async function liveState({ rpc = callServer } = {}) {
  try {
    const state = (await answer(rpc, "live_participation_state_v1")) || { open: false };
    remember(state.joined === true);
    return state;
  } catch (error) { if (notThere(error)) return { open: false, joined: false }; throw error; }
}
export async function joinLive(mode, { rpc = callServer } = {}) {
  const state = await answer(rpc, "live_participation_join_v1", { p_mode: mode, p_consent_version: LIVE_CONSENT_VERSION });
  remember(true);
  return state;
}
export async function stopLive({ rpc = callServer } = {}) {
  remember(false); // first, so nothing else leaves this browser even if the call fails
  return answer(rpc, "live_participation_stop_v1", { p_hide_past: true });
}
export async function readLive(room, { rpc = callServer, limit = 20 } = {}) {
  try { return (await answer(rpc, "live_participation_feed_v1", { p_room: room, p_limit: limit })) || []; }
  catch (error) { if (notThere(error)) return []; throw error; }
}
export const removeLive = (id, { rpc = callServer } = {}) => answer(rpc, "live_participation_remove_v1", { p_id: id });

async function publish(args, rpc) {
  const data = await answer(rpc, "live_participation_publish_v1", { p_text: null, p_number: null, p_ref: null, ...args, p_private: false });
  if (data?.reason === "not_joined" || data?.reason === "sign_in") remember(false);
  return data?.published === true;
}

export async function shareSearch(term, source, since, { rpc = callServer, pathname = globalThis.location?.pathname } = {}) {
  const item = liveActionOfSearch(term, source);
  if (!item || !liveAllowedPath(pathname) || isAnon() || !stayedPublic(since)) return false;
  return publish({ p_action: item.action, p_text: item.text ?? null, p_number: item.number ?? null }, rpc);
}

// What a room reports as opened. The server shows a book or a topic only when it is public, with its own title.
export async function shareOpen(action, value, since, { rpc = callServer } = {}) {
  const v = String(value || "").trim();
  if (!v || !["hall_run", "book_open", "topic_open"].includes(action) || isAnon() || !stayedPublic(since)) return false;
  return publish({ p_action: action, ...(action === "hall_run" ? { p_text: v } : { p_ref: v }) }, rpc);
}
