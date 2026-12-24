// Synthetic rows for the page-action checks. Every name, address and id here is invented; the local fixture answers with them and nothing
// leaves the machine. Titles are all different, so a repeated name that a check finds comes from the page itself and not from this data.
const uuid = (group, n) => `${String(group).padStart(8, '0')}-0000-4000-a000-${String(n).padStart(12, '0')}`;
const day = (n) => `2026-09-${String(1 + (n % 28)).padStart(2, '0')}T10:00:00+00:00`;
const list = (count, make) => Array.from({ length: count }, (_, index) => make(index + 1));

export const CIPHER = { id: uuid(1, 1), slug: 'fixture-cipher', title: 'צופן בדיקה ראשון' };
const cipher = (n) => ({ id: uuid(1, n), slug: n === 1 ? CIPHER.slug : `fixture-cipher-${n}`, title: n === 1 ? CIPHER.title : `צופן בדיקה מספר ${n}`, search_term: `מונח${n}`,
  scope: 'torah', direction: 'fwd', skip_distance: 10 + n, start_index: 100 + n, corpus_id: 'torah', status: 'published', visibility: 'public', source: 'community',
  author_name: 'חוקר לבדיקה', description: `תיאור קצר של פריט ${n}.`, created_at: day(n), primary_number: 700 + n, anchor_numbers: [700 + n, 800 + n], image_url: null });

export const GEULA = { id: uuid(2, 1) };
const channelRow = (channel, group) => (n) => ({ id: uuid(group, n), channel, status: 'live', page_only: false, expires_at: null, created_at: day(n), priority: 50,
  text: `עדכון לבדיקה מספר ${n} בערוץ`, seo_title: `פריט לבדיקה מספר ${n}`, seo_description: null, image_url: null, thumb_url: null, link_url: null, credit: null, speaker: null });

const post = (n) => ({ id: 9000 + n, wp_id: 9000 + n, title: `פוסט לבדיקה מספר ${n}`, slug: `fixture-post-${n}`, link: null, source: null, status: 'publish',
  date: day(n), modified: day(n), categories: [], tags: [], author: null, excerpt: '', cipher_slug: null });

export const TOPIC = { slug: 'fixture-topic', node: uuid(3, 1) };
const topic = (n) => ({ id: uuid(4, n), slug: n === 1 ? TOPIC.slug : `fixture-topic-${n}`, title: `נושא לבדיקה מספר ${n}`, subtitle: '', status: 'approved', numbers: [878, 358, 66],
  highlight_numbers: [878, 358], quality: null, meter_score: null, created_at: day(n), approved_at: day(n), occurred_at: day(n), node_id: n === 1 ? TOPIC.node : null, created_by: 'מקור הבדיקה',
  search_terms: [], image_ids: [], findings: n !== 1 ? [] : [
    { type: 'gematria', phrase: 'משיח', n: 358, method: 'רגיל' }, { type: 'gematria', phrase: 'בן דוד', n: 66, method: 'רגיל' }, { type: 'gematria', phrase: 'משיח', n: 878, method: 'מילוי' },
    { type: 'post', slug: 'fixture-post-1', title: 'פוסט לבדיקה מספר 1', wp_id: 9001 }, { type: 'convergence_ref', slug: 'fixture-topic-2', title: 'נושא לבדיקה מספר 2' }] });

const person = (n) => ({ id: uuid(5, n), slug: `fixture-writer-${n}`, code: `w${n}`, display_name: `כותב לבדיקה ${n}`, avatar_url: null, role: 'כתב', active: true, locked: false, building: false,
  trusted: true, created_at: day(n), updated_at: day(n), public_visibility: 'public', public_avatar: null });

const event = (n) => ({ id: uuid(6, n), origin: null, occurred: `2020-02-${String(n).padStart(2, '0')}`, greg: null, day: null, docs: [{ article: { wp: String(9000 + n) } }] });

const UNLOCKED = ['lock_heichal', 'lock_els', 'lock_world'].map((key) => ({ key, enabled: false, mode: 'all', message: null }));

/** The `supabase` answer of startFixture for these pages; null keeps the fixture's own default. */
export function pageActionRows({ url, method }) {
  if (!['GET', 'HEAD'].includes(method) || !url.pathname.startsWith('/rest/v1/')) return null;
  const table = url.pathname.slice('/rest/v1/'.length), query = url.searchParams;
  const eq = (field) => /^eq\.(.*)$/.exec(query.get(field) || '')?.[1] ?? null;
  // Rows are filtered by the plain `field=eq.value` / `field=in.(…)` filters the readers send, then cut to their own window.
  const answer = (rows, fields) => {
    let out = rows;
    for (const field of fields) {
      const one = eq(field), many = /^in\.\((.*)\)$/.exec(query.get(field) || '')?.[1];
      if (one !== null) out = out.filter((row) => String(row[field]) === one);
      if (many !== undefined) out = out.filter((row) => many.split(',').map((value) => value.replace(/^"|"$/g, '')).includes(String(row[field])));
    }
    const from = Number(query.get('offset') || 0), size = Number(query.get('limit') || 1000);
    return { body: out.slice(from, from + size), headers: { 'content-range': `${out.length ? `${from}-${Math.min(from + size, out.length) - 1}` : '*'}/${out.length}` } };
  };
  if (table === 'site_flags') return { body: UNLOCKED };
  if (table === 'els_records') return answer(list(30, cipher), ['id', 'slug']);
  if (table === 'channel_updates') return answer([...list(30, channelRow('or-geula', 2)), ...list(30, channelRow('site-news', 7))], ['id', 'channel']);
  if (table === 'topic_cards_public') return answer(list(20, topic), ['id', 'slug']);
  if (table === 'posts') return answer(list(30, post), ['id', 'wp_id', 'slug', 'cipher_slug']);
  if (table === 'contributors') return answer(list(30, person), ['id', 'slug']);
  if (table === 'nodes' && eq('type') === 'event') return answer(list(24, event), ['id']);
  return null;
}
