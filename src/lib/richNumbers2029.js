// "The rich numbers": the values that hold the most published words (ZURIEL 24.12.2026). It reads only what any visitor may read
// (published and verified rows under RLS), only the value of each row, and nothing about visitors or searches.
// Read once per page, on a press. Before release this should become one server query (needs ZURIEL's approval for SQL).
const PAGE = 1000, MAX_PAGES = 4;
let cache = null;

export function richFromRows2029(rows, limit = 8) {
  const counts = new Map();
  for (const row of rows || []) if (Number.isSafeInteger(row?.ragil) && row.ragil > 0) counts.set(row.ragil, (counts.get(row.ragil) || 0) + 1);
  return [...counts].map(([n, words]) => ({ n, words })).sort((a, b) => b.words - a.words || a.n - b.n).slice(0, limit);
}

// Sixteen slices of the key space read side by side (one wave today), each by primary key, so no page pays for the ones before it.
const DIGITS = "0123456789abcdef";
const floorOf = digit => digit + "0000000-0000-0000-0000-000000000000";

async function readSlice(client, index) {
  const rows = [];
  let after = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    let query = client.from("gematria_words").select("id,ragil").eq("is_published", true).eq("is_verified", true).gt("ragil", 0)
      .gte("id", floorOf(DIGITS[index]));
    if (index < DIGITS.length - 1) query = query.lt("id", floorOf(DIGITS[index + 1]));
    if (after) query = query.gt("id", after);
    const { data, error } = await query.order("id").limit(PAGE);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return rows;
    after = data[data.length - 1].id;
  }
  // A partial corpus would rank the wrong numbers: say nothing instead.
  throw new Error("rich numbers: corpus larger than the read bound");
}

const readRows = client => Promise.all([...DIGITS].map((_, index) => readSlice(client, index))).then(slices => slices.flat());

export function readRichNumbers2029(client) {
  if (!cache) cache = readRows(client).then(rows => richFromRows2029(rows)).catch(error => { cache = null; throw error; });
  return cache;
}
