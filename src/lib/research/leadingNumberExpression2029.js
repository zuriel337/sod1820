import { getAllValuePhrases } from "../supabaseApi2029.js";
import { defaultNumberReadingExpression } from "./numberReadingOrder.js";

// The leading exact expression of a bare number: the same reader and order as the Number window. Empty when there is none or the read failed.
export async function leadingNumberExpression(number, signal) {
  try { return defaultNumberReadingExpression({ rows: await getAllValuePhrases(number, 500, { signal }) || [] }); }
  catch { return ""; }
}
