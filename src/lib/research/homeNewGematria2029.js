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

/** The owner's one place: every record that entered the register lately, with its state. A record the public list already carries keeps its credit and method. */
export function ownerGematria(listed, rows, publishedIds) {
  const known = new Map(listed.map(item => [item.id, item])), published = new Set(publishedIds);
  const entered = (rows || []).filter(row => row?.id && row.phrase && Number(row.ragil) > 0 && row.state !== "rejected_by_admin" && !known.has(String(row.id)))
    .map(row => ({ id: String(row.id), phrase: String(row.phrase), value: Number(row.ragil), method: "רגיל", methodLabel: "רגיל", createdAt: row.created_at || null,
      creditName: row.source && !PROCESS_SOURCE.test(row.source) ? publicCreditName(row.source) || null : null, creditSlug: null, state: published.has(row.id) ? "public" : row.is_verified ? "private" : "waiting" }));
  return [...listed, ...entered].sort(newestFirst);
}

/** Admin only: the existing admin reader (the server refuses anyone else), and which of its rows the public can already read. null when it does not answer. */
export async function readOwnerRegister() {
  const { default: supabase, adminWordsConsole } = await import("../supabaseApi2029.js");
  const answer = await adminWordsConsole({ scope: "all", limit: ADMIN_READ });
  if (!Array.isArray(answer?.rows)) return null;
  const { data, error } = await supabase.from("gematria_words").select("id").in("id", answer.rows.map(row => row.id)).eq("is_published", true).eq("is_verified", true);
  return error ? null : { rows: answer.rows, publishedIds: (data || []).map(row => row.id) };
}
