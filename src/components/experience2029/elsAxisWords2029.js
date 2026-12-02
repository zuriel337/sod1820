import { elsOccurrenceId, elsStateAxisOccurrenceId, parseElsOccurrenceId } from "../../lib/research/elsOccurrenceIdentity.js";

// Only an explicitly spaced label that reduces to the exact occurrence can
// project word boundaries. The word order follows the verified reading direction.
const axisWordTones = ["#f4d27d", "#e8ac91", "#f1b685", "#eac0b7", "#f1d299"];
export const elsAxisWordTone = ordinal => axisWordTones[ordinal % axisWordTones.length];

export function projectElsAxisWords(state, title, savedReading) {
  const occurrence = parseElsOccurrenceId(elsStateAxisOccurrenceId(state));
  if (!occurrence || state?.ui?.hideMain) return [];
  for (const label of [savedReading, state.termRaw, title]) {
    if (elsOccurrenceId({ ...occurrence, term: label }) !== occurrence.occurrenceId) continue;
    const words = String(label).trim().split(/[\s־]+/u)
      .map(text => ({ text, length: (text.match(/[א-ת]/gu) || []).length }))
      .filter(word => word.length);
    if (words.length < 2) continue;
    let offset = 0;
    return words.map(({ text, length }, ordinal) => ({
      label: text, axisWord: true, tone: elsAxisWordTone(ordinal),
      indices: Array.from({ length }, () => occurrence.start + occurrence.dir * occurrence.skip * offset++),
    }));
  }
  return [];
}
