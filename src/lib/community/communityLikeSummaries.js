// Like summaries for the Community rows: ONE batched read for every row that reached the screen in the same moment
// (community_like_summaries_v1, up to 40 messages), instead of one read per message. Deploy order: the client ships first;
// PGRST202 = the reader is not applied yet, and rows keep today's behavior (count only, direct like).
import { supabase } from "../supabase.js";
import { displayAvatarUrl } from "../avatar.js";
import { publicSpeakerName } from "../publicIdentity.js";

const BATCH_DELAY_MS = 40;
const BATCH_MAX = 40;
const FRESH_MS = 60_000;
const AVATAR_PX = 56;   // circles are 24-28 px; 2x for sharp screens. Public Storage images go through avatarThumb (displayAvatarUrl { size }).
const PROJECT_HOST = "linswmnnkjxvweumprav.supabase.co";

// Same allow-list as the database reader: public Storage objects of the site, the site's own domain, and Google sign-in photos.
// Any other address is not drawn (the initial-letter circle stays), even over https.
export function trustedLikerAvatar(value) {
  const safe = displayAvatarUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  const host = url.hostname.toLowerCase();
  const ok = (host === PROJECT_HOST && url.pathname.startsWith("/storage/v1/object/public/"))
    || host === "sod1820.co.il" || host === "www.sod1820.co.il" || /^lh[3-6]\.googleusercontent\.com$/.test(host);
  return ok ? displayAvatarUrl(safe, { size: AVATAR_PX }) : null;
}

export function likerAccount(name, avatarUrl) {
  return { name: publicSpeakerName(name), avatar: typeof avatarUrl === "string" ? trustedLikerAvatar(avatarUrl) : null };
}

function validSummary(value) {
  return value && typeof value === "object" && Number.isSafeInteger(value.total) && value.total >= 0 && typeof value.liked_by_me === "boolean"
    && Array.isArray(value.accounts) && value.accounts.length <= 4 && value.accounts.every(item => item && typeof item.name === "string");
}

const cache = new Map();   // `${principal}|${id}` -> { at, value }
let pending = new Map();   // key -> { id, principal, resolvers }
let timer = null;
let missing = false;

export function forgetLikeSummary(id) {
  for (const key of [...cache.keys()]) if (key.endsWith(`|${id}`)) cache.delete(key);
}
export function resetLikeSummariesForTest() { cache.clear(); pending = new Map(); missing = false; if (timer) clearTimeout(timer); timer = null; }

async function flush() {
  timer = null;
  const batch = pending; pending = new Map();
  const byPrincipal = new Map();
  for (const entry of batch.values()) {
    const list = byPrincipal.get(entry.principal) || [];
    list.push(entry);
    byPrincipal.set(entry.principal, list);
  }
  for (const entries of byPrincipal.values()) {
    for (let at = 0; at < entries.length; at += BATCH_MAX) {
      const chunk = entries.slice(at, at + BATCH_MAX);
      let result = { status: "failed" }, body = null;
      try {
        const { data, error } = await supabase.rpc("community_like_summaries_v1", { p_ids: chunk.map(entry => entry.id) });
        if (error?.code === "PGRST202") { missing = true; result = { status: "missing" }; }
        else if (!error && data && typeof data === "object" && !Array.isArray(data)) { body = data; result = { status: "ok" }; }
      } catch { /* failed stays */ }
      for (const entry of chunk) {
        const raw = body?.[entry.id];
        let answer = result;
        if (body) {
          if (validSummary(raw)) {
            const value = { total: raw.total, liked_by_me: raw.liked_by_me, accounts: raw.accounts.map(item => likerAccount(item.name, item.avatar_url)) };
            cache.set(`${entry.principal}|${entry.id}`, { at: Date.now(), value });
            answer = { status: "ok", data: value };
          } else answer = { status: raw === undefined ? "absent" : "failed" };
        }
        for (const resolve of entry.resolvers) resolve(answer);
      }
    }
  }
}

// principal = the viewer (member id or guest marker): liked_by_me belongs to it.
export function loadLikeSummary(id, principal) {
  if (missing) return Promise.resolve({ status: "missing" });
  const key = `${principal}|${id}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < FRESH_MS) return Promise.resolve({ status: "ok", data: hit.value });
  return new Promise(resolve => {
    const entry = pending.get(key) || { id, principal, resolvers: [] };
    entry.resolvers.push(resolve);
    pending.set(key, entry);
    if (!timer) timer = setTimeout(flush, BATCH_DELAY_MS);
  });
}
