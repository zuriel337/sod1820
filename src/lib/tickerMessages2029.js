// The owner's own lines in the running bar. They live in the existing manual table (ticker_messages): a new line needs no new release of the site.
// A line stays 48 hours from publication (ZURIEL 23.12.2026). A longer stay is an owner decision, listed here by the row's number.
import { supabase } from "./supabase.js";

export const TICKER_MESSAGE_HOURS = 48;
export const TICKER_LONGER_HOURS = { 12: 96 }; // ZURIEL 28.12.2026: the line on 683 stays four days
const CACHE_MS = 5 * 60 * 1000;

export function liveTickerMessages(rows, now = Date.now()) {
  return (rows || []).filter(row => {
    const from = Date.parse(row.created_at);
    const until = from + (TICKER_LONGER_HOURS[row.id] || TICKER_MESSAGE_HOURS) * 3600000;
    return row.is_active !== false && String(row.text || "").trim() && from <= now && now < until;
  }).sort((a, b) => (b.priority || 0) - (a.priority || 0) || Date.parse(b.created_at) - Date.parse(a.created_at))
    // The words stay exactly as given; a line break becomes a dot, because the bar is one line.
    .map(row => ({ id: row.id, text: String(row.text).trim().replace(/\s*\n+\s*/g, " · "), to: /^\/(?!\/)/.test(row.link_url || "") ? row.link_url : null }));
}

// One read shared by every page of a visit: the bar is remounted on each navigation.
let held = null, heldAt = 0;
export function readTickerMessages2029(now = Date.now()) {
  if (held && now - heldAt < CACHE_MS) return held.then(rows => liveTickerMessages(rows));
  heldAt = now;
  held = Promise.resolve(supabase.from("ticker_messages").select("*").eq("is_active", true).order("priority", { ascending: false }).limit(10))
    .then(({ data, error }) => { if (error) throw error; return data || []; });
  held.catch(() => { held = null; });
  return held.then(rows => liveTickerMessages(rows), () => []);
}
