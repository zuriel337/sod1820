// The command room's second-wave readers. Every one is an existing admin-gated RPC or a read of a table the administrator may
// already read; nothing here writes. A failed read throws, so the room shows "לא נקרא" and never a zero.
export async function loadRoomApi() {
  const api = await import("../../../lib/supabaseApi2029.js");
  const supabase = api.default;
  const rpc = async (name, args, columns) => {
    let query = supabase.rpc(name, args);
    if (columns) query = query.select(columns);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };
  const rows = async query => {
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };
  const headCount = async query => {
    const { count, error } = await query;
    if (error || !Number.isFinite(count)) throw error || new Error("count");
    return count;
  };
  const since = days => new Date(Date.now() - days * 864e5).toISOString();
  return {
    aiCost: () => api.getAiCostMetrics(30),
    aiPulse: () => api.adminAiPulse(30),
    agents: () => rpc("admin_agents_dashboard"),
    work: () => rpc("get_work_log_current", undefined, "task_key,from_actor,created_at,status,topic"),
    capacity: () => rpc("admin_capacity_growth_v1"),
    posts: async () => {
      const now = new Date().toISOString();
      const [total, recent, dates] = await Promise.all([
        headCount(supabase.from("posts").select("id", { count: "exact", head: true }).lte("date", now)),
        rows(supabase.from("posts").select("title,date,slug").lte("date", now).order("date", { ascending: false }).limit(6)),
        rows(supabase.from("posts").select("date").gte("date", since(85)).lte("date", now).order("date", { ascending: false }).limit(1000)),
      ]);
      return { total, recent, dates: dates.map(row => row.date) };
    },
    contributions: async () => {
      const [pending, first] = await Promise.all([
        headCount(supabase.from("research_contributions").select("id", { count: "exact", head: true }).eq("status", "pending")),
        rows(supabase.from("research_contributions").select("created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(1)),
      ]);
      return { pending, oldest: first?.[0]?.created_at || null };
    },
    writers: async () => ({ count: await headCount(supabase.from("contributors").select("id", { count: "exact", head: true }).eq("active", true)) }),
    hints: () => rpc("admin_pending_hints", { p_status: "pending", p_limit: 100 }),
  };
}

// The restored "war room" queue: the existing attention feed, summarised by source. Read only; handling stays in the existing gates.
export const QUEUE_LIMIT = 600;
export async function readQueue() {
  const { default: supabase } = await import("../../../lib/supabaseApi2029.js");
  const { data, error } = await supabase.rpc("admin_attention_feed_v2", { p_include_handled: false, p_limit: QUEUE_LIMIT });
  if (error) throw error;
  const rows = data || [];
  const by = new Map();
  for (const row of rows) {
    const entry = by.get(row.source_type) || { source_type: row.source_type, n: 0, oldest: row.created_at, newest: row.created_at };
    entry.n += 1;
    if (row.created_at < entry.oldest) entry.oldest = row.created_at;
    if (row.created_at > entry.newest) entry.newest = row.created_at;
    by.set(row.source_type, entry);
  }
  return { rows, bySource: [...by.values()], note: rows.length >= QUEUE_LIMIT ? `מוצגים ${QUEUE_LIMIT} הפריטים החדשים; הספירות הן מתוכם בלבד.` : null };
}
