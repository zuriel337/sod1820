// Only the equal-phrases read of the cut panel is used by the copied component.
import data from '../data.json';
export async function getValuePhrasesPage(amount) {
  const set = data.numbers[amount];
  if (!set) return { error: true };
  const rows = set.pool[set.states[set.first].expressions].l.map((r, i) => ({ id: i, phrase: set.pool[r].phrase }));
  return { count: rows.length, rows: rows.slice(0, 24) };
}
