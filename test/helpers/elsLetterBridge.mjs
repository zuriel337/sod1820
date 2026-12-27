// The answers of els-search-bridge for the Torah, computed from the canonical letters themselves. For tests only: no request leaves the computer.
import { readFileSync } from 'node:fs';
import { ELS_GOLDEN_CORPUS_ID } from '../fixtures/els-runtime-goldens.mjs';

const LETTERS = readFileSync(new URL('../../tools/els/data/tk-letters.txt', import.meta.url), 'utf8').trim();
const TORAH = 304805;

const FINAL = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
export const plain = text => text.replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, letter => FINAL[letter]);
export const positionsOf = ({ skip, dir, start }, length) => Array.from({ length }, (_, k) => start + dir * skip * k);
export const isReal = (term, hit) => positionsOf(hit, term.length).every((p, k) => p >= 0 && p < TORAH && LETTERS[p] === term[k]);

// The answers of els-search-bridge, computed from the letters. `budget` = skips one call may scan (the server's work budget).
export function bridge(body, budget = Infinity) {
  const term = plain(body.term), corpus_id = ELS_GOLDEN_CORPUS_ID;
  if (body.scope !== 'torah') throw new Error(`fixture covers the Torah only, got ${body.scope}`);
  if (body.op === 'verify') {
    const ok = isReal(term, body);
    return { contract: 'els_occurrence_replay_v1', status: ok ? 'OK' : 'REPLAY_MISMATCH', verification_state: ok ? 'MATCH' : 'MISMATCH', corpus_id,
      occurrence: ok ? { skip: body.skip, dir: body.dir, start: body.start, positions: positionsOf(body, term.length), coordinate_convention: 'zero_based_character_index' } : null };
  }
  if (body.op === 'verify_batch') return body.corpus_id === corpus_id
    ? { status: 'OK', corpus_id, verified: body.candidates.filter(hit => isReal(term, hit)) } : { status: 'CORPUS_MISMATCH' };
  if (body.op !== 'page') throw new Error(`unexpected bridge call ${body.op}`);
  const hits = [];
  let stop = null, through = body.skip_min - 1, scanned = 0;
  for (let skip = body.after_skip ?? body.skip_min; skip <= body.skip_max && !stop; skip++) {
    if (skip === body.after_skip && body.after_start >= TORAH - 1) continue;
    if (scanned++ >= budget) { stop = 'work_budget'; break; }
    for (let start = LETTERS.indexOf(term[0]); start >= 0 && start < TORAH && !stop; start = LETTERS.indexOf(term[0], start + 1)) {
      for (const dir of [1, -1]) {
        if (skip === body.after_skip && (start < body.after_start || (start === body.after_start && dir >= body.after_dir))) continue;
        if (LETTERS[start + dir * skip] !== term[1] || !isReal(term, { skip, dir, start })) continue;
        if (hits.length === body.page_size) { stop = 'page_full'; break; }
        const positions = positionsOf({ skip, dir, start }, term.length);
        hits.push({ occurrence_id: `els:${corpus_id}:${term}:${skip}:${dir}:${start}`, skip, dir, start, end: positions.at(-1), positions });
      }
    }
    if (!stop) through = skip;
  }
  const last = hits.at(-1);
  const after = stop === 'page_full' ? { skip: last.skip, start: last.start, dir: last.dir } : { skip: through, start: TORAH - 1, dir: -1 };
  return { contract: 'els_search_page_v1', status: !hits.length && body.after_skip == null && !stop ? 'EXECUTED_EMPTY' : 'OK', scope: 'torah', corpus_id,
    input: { raw: body.term, normalized: term, length: term.length }, hits,
    completion: { executed: true, returned_hits: hits.length, has_more: !!stop, truncated: !!stop, stop_reason: stop || 'range_complete',
      continuation: stop ? { kind: 'els_keyset_v1', after } : null } };
}
