import { publicSpeakerName } from "../publicIdentity.js";
// Who was active last in the community, for the writers lists. The server reader counts every public activity (messages, replies,
// cipher and post comments, published ciphers, group messages, mail). Before it exists in the database
// (PGRST202) the lists keep their own order.
export const WRITER_ACTIVITY_READER_RPC = "community_writer_activity_v1";
export const ACTIVITY_LABELS = Object.freeze({
  message: "הודעה בקהילה", reply: "תגובה", cipher_comment: "תגובה לצופן", post_comment: "תגובה לפוסט",
  cipher: "צופן חדש", group: "הודעה בקבוצה", mail: "מייל", stream: "עדכון",
});

export function activityBySlug(rows) {
  const map = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const slug = String(row?.contributor_slug || "").trim();
    const at = Date.parse(row?.last_at);
    if (slug && Number.isFinite(at) && !map.has(slug)) map.set(slug, { at: new Date(at).toISOString(), kind: row.last_kind, name: publicSpeakerName(String(row.contributor_name || "").trim()) });
  }
  return map;
}

export async function readWriterActivity(client, { signal } = {}) {
  if (typeof client?.rpc !== "function") return new Map();
  let query = client.rpc(WRITER_ACTIVITY_READER_RPC, { p_limit: 500 });
  if (signal && query.abortSignal) query = query.abortSignal(signal);
  const { data, error } = await query;
  return error ? new Map() : activityBySlug(data);
}

/** Most recently active first; writers without any recorded activity keep their previous order after them. */
export function byActivity(people, activity) {
  return people.map((person, index) => ({ person: { ...person, activity: activity.get(person.slug) || null }, index }))
    .sort((a, b) => (Date.parse(b.person.activity?.at) || 0) - (Date.parse(a.person.activity?.at) || 0) || a.index - b.index)
    .map(entry => entry.person);
}

export const writerKey = item => item?.creatorSlug || item?.creator || "";

/** The square of writers: the server's activity joined with what the open stream already holds (the later time wins). */
export function writerSeats(rows, activity, { limit = 30 } = {}) {
  const seats = new Map();
  for (const [slug, row] of activity) seats.set(slug, { key: slug, slug, name: row.name, at: row.at, kind: row.kind });
  for (const item of rows) {
    const key = writerKey(item);
    // An unproven writer is not a person we can list: several people would share one seat.
    if (!key || item.sourceKind === "channel_update" || !item.creatorSlug && key.startsWith("כותב בקבוצה")) continue;
    const at = item.arrivalAt, seat = seats.get(key);
    const kind = item.sourceKind === "mail_message" ? "mail" : item.sourceKind === "world_finding" ? "stream" : "group";
    if (!seat) seats.set(key, { key, slug: item.creatorSlug || null, name: item.creator, at, kind });
    else if (!(Date.parse(seat.at) >= Date.parse(at))) Object.assign(seat, { at, kind, name: seat.name || item.creator });
  }
  return [...seats.values()].filter(seat => seat.name && Number.isFinite(Date.parse(seat.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.name.localeCompare(b.name, "he")).slice(0, limit);
}
