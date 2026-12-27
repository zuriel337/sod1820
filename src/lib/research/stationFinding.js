// The finding a journey station stands on, by the site's one identity (package 12.1 joined to package 14).
//
// Nothing new is named and nothing is stored twice: a station already keeps the expression, the method and the address, and the
// shared identity is read from them. What a station did not keep is the version of the method, so it is written at the
// moment of saving, and only when the engine gives now the very number the station shows. A station that did not record its version
// stays unnamed; the version is never guessed.
import { DEPTH_METHODS, METHODS } from "../gematria.js";
import { gematriaFindingIdentity, localMethodVersion } from "./gematriaFindingIdentity.js";
import { numberCutOrdinals, readNumberCut } from "./numberCutAddress2029.js";

const selectionOf = station => station?.selection || station?.context?.selection || {};
const partsOf = station => (station?.representation && typeof station.representation === "object" ? station.representation : {});
export const stationMethodVersion = station => selectionOf(station).methodVersion || partsOf(station).method_version || null;

/** A station about to be saved, with the version it was calculated in. The version stands beside the choice and not in it, so a
 *  saved station and the same place walked again are still one station (researchPathStepKey). */
export function withMethodVersion(station) {
  const { expression, method, resultValue } = selectionOf(station);
  if (!expression || resultValue == null || stationMethodVersion(station) || typeof station?.representation === "string") return station;
  const engine = [...METHODS, ...DEPTH_METHODS].find(row => row.key === method);
  if (!engine || engine.fn(expression) !== Number(resultValue)) return station;
  return { ...station, representation: { ...partsOf(station), method_version: String(localMethodVersion(method)) } };
}

/** The shared finding id, the same as in the calculator, on the number page, in the Hall and in a saved item. null when the station
 *  is not a gematria finding (a verse, a cipher, a book method with several inputs) or did not record enough to name one. */
export function stationFindingId(station) {
  const { expression, method } = selectionOf(station);
  if (!expression || !method || station?.entity_type === "method") return null;
  const cut = readNumberCut(/\?[^#]*/.exec(station.href || "")?.[0]);
  const part = cut ? numberCutOrdinals(cut) : {};
  // A cut that cannot be read is not the whole expression.
  return part && gematriaFindingIdentity({ expression, methodKey: method, methodVersion: stationMethodVersion(station), ...part })?.id || null;
}
