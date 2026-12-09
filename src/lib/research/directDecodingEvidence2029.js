// The evidence the direct decoding reads AT THE CLICK, never before (ZURIEL 12.7 + 8.12.2026: the depth facts are revealed by the click, the screen stays clean).
// Lazy-only: imported by the decoding panel's click handler, never by an always-loaded module (Speed Law). Every reader below already exists in the 2029 infrastructure;
// this module only gathers them, fail-soft and bounded, and reports which source answered so the interface can say what was missing instead of hiding it.
//   trace       → the canonical calculation trace (gematria_method_trace) through the calculator's one cached reader
//   semantics   → method_semantics (public read; approved rows only; the same public table the Beit Midrash lens reads)
//   atlas       → the atlas_findings RPC (the privacy floor #1461 is applied inside the function; the Legacy per-entity table read is NOT restored)
//   crossings   → number_cross_resonance / strongest_crossings / number_resonance_stats (public RPCs)
import supabase from "../supabase.js";
import { fetchCalculationTraceFinding } from "./calculationTraceCache2029.js";
import { projectGematriaTrace } from "./gematriaTracePresentation.js";
import { atlasFindingsFor, crossPairsFromRows, stepLinesOf } from "./directDecoding2029.js";

let semanticsOnce = null;
/** The 22 approved method meanings, read once per page load (public data, identical for every reader). A failed read is never kept. */
export function loadMethodSemantics() {
  if (semanticsOnce) return semanticsOnce;
  semanticsOnce = (async () => {
    if (!supabase) throw new Error("unavailable");
    const { data, error } = await supabase.from("method_semantics")
      .select("method,relation_type,emoji,label_he,calculation_description,semantic_description,core_note,core_note_visibility")
      .eq("profile", "sod1820").eq("is_active", true).eq("status", "approved");
    if (error || !Array.isArray(data) || !data.length) throw new Error("empty");
    return Object.fromEntries(data.map((row) => [row.method, row]));
  })();
  semanticsOnce.catch(() => { semanticsOnce = null; });
  return semanticsOnce;
}

const settle = async (promise) => { try { return { ok: true, value: await promise }; } catch { return { ok: false, value: null }; } };

/**
 * @returns {Promise<{ stepLines: string[], semanticsByMethod: object|null, semantics: object|null, atlas: object[], crossings: object[], strongest: object[], resonance: object|null, missing: string[] }>}
 * `missing` names the sources that did not answer; the reading still runs on what did, and the interface says so.
 */
export async function loadDecodingEvidence({ expression, methodKey, resultValue, rows, scope = "method" }) {
  const api = await import("../supabaseApi2029.js");
  const pairs = crossPairsFromRows(rows);
  const wantCross = scope === "all" && pairs.length > 0;
  const [trace, semantics, atlas, crossings, strongest, stats] = await Promise.all([
    settle(fetchCalculationTraceFinding(methodKey, expression)),
    settle(loadMethodSemantics()),
    settle(api.getAtlasFindings(null, 200)),
    wantCross ? settle(api.getNumberCrossResonance(expression, pairs, { perGroup: 5 })) : Promise.resolve({ ok: true, value: [] }),
    scope === "all" ? settle(api.getStrongestCrossings(expression, 2, 4)) : Promise.resolve({ ok: true, value: [] }),
    wantCross ? settle(api.getNumberResonanceStats(expression, pairs)) : Promise.resolve({ ok: true, value: null }),
  ]);
  const finding = trace.value;
  const model = finding?.projection?.dimensions?.trace
    ? projectGematriaTrace(finding.projection.dimensions.trace, { expression, methodKey, expectedValue: resultValue })
    : null;
  const bySemantics = semantics.value || null;
  const missing = [];
  if (!trace.ok || !model || model.state !== "ready") missing.push("עקבת החישוב");
  if (!semantics.ok) missing.push("משמעות השיטות");
  if (!atlas.ok) missing.push("ממצאי האטלס");
  if (wantCross && !crossings.ok) missing.push("ההצלבות");
  if (scope === "all" && !strongest.ok) missing.push("ההצלבה החזקה");
  return {
    stepLines: stepLinesOf(model),
    semanticsByMethod: bySemantics,
    semantics: bySemantics ? bySemantics[methodKey] || null : null,
    atlas: atlasFindingsFor(atlas.value, { expression, resultValue }),
    crossings: Array.isArray(crossings.value) ? crossings.value : [],
    strongest: Array.isArray(strongest.value) ? strongest.value : [],
    resonance: stats.value || null,
    missing,
  };
}
