// 337 · Royal journeys: the gate a station passes before it can stand in a PUBLIC journey, beyond the closed list of
// journeyModel2029.publishCheck. Pure and asynchronous: it asks the injected readers and decides nothing on its own.
// The server is the authority (proposal: supabase/proposed/journeys-14a-337-station-gate/, NOT applied). Until the owner
// approves that gate, cipher and person stations answer "pending_gate" and stay in personal journeys only.
//
// Three rules (ZURIEL, 24.12.2026):
// - cipher: only a cipher whose public address is open (visibility public, and published or shown by its owner); its credit
//   is the public credit of the cipher page (publicAuthorName), never a stored label.
// - person: only a researcher whose public page is open (active, not locked or merged, dossier visibility public) and who has
//   agreed (opt-in) to appear as a station in public journeys. The name shown is the public name read at that moment.
// - method: the method resolves in the authoritative registry (gematria_methods through fn_method_profile, or a future
//   registry row for book methods), with the same version, and recomputing the input gives exactly the stored result.
//   An identifier the registry does not know is never accepted.

export const GATED_STATION_TYPES = Object.freeze(["cipher", "person"]);
export const isGatedStationType = (type) => GATED_STATION_TYPES.includes(type);

export const GATE_REASONS = Object.freeze({
  pending_gate: "ממתין לשער האישור לפרסום ציבורי. במסע אישי אפשר כבר עכשיו.",
  cipher_not_public: "הצופן אינו ציבורי ומפורסם, ולכן אינו נכנס למסע ציבורי.",
  person_not_public: "דף החוקר אינו פתוח לציבור, ולכן הוא אינו נכנס למסע ציבורי.",
  person_no_consent: "החוקר עוד לא הסכים להופיע כתחנה במסעות ציבוריים.",
  method_unknown: "השיטה אינה רשומה ברישום המוסמך.",
  method_inactive: "השיטה אינה פעילה או אינה דטרמיניסטית.",
  method_version: "גרסת השיטה השתנתה מאז שהתחנה נוצרה. יש לחשב מחדש.",
  method_mismatch: "חישוב חוזר בשיטה לא נתן את התוצאה שבתחנה.",
  method_input_missing: "לתחנה שטוענת תוצאה בשיטה חסר הביטוי שממנו היא חושבה.",
  method_pending_registry: "שיטה זו עדיין ממתינה לרישום מוסמך עם גרסה ומימוש.",
  source_unreachable: "לא הצלחנו לאמת את המקור כרגע. נסו שוב.",
});

const methodOf = (s) => (typeof s?.selection?.method === "string" && s.selection.method.trim()) || (s?.entity_type === "method" ? String(s.entity_ref || "").trim() : "");
// A book method is named "<book>:<method>[:<variant>]" until a registry row exists for it.
const isBookMethod = (key) => /^[a-z][a-z0-9_-]*:[a-z0-9_:-]+$/i.test(key);

/**
 * Checks every station that needs a source check. Stations that need none pass untouched.
 * readers: { gateOpen, cipher(ref) → {public} | null, person(ref) → {public, consent} | null,
 *            method(key, expression) → {version, active, deterministic, value} | null }
 * Returns { ok, stations: [{ index, state: "ok"|"pending_gate"|"unmet"|"unchecked", reason? }] } — nothing is changed.
 */
export async function stationGate(stations = [], readers = {}) {
  const out = [];
  for (let i = 0; i < stations.length; i += 1) {
    const s = stations[i], t = s?.entity_type, method = methodOf(s);
    if (!isGatedStationType(t) && !method) continue;
    try {
      if (isGatedStationType(t)) {
        if (!readers.gateOpen) { out.push({ index: i, state: "pending_gate", reason: "pending_gate" }); continue; }
        const reason = t === "cipher" ? await cipherReason(s, readers) : await personReason(s, readers);
        if (reason) { out.push({ index: i, state: "unmet", reason }); continue; }
      }
      if (method) {
        const reason = await methodReason(s, method, readers);
        if (reason) { out.push({ index: i, state: reason === "method_pending_registry" ? "pending_gate" : "unmet", reason }); continue; }
      }
      out.push({ index: i, state: "ok" });
    } catch {
      out.push({ index: i, state: "unchecked", reason: "source_unreachable" });
    }
  }
  return { ok: out.every((r) => r.state === "ok"), stations: out };
}

async function cipherReason(s, readers) {
  const c = readers.cipher ? await readers.cipher(String(s.entity_ref)) : null;
  // The same rule as the cipher's own public address: public, and published in the library or shown by its owner.
  return c && c.public === true ? null : "cipher_not_public";
}

async function personReason(s, readers) {
  const p = readers.person ? await readers.person(String(s.entity_ref)) : null;
  if (!p || !p.public) return "person_not_public";
  // Consent is explicit (opt-in): an open public page alone is not consent to stand as a station in someone's journey.
  return p.consent === true ? null : "person_no_consent";
}

// Every method id resolves against the registry. A result is verified when the station claims one: recomputing the
// expression must give it. A station that only names the method it was read in (no result) is checked for its key alone;
// the reader then needs some input, so it is asked with the expression, or with one letter as a probe of the key.
async function methodReason(s, key, readers) {
  const sel = s.selection || {};
  const expression = typeof sel.expression === "string" ? sel.expression.trim() : "";
  const claimed = sel.resultValue != null && sel.resultValue !== "";
  if (claimed && (!expression || !Number.isFinite(Number(sel.resultValue)))) return "method_input_missing";
  const m = readers.method ? await readers.method(key, expression || "א") : null;
  if (!m) return isBookMethod(key) ? "method_pending_registry" : "method_unknown";
  if (!m.active || m.deterministic === false) return "method_inactive";
  if (sel.methodVersion != null && Number(sel.methodVersion) !== Number(m.version)) return "method_version";
  if (!claimed) return null;
  return Number(m.value) === Number(sel.resultValue) ? null : "method_mismatch";
}

/**
 * The method reader over the existing method trace (gematria_method_trace through fetchGematriaMethodTrace), which fails
 * closed and returns the registry's method version: { version, active, deterministic, value } or null.
 */
export function createTraceMethodReader(trace) {
  return async (key, expression) => {
    const finding = await trace(key, expression);
    const id = finding?.identity?.sourceIdentity;
    if (!id || !Number.isFinite(Number(id.value))) return null;
    return { version: id.methodVersion ?? null, active: true, deterministic: true, value: Number(id.value) };
  };
}

/**
 * The method reader over the existing public profile (fn_method_profile): one call per expression, every active method
 * with its definition version and computed value. No new endpoint and no local copy of the methods.
 */
export function createProfileMethodReader(profile) {
  const memo = new Map();
  return async (key, expression) => {
    if (!memo.has(expression)) memo.set(expression, Promise.resolve(profile(expression)).catch((e) => { memo.delete(expression); throw e; }));
    const rows = await memo.get(expression);
    const row = (Array.isArray(rows) ? rows : []).find((r) => (r?.methodKey ?? r?.method_key) === key);
    if (!row) return null;
    return { version: row.version ?? row.definitionVersion ?? row.definition_version, active: (row.active ?? row.lifecycleActive ?? row.lifecycle_active) !== false,
      deterministic: true, value: row.value ?? row.computedValue ?? row.computed_value };
  };
}
