import { supabase } from "../supabase.js";
import { publicSpeakerName } from "../publicIdentity.js";

// "Online now" — a heartbeat, not a realtime socket channel. A signed-in member
// pings while this page is open and visible; a member counts as online for ~2
// minutes after their last ping (server-enforced in community_presence_online).
export const COMMUNITY_PRESENCE_PING_MS = 45000;

export async function pingCommunityPresence(client = supabase) {
  const { error } = await client.rpc("community_presence_ping");
  if (error) throw error;
}

export async function fetchCommunityPresenceOnline({ limit = 24 } = {}, client = supabase) {
  const { data, error } = await client.rpc("community_presence_online", { p_limit: limit });
  if (error) throw error;
  return normalizeCommunityPresence(data);
}

export function normalizeCommunityPresence(data) {
  if (!Array.isArray(data)) return [];
  const seen = new Set();
  const people = [];
  for (const item of data) {
    const id = typeof item?.id === "string" ? item.id : "";
    if (!id || seen.has(id)) continue;
    const name = (typeof item.display_name === "string" && item.display_name.trim())
      || (typeof item.username === "string" && item.username.trim()) || "";
    if (!name) continue;
    seen.add(id);
    people.push({ id, name: publicSpeakerName(name), avatarUrl: typeof item.avatar_url === "string" ? item.avatar_url : null });
  }
  return people;
}

// Chat staff (moderators + admins): only ids are public; the page shows a «צוות» chip next to them.
// Missing RPC (not yet applied) or any error → no chips, nothing else changes.
// Members an admin verified by hand (ZURIEL, 6.12.2026): ids only, loaded once, same shape as the staff ids. The SQL is a proposal until approved: a missing RPC
// (PGRST202 / 404) or any other error means no mark, and nothing else changes.
export async function fetchCommunityVerifiedIds(client = supabase) {
  const { data, error } = await client.rpc("community_verified_user_ids_v1");
  if (error || !Array.isArray(data)) return [];   // error.code === "PGRST202" while the function does not exist yet
  return data.filter((id) => typeof id === "string" && id);
}
export async function fetchCommunityStaffIds(client = supabase) {
  const { data, error } = await client.rpc("community_staff_user_ids_v1");
  if (error || !Array.isArray(data)) return [];
  return data.map((row) => (typeof row === "string" ? row : row?.user_id)).filter((id) => typeof id === "string" && id);
}
