// Letter opening by the canonical client engine. It is shown only when its sum equals the database value,
// so a method whose two definitions disagree (אטבח) or a composite method never shows a misleading breakdown.
import { methodLetters, miluiLettersV, MILUI_VAR_DEFAULT, onlyHeb } from '../../../../src/lib/gematria.js';

const PER_WORD = new Set(['מסתתר', 'מסתתר גדול', 'ריבוע', 'ריבוע גדול', 'משולש גדול', 'משולש מדרגות']);
export const words = phrase => String(phrase).split(/\s+/).filter(w => onlyHeb(w).length);
export const sumOf = model => (model?.segs || []).reduce((t, s) => t + (s.val || 0), 0);

export function letters(method, phrase) {
  if (method === 'מילוי') return miluiLettersV(phrase, MILUI_VAR_DEFAULT);
  if (method === 'מילוי דמילוי') return miluiLettersV(phrase, MILUI_VAR_DEFAULT, true);
  if (PER_WORD.has(method)) {
    const parts = words(phrase).map(w => methodLetters(method, w)).filter(Boolean);
    return parts.length ? { type: parts[0].type, segs: parts.flatMap(p => p.segs) } : null;
  }
  return methodLetters(method, phrase);
}
