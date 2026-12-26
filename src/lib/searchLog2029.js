// Private search wall writer (ZURIEL 21.11.2026). What a visitor typed in the gematria calculators, the Bible-code search and
// the site search is sent once it settles (not per keystroke) to log_search_2029: term, regular value, source. No identity is
// sent or stored. Bots and the anonymous mode ("חיפוש בלי שמירה") are never logged. Shown to admins only; never public.
import { supabase } from "./supabase.js";
import { isBot } from "./botVerdict.js";
import { calcGem } from "./gematriaCore.js";
import { isAnon } from "./privacy.js";
import { PUBLIC_WALL, noticeVersion } from "./publicNotice337.js";

export const SEARCH_SOURCES = Object.freeze(["gematria", "els", "site"]);
export const SEARCH_SETTLE_MS = 1500;
const timers = new Map(), lastSent = new Map();
let unavailable = false;

export const normalizeSearchTerm = term => String(term ?? "").replace(/\s+/g, " ").trim().slice(0, 120);

// The regular (רגיל) value from a method profile, when the caller has one.
export function regularValueOf(rows) {
  const row = Array.isArray(rows) ? rows.find(r => r?.methodKey === "רגיל" || r?.displayLabel === "רגיל") : null;
  const value = Number(row?.computedValue ?? row?.value);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function logSearch2029(term, value = null, source = "gematria", { rpc = (_name, args) => supabase.rpc("log_search_2029", args), trend = recordResearchTrend, settleMs = SEARCH_SETTLE_MS, wall = PUBLIC_WALL } = {}) {
  const t = normalizeSearchTerm(term);
  if (!SEARCH_SOURCES.includes(source) || !t || !/[א-תA-Za-z0-9]/.test(t)) return false;
  if (isBot() || isAnon()) return false;
  // The public wall: only a search made while the notice was on the screen. An unknown expression is shown there by its value alone, so the cipher sends its regular value too.
  const notice = (wall && source !== "site" && noticeVersion()) || null, sum = Number.isSafeInteger(value) ? value : notice ? calcGem(t) || null : null;
  clearTimeout(timers.get(source));
  timers.set(source, setTimeout(() => {
    timers.delete(source);
    if (lastSent.get(source) === t || isAnon()) return;
    lastSent.set(source, t);
    if (source !== "site") void Promise.resolve(trend(t, value)).catch(() => {});
    if (unavailable) return;
    Promise.resolve(rpc("log_search_2029", { p_term: t, p_value: sum, p_source: source, ...(notice && { p_notice: notice }) }))
      .then(result => { if (result?.error?.code === "PGRST202" || result?.status === 404) unavailable = true; }) // writer not applied yet: stop for this page life
      .catch(() => {}); // never breaks the page
  }, settleMs));
  return !unavailable;
}

// One settled public search, for the trends (floor of three different visitors, in SQL): its value, and the id of the expression when the site itself already published it.
// An expression that is not published leaves here as a number only; the text never leaves. Not in private research, not for bots, not retroactive.
export async function recordResearchTrend(term, value, { find = publicWord, send } = {}) {
  if (isBot() || isAnon()) return false;
  const digits = /^\d{1,5}$/.test(term), word = digits ? null : await find(term).catch(() => null);
  // The cipher gives no value: the regular one is computed here, by the same core table, from Hebrew letters only.
  const number = digits ? Number(term) : Number.isSafeInteger(value) ? value : word?.ragil ?? calcGem(term);
  if (!(number > 0)) return false;
  const record = send || (await import("./siteActivity2029.js")).recordSiteActivity;
  return record("select", { wordId: word?.id, number });
}
async function publicWord(term) {
  const { data } = await supabase.from("gematria_words").select("id,ragil").eq("phrase", term).eq("is_published", true).eq("is_verified", true).limit(1);
  return data?.[0] || null;
}
