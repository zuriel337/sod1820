// The ONE way the acceptance account opens the live site (ZURIEL 27.12.2026, foundation 7). It is the guest check's own context
// (site-check-context-2029.mjs: nothing is counted as a visit) with one more door: whatever the page asks for, only the calls named here
// leave the browser. Everything else is stopped before the network, so a changed page cannot make the account publish, comment, write to a
// person, spend credits or start a paid service.
import { MEASUREMENT_REQUEST, openSiteCheckContext } from './site-check-context-2029.mjs';

const DATA = 'https://linswmnnkjxvweumprav.supabase.co';
export const SAVED_POST = 'bennett-melach-631-78';   // the one saved item; saving it again changes nothing
// The one saved finding: one expression in one method, kept from the calculator. The value is not written here: the calculator's own answer is.
export const SAVED_FINDING = { expression: 'אליהו', method: 'רגיל' };

// Functions that only read (STABLE or IMMUTABLE in the database, read 27.12.2026) and that the visited pages call. A new reader is added here by name.
const READS = new Set(['account_link_offer_v1', 'community_feed_page_v2', 'community_like_accounts_v1', 'community_like_summaries_v1', 'community_presence_online',
  'community_replies_page', 'community_reply_counts', 'community_rhythm_v1', 'community_staff_user_ids_v1', 'community_thread_updates', 'community_verified_user_ids_v1',
  'contributors_feed', 'convergence_meter', 'convergence_values_present', 'dm_inbox', 'dm_unread_count', 'els_my_strong_ciphers', 'entity_collective_count', 'fn_all_methods',
  'fn_method_profile', 'fn_method_value', 'fn_number_dossier', 'fn_number_journey', 'fn_number_lookup', 'fn_number_lookup_2029_page', 'fn_number_opening_projection_2029',
  'fn_research_path_library_v1', 'fn_research_path_list_v1', 'fn_research_path_resume_v1', 'fn_value_phrase_list', 'fn_verses_by_gematria', 'fn_zero_scale', 'gallery_number_tags',
  'gematria_api', 'gematria_method_trace', 'get_category_videos', 'get_graph_bridges', 'get_reality_videos', 'image_connections', 'is_number_indexable', 'is_phrase_indexable',
  'lang_links_list', 'my_center', 'my_community_hint_status_v1', 'my_contributions', 'my_referral_stats', 'my_words_in_engine', 'number_cross_resonance', 'number_dossier_json',
  'number_map', 'number_neighbors', 'number_resonance_stats', 'one_tree_stats', 'posts_by_number_strict', 'posts_harvested_for_number', 'replies_to_me', 'research_findings_list_v1',
  'strongest_crossings', 'tag_counts', 'top_collective', 'top_primary_values', 'verified_bridges', 'world_group_source_arrivals_v2', 'writer_gematria_findings',
  // Management questions a member is refused; the check asks them to see the refusal.
  'community_admin_reports', 'rd_is_admin',
  // Declared VOLATILE and still readers: their bodies insert, update and delete nothing.
  'research_state_snapshot_v1', 'research_pulse_2029']);

const json = body => { try { return JSON.parse(body || '{}'); } catch { return null; } };
const savedPost = op => op.kind === 'item_upsert' && op.bucket === 'library' && op.entity?.type === 'post' && JSON.stringify(op.entity).includes(SAVED_POST);

const savedFinding = op => op.kind === 'item_upsert' && op.bucket === 'library' && op.entity?.type === 'phrase' && op.entity.ref === SAVED_FINDING.expression
  && op.entity.link === `/gematria?${new URLSearchParams({ q: SAVED_FINDING.expression, m: SAVED_FINDING.method })}`;

// One display choice, the light of the palace, in the account's own row. "dark" is what a new device shows anyway, so it would prove nothing.
export const DISPLAY_LIGHTS = ['parchment', 'light'];
const ownDisplay = body => { const wanted = json(body)?.p_display; return Boolean(wanted) && Object.keys(wanted).join() === 'theme' && DISPLAY_LIGHTS.includes(wanted.theme); };

// '' = a read, a name = one of the account's few writes, null = stopped.
export function accountDoor(url, method, body, { newJourney = false } = {}) {
  const at = new URL(url);
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return '';
  if (method !== 'POST' || at.origin !== DATA) return null;
  if (at.pathname === '/auth/v1/token') return ['password', 'refresh_token'].includes(at.searchParams.get('grant_type')) ? 'sign-in' : null;
  if (at.pathname === '/auth/v1/logout') return 'sign-out';
  if (at.pathname === '/functions/v1/els-search-bridge') return 'cipher search';
  const rpc = /^\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(at.pathname)?.[1];
  if (READS.has(rpc)) return '';
  if (rpc === 'research_state_apply_ops_v1') {
    const ops = json(body)?.p_ops;
    return Array.isArray(ops) && ops.length && ops.every(op => ['history_add', 'context_set'].includes(op?.kind) || savedPost(op ?? {}) || savedFinding(op ?? {})) ? 'own research' : null;
  }
  if (rpc === 'set_my_display_v1') return ownDisplay(body) ? 'own display' : null;
  // One private journey, created once in the life of the account. It is never extended, published or deleted.
  if (rpc === 'fn_research_path_append_v1') {
    const wanted = json(body);
    return newJourney && wanted && wanted.p_path_id == null && wanted.p_steps?.length === 1 ? 'first journey' : null;
  }
  return null;
}

export async function openAccountContext(browser, options = {}) {
  const { context, measurement } = await openSiteCheckContext(browser, options);
  const door = { newJourney: false, writes: {}, stopped: {} };
  await context.route('**/*', route => {
    const request = route.request(), url = request.url(), method = request.method();
    if (MEASUREMENT_REQUEST.test(url)) return route.fallback();
    const kind = accountDoor(url, method, request.postData(), door);
    if (kind === null) {
      const key = `${method} ${new URL(url).pathname}`;
      door.stopped[key] = (door.stopped[key] ?? 0) + 1;
      return route.abort();
    }
    if (kind) door.writes[kind] = (door.writes[kind] ?? 0) + 1;
    return route.fallback();
  });
  // Live channels would show the account as a person who is here now.
  await context.routeWebSocket(/.*/, socket => socket.close());
  return { context, measurement, door };
}
