// The sign of every method for the document of the laboratories, which stands in its own frame: the calculator's own artwork (MethodSymbol), never redrawn, with the
// colour family it belongs to. Loaded only when a room with a scroll is open. A method without a sign gets no seal and stays a name with a number.
import { MethodSymbol } from "../gematria2029/RoyalMethods2029.jsx";

const FAMILIES = {
  base: ["רגיל", "סידורי", "אתבש", "אלבם", "אטבח", "אטבח_רבנו_חנאל", "אותיות אחרי", "אותיות לפני", "הכפלה", "הכפלה גדולה", "איק בכר", "מיקום האות"],
  fill: ["מילוי", "מילוי בלבד", "מילוי דמילוי", "מילוי דמילוי גדול", "מילוי גדול", "מילוי בלבד גדול", "רגיל+מילוי"],
  square: ["ריבוע", "ריבוע גדול"],
  hidden: ["מסתתר", "מסתתר גדול", "רגיל+מסתתר"],
  tri: ["משולש", "משולש גדול", "משולש מילה", "משולש הפוך", "משולש מדרגות", "רגיל+משולש", "משולש מילה+משולש הפוך"],
  great: ["גדול"],
};
// The four structures of letters and words take the sign of their shape, and a method that is shown by its display name takes the sign of its key.
const SHAPES = { "אטב״ח": "אטבח_רבנו_חנאל", "משולש אותיות": "משולש", "משולש מילים": "משולש", "ריבוע אותיות": "ריבוע", "ריבוע מילים": "ריבוע" };
export const methodSeals = () => {
  const all = {}; for (const [fam, names] of Object.entries(FAMILIES)) for (const name of names) { const d = MethodSymbol({ methodKey: name })?.props.children.props.d; if (d) all[name] = { d, fam }; }
  for (const [name, as] of Object.entries(SHAPES)) if (all[as]) all[name] = all[as];
  return all;
};
