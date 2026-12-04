// Reads the engine evidence the name analysis is built from, on an explicit click only. READ ONLY, no calculation:
//   per word  → fn_method_profile (the calculator's own RPC, via fetchNumberMethodProfile)
//   same value → fn_number_lookup → collectVerifiedLookupMatches → pickEqualsPreview (the calculator's own equals selection:
//                verified, governed, same method; the typed expression and its anagrams are excluded)
// Failure of one read only drops that part; the analysis then simply has less material and says so.
import { getNumberLookup } from "../supabaseApi2029.js";
import { collectVerifiedLookupMatches } from "./methodLensProjection.js";
import { pickEqualsPreview } from "./equalsPreview.js";
import { fetchNumberMethodProfile } from "./numberCoreProjection.js";
import { isReportableValue } from "./calculator2029Input.js";
import { splitNameWords, NAME_ANALYSIS_LIMITS } from "./nameAnalysisFactPack2029.js";
import { communityCardSuitable } from "./communityCalculatorEquals2029.js";

const text = (v) => String(v ?? "").trim();

export async function loadEquals({ expression, methodKey, methodLabel, value }, { lookup = getNumberLookup, limit = NAME_ANALYSIS_LIMITS.phrases } = {}) {
  if (!methodKey || !isReportableValue(value)) return null;
  try {
    const rows = await lookup(value);
    const matches = collectVerifiedLookupMatches(rows, { expression, methodKey, value });
    // A reading of a person's name never draws on phrases the community calculator keeps off personal cards (death, curses, enemies …).
    const { items, total } = pickEqualsPreview(matches.filter(row => communityCardSuitable(row?.phrase)), { expression, limit });
    return { methodLabel: text(methodLabel) || text(methodKey), value: Number(value), total, phrases: items.map((item) => item.phrase) };
  } catch { return null; }
}

/**
 * @param {{expression:string, selection:{methodKey:string, methodLabel?:string, resultValue:number}}} input
 * @returns {Promise<{words:Array, equals:object|null}>}
 */
export async function loadNameAnalysisEvidence({ expression, selection }, { fetchProfile = fetchNumberMethodProfile, lookup = getNumberLookup } = {}) {
  const methodKey = text(selection?.methodKey);
  const methodLabel = text(selection?.methodLabel);
  const names = splitNameWords(expression);
  const multi = names.length > 1;
  const [equals, profiles] = await Promise.all([
    loadEquals({ expression, methodKey, methodLabel, value: selection?.resultValue }, { lookup, limit: NAME_ANALYSIS_LIMITS.phrases }),
    multi ? Promise.allSettled(names.map((word) => fetchProfile(word))) : Promise.resolve([]),
  ]);
  const words = multi
    ? await Promise.all(names.map(async (word, index) => {
        if (profiles[index].status !== "fulfilled") return null;
        const methods = profiles[index].value;
        const own = methods.find((m) => text(m?.methodKey) === methodKey);
        const wordEquals = await loadEquals({ expression: word, methodKey, methodLabel, value: own?.computedValue }, { lookup, limit: NAME_ANALYSIS_LIMITS.wordPhrases });
        return { word, methods, equals: wordEquals };
      }))
    : [];
  return { words: words.filter(Boolean), equals };
}
