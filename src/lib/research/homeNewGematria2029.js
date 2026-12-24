import { publicCreditName } from "../publicIdentity.js";
import { discoveryGroups } from "./discoveryCenter2029.js";

export const HOME_NEW_GEMATRIA_SHOWN = 3;
/** The owner sees everything that entered lately, so the first look is longer. */
export const HOME_NEW_GEMATRIA_ADMIN_SHOWN = 6;
const ADMIN_READ = 30;
const time = value => { const at = Date.parse(value); return Number.isFinite(at) ? at : 0; };
// A source that names a process, not a person, is not a credit (what the public reader leaves out, and a post by its number).
const PROCESS_SOURCE = /^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|wp_id|wa-vip|contribution:|sod1820$|פוסט \d)/i;
const newestFirst = (a, b) => time(b.createdAt) - time(a.createdAt);

/** Every public gematria is a line of its own, newest first by the record's own date (ZURIEL 24.12.2026). The server lists anchor numbers first; here a new number never waits behind an older anchor. */
export function newestGematria(feed) {
  return (discoveryGroups(feed?.latest_groups) || []).flatMap(group => group.members).sort(newestFirst);
}

/** The method a record was entered by: the register's own method field first, otherwise the record's own words ("שיטת המקור: מסתתר", "משולש 1237",
 *  "גימטריה רגילה 573"). It is accepted only when the engine and the stored values agree; it is never assumed. */
export function statedMethod(row, { METHODS, DEPTH_METHODS, methodLabel }) {
  const stored = new Set((row.all_values || []).map(Number)), notes = String(row.notes || "").replace(/גימטריה רגילה/g, "רגיל");
  const field = String(row.other_method || "").trim(), said = [];
  for (const { key, fn } of [...METHODS, ...DEPTH_METHODS]) for (const name of new Set([key, methodLabel(key)])) {
    const named = new RegExp(`שיטת המקור:\\s*${name}(?=\\s*(?:[;·.,]|$))`).exec(notes), valued = new RegExp(`(?<![א-ת])${name}\\s*=?\\s*(\\d+)`).exec(notes);
    if (!named && !valued && field !== name) continue;
    const value = fn(row.phrase);
    if (stored.has(value) && (field === name || named || Number(valued[1]) === value)) said.push({ method: key, methodLabel: methodLabel(key), value, at: field === name ? -2 : named ? -1 : valued.index });
  }
  const [first] = said.sort((a, b) => a.at - b.at);
  return first ? { method: first.method, methodLabel: first.methodLabel, value: first.value } : null;
}

/** The owner's one place: every record that entered the register lately, with its method and its state. The record's own stated method leads over the list's. */
export function ownerGematria(listed, rows, publicRows, engine) {
  const published = new Map(publicRows.map(row => [row.id, row])), kept = (rows || []).filter(row => row?.id && row.phrase && Number(row.ragil) > 0 && row.state !== "rejected_by_admin");
  const stated = new Map(kept.map(row => [String(row.id), statedMethod({ ...row, ...published.get(row.id) }, engine)])), known = new Set(listed.map(item => item.id));
  const entered = kept.filter(row => !known.has(String(row.id)))
    .map(row => ({ id: String(row.id), phrase: String(row.phrase), createdAt: row.created_at || null,
      ...(stated.get(String(row.id)) || { value: Number(row.ragil), method: "רגיל", methodLabel: "רגיל", methodUnstated: true }),
      creditName: row.source && !PROCESS_SOURCE.test(row.source) ? publicCreditName(row.source) || null : null, creditSlug: null, state: published.has(row.id) ? "public" : row.is_verified ? "private" : "waiting" }));
  return [...listed.map(item => ({ ...item, ...(stated.get(item.id) || {}), state: "public" })), ...entered].sort(newestFirst);
}

/** Admin only: the existing admin reader (the server refuses anyone else), which of its rows the public can already read, and the site's one engine to
 *  check a stated method. null when it does not answer. */
export async function readOwnerRegister() {
  const [{ default: supabase, adminWordsConsole }, engine] = await Promise.all([import("../supabaseApi2029.js"), import("../gematria.js")]);
  const answer = await adminWordsConsole({ scope: "all", limit: ADMIN_READ });
  if (!Array.isArray(answer?.rows)) return null;
  const { data, error } = await supabase.from("gematria_words").select("id,other_method").in("id", answer.rows.map(row => row.id)).eq("is_published", true).eq("is_verified", true);
  return error ? null : { rows: answer.rows, publicRows: data || [], engine };
}
