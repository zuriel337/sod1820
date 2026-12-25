// The pure choices behind the writer page's "חיבורים" (337, 24.12.2026): which numbers and topics of the writer's own material are offered as links.
const MAX_NUMBERS = 8, MAX_TOPICS = 5;

// Distinct values of the writer's discoveries: the most used first, ties by the newest.
export function connectionNumbers(history) {
  const seen = new Map();
  for (const row of history || []) {
    const entry = seen.get(row.value) || { value: row.value, count: 0, first: seen.size };
    entry.count += 1; seen.set(row.value, entry);
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || a.first - b.first).slice(0, MAX_NUMBERS);
}

export function connectionTopics(items) {
  return (items || []).filter(item => item?.type === "topics" && item.href && item.title).slice(0, MAX_TOPICS);
}

