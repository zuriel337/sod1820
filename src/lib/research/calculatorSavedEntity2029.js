// One saved item for one expression in one method (12.4). The first method keeps the canonical phrase
// identity, exactly as before; another method of the same expression is its own item, named by the finding
// identity (12.1). ResearchProvider.saveItem stays the only save; never snapshot every method.
import { makeEntity } from "./entity.js";
import { gematriaFindingIdentity, gematriaIdentityOfSavedPhrase } from "./gematriaFindingIdentity.js";
import { isReportableValue } from "./calculator2029Input.js";

const clean = value => value == null ? "" : String(value).trim();
const asObject = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};

// No share-only v/s parameters: /gematria?q=...&m=... opens the professional
// calculator and recalculates ALL methods, highlighting the selected one.
export function calculatorSavedExpressionHref(selection) {
  const expression = clean(selection?.expression);
  const method = clean(selection?.methodKey);
  if (!expression || !method || !isReportableValue(selection?.resultValue)) return null;
  return "/gematria?" + new URLSearchParams({ q: expression, m: method }).toString();
}

// null when the engine did not say which version it calculated with: such a choice keeps the one phrase row.
const findingOf = selection => gematriaFindingIdentity({ expression: selection?.expression,
  methodKey: selection?.methodKey, methodVersion: selection?.methodVersion, cut: selection?.cut, cellCount: selection?.cellCount });

// The phrase row stands for this choice when it recorded this method (an old row may not know its version).
function phraseIsThisChoice(phrase, finding) {
  if (finding.cut || clean(phrase?.metadata?.method) !== finding.methodKey) return false;   // a phrase row is always the whole expression
  const named = gematriaIdentityOfSavedPhrase(phrase);
  return !named || named.id === finding.id;
}

// The saved row this choice would update or stand beside. (The name is the one both calculators already call.)
export function matchingSavedCalculatorPhrase(selection, savedItems = []) {
  const expression = clean(selection?.expression);
  if (!expression || !Array.isArray(savedItems)) return null;
  const finding = findingOf(selection);
  return (finding && savedItems.find(item => item?.type === "finding" && item.ref === finding.id))
    || savedItems.find(item => item?.type === "phrase" && clean(item.ref) === expression) || null;
}

// Personal title, note, collection membership and unrelated metadata survive an update of the same item.
export function buildCalculatorSavedEntity(selection, previous = null) {
  const href = calculatorSavedExpressionHref(selection);
  if (!href) return null;
  const expression = clean(selection.expression);
  const methodKey = clean(selection.methodKey);
  const methodLabel = clean(selection.methodLabel) || methodKey;
  const finding = findingOf(selection);
  const phrase = previous?.type === "phrase" && clean(previous.ref) === expression ? previous : null;
  const saved = finding && previous?.type === "finding" && previous.ref === finding.id ? previous : null;
  const own = saved || (finding && (finding.cut || (phrase && !phraseIsThisChoice(phrase, finding))));
  const old = own ? saved : phrase;
  const version = selection.methodVersion == null || !Number.isFinite(Number(selection.methodVersion))
    ? null : Number(selection.methodVersion);
  const title = own ? `${expression} · ${methodLabel}${finding.cut ? " · חתך" : ""}` : expression;
  const entity = makeEntity({
    type: own ? "finding" : "phrase",
    ref: own ? finding.id : expression,
    title,
    link: href,
    metadata: {
      ...asObject(old?.metadata),
      ...(own ? { expression } : {}),
      value: Number(selection.resultValue),
      method: methodKey,
      methodLabel,
      methodVersion: version,
      ...(finding ? { findingId: finding.id } : {}),   // the same in every room and for every reader, whichever kind of row holds it
      calculatorSaved: true,
      savedResultValue: Number(selection.resultValue),
    },
  });
  if (own) entity.id = finding.id;                  // the id and the ref of a finding are one (universalFindingToResearchEntity)
  if (!old) return entity;
  return {
    ...old,
    ...entity,
    title: clean(old.title) || title,
    addedAt: old.addedAt ?? entity.addedAt,
  };
}

// Semantic UI state only. The caller must ALSO check ResearchProvider's sync
// status before claiming that a change is saved to the account on the server.
export function calculatorSaveChoice(selection, savedItems = []) {
  if (!calculatorSavedExpressionHref(selection)) return "unavailable";
  const saved = matchingSavedCalculatorPhrase(selection, savedItems);
  if (!saved || (saved.type === "phrase" && buildCalculatorSavedEntity(selection, saved).type === "finding")) return "save";
  return clean(saved.metadata?.method) === clean(selection.methodKey) ? "saved" : "update";
}
