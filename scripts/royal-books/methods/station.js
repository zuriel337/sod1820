// A method as a station of a journey, in the shape the journeys gate already reads (src/lib/journeys2029/journeyGate2029.js on the journeys branch):
// entity_type "method", selection { method, expression, resultValue, methodVersion }. The expression of a book method is its input, written so that
// the run can be repeated. The reader below repeats it: a station whose number does not come out again does not pass.
// Until the methods have an authorised registry row the gate answers "pending", and that is right: nothing here registers anything.
import * as M from "./model.js";
import { KEY } from "./cards.js";
const pick = (text, s) => (s ? /^p\d+$/.test(s) ? M.scopeOf(text, s) : M.passage(text, s) : M.scopeOf(text, ""));
/** The number each method answers with. Only methods whose answer is one exact number can be a station that claims a result. */
const NUMBER = {
  sieve: (text, q) => M.sieve(text, q.w, q.r || "prefixed", pick(text, q.s), q.x ? q.x.split("_") : [])?.total,
  column: (text, q) => { const f = M.column(text, q.w, q.r || "prefixed", []); return f && f.values[f.dense]; },
  vocabulary: (text, q) => M.vocabulary(text, pick(text, q.s))?.different,
  absence: (text, q) => M.absence(text, pick(text, q.s)).rows.filter(r => !r.n).length,
  silence: (text, q) => M.silence(text, q.w, q.r || "prefixed", pick(text, q.s), q.x ? q.x.split("_") : [])?.letters,
  formula: (text, q) => M.formula(text, pick(text, q.s), q.o || "").words.filter(w => w.not.length).length,
  compare: (text, q, other) => (r => r.spelling + r.differ)(M.compare(text, pick(text, q.s), other || text, pick(other || text, q.s2))),
  steps: (text, q) => M.steps(text, q.w, q.r || "prefixed", pick(text, q.s))?.places,
  census: (text, q) => M.census(text, pick(text, q.s), 0).sum,
};
export const STATIONED = Object.keys(NUMBER);
export const written = q => Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${v}`).join("; ");
export const parsed = line => Object.fromEntries(String(line).split("; ").map(p => [p.slice(0, p.indexOf("=")), p.slice(p.indexOf("=") + 1)]));
/** The station of a method that has no single number: it names the method and its input, and claims nothing. */
export const stationMethod = (method, q, index = 0) => ({ step_index: index, entity_type: "method", entity_ref: KEY(method.id), label_key: method.title, reason: method.ask, href: null, selection: { method: KEY(method.id), expression: written(q), methodVersion: Number(M.VERSION) } });
export async function methodStation({ method, q, open, index = 0 }) {
  if (!NUMBER[method.id]) return null; const value = NUMBER[method.id](await open(q.t || "torah"), q, q.t2 ? await open(q.t2) : null);
  if (!Number.isFinite(value)) return null;
  const station = stationMethod(method, q, index); return { ...station, selection: { ...station.selection, resultValue: value } };
}
/** readers.method for the gate: the same question again, from the text. `registered` is the owner's list; without it every key is unknown. */
export const createStudyReader = (open, registered = []) => async (key, expression) => {
  const id = String(key).replace(/^ahavat-torah:/, ""); if (!registered.includes(key) || !NUMBER[id]) return null;
  const q = parsed(expression), value = NUMBER[id](await open(q.t || "torah"), q, q.t2 ? await open(q.t2) : null); return { version: Number(M.VERSION), active: true, deterministic: true, value };
};
