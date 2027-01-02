import { copyElsResearchReturn } from "./elsMatrixReadingSavedResult.js";
import { resolveRazielFindingReference } from "./razielFindingReference2029.js";
import {
  projectRazielConversationResolution,
  resolveRazielConversationTurn,
} from "./razielConversationResolver.js";
import {
  isRazielAdmittedNumberFollowUp,
  isRazielCurrentSurfaceQuestion,
  isRazielExplicitDepthRequest,
  razielFollowUpShape,
  razielNamesNothing,
  razielPointsAtRoom,
  razielPointsAtTwo,
  razielTopicSubjects,
  razielPriorSubjects,
  razielWithSubject,
  resolveRazielExpressionContinuationDirective,
  resolveRazielCanonicalRequest,
} from "./razielSemanticIntentGate.js";
import {
  RAZIEL_DEFAULT_VIEW_MODE,
  normalizeRazielViewMode,
} from "./razielViewMode2029.js";
import { buildRazielSurfaceContext, wholeRazielHref } from "./razielSurfaceContext.js";
import { normalizeElsRazielMatrixContext } from "./elsRazielMatrixContext.js";
import { ELS_RAZIEL_GROUNDING, normalizeElsRazielOccurrence, sameElsRazielOccurrence } from "../../../supabase/functions/_shared/elsRazielOccurrenceContext.js";
import { isRegularMethodIdentity } from "./methodIdentity.js";
import { publicReadingLinkState2029 } from "../publicReadingRelease2029.js";
import { closedAreaFlag } from "../closedAreas2029.js";
import {
  isValidRazielNavigationNumber,
  normalizeRazielNavigationAction,
  parseRazielNavigationRequest,
  razielNavigationNeedsFocus,
  resolveRazielNavigationAction,
  resolveRazielNavigationFollowUp,
} from "../../../supabase/functions/_shared/razielNavigationActions.js";
import {
  ELS_RAZIEL_PLANNING_SUBJECT,
  normalizeElsRazielPlanningAction,
  normalizeElsRazielSearchPlan,
} from "./elsRazielPlanning.js";
import {
  ELS_MATRIX_READING_SUBJECT,
  normalizeElsMatrixReadingAction,
  normalizeElsMatrixReadingResult,
  isElsReadingJobId,
} from "../../../supabase/functions/_shared/elsMatrixReadingAction.js";
import { NUMBER_PAGE_BASE } from "./numberPageAddress.js";

const RAZIEL_CANONICAL_RESEARCH_CONTRACT = "public-number-research-run-v1";
export const RAZIEL_PERSONAL_AREA_COMPANION_ACTION = "personal_area_companion_v1";
export const RAZIEL_PERSONAL_AREA_COMPANION_SUBJECT = "לווה אותי בצעד הבא באזור האישי";
const RAZIEL_PERSONAL_AREA_EVIDENCE_CONTRACT = "personal_area_checked_evidence_v1";

const PERSONAL_AREA_CAPABILITIES = new Set([
  "personal_overview",
  "life_journey",
  "saved_conversations",
  "hint_review",
]);
const PERSONAL_AREA_FOCUSES = new Set([
  "overview",
  "current_step",
  "conversation_center",
  "checked_hint",
]);
const PERSONAL_AREA_OPAQUE_REF_RE = /^(?:journey|session|finding|source|check):[A-Za-z0-9_-]{8,96}$/;

const LIMITS = Object.freeze({
  question: 300,
  factPack: 1200,
  context: 600,
  transcript: 500,
  transcriptTurn: 200,
  answer: 12000,
  threadMessages: 40,
  sourceNames: 8,
});

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

function cleanInline(value, limit = 160) {
  if (value == null) return null;
  const cleaned = String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
  return cleaned || null;
}

function cleanAnswer(value) {
  if (value == null) return "";
  return String(value)
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, LIMITS.answer);
}

function cleanInteger(value) {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function compactObject(value) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item != null && item !== ""));
}

function normalizePersonalAreaOpaqueRefs(value, limit = 6) {
  const refs = [];
  const seen = new Set();
  for (const raw of Array.isArray(value) ? value : []) {
    const ref = typeof raw === "string" ? raw.trim() : "";
    if (!PERSONAL_AREA_OPAQUE_REF_RE.test(ref) || seen.has(ref)) continue;
    seen.add(ref);
    refs.push(ref);
    if (refs.length === limit) break;
  }
  return refs;
}

// The personal area may ask the existing Raziel session for companionship only after an explicit
// click. This adapter deliberately accepts machine tokens and opaque references, never labels,
// hint text, family data, dates, media URLs, ELS terms or calculator state.
export function normalizeRazielPersonalAreaCompanionAction(value = null) {
  if (!isObject(value) || value.id !== RAZIEL_PERSONAL_AREA_COMPANION_ACTION) return null;
  const capability = typeof value.capability === "string" ? value.capability.trim() : "";
  const focus = typeof value.focus === "string" ? value.focus.trim() : "";
  if (!PERSONAL_AREA_CAPABILITIES.has(capability) || !PERSONAL_AREA_FOCUSES.has(focus)) return null;
  const rawOpaqueRefs = value.opaqueRefs ?? value.opaque_refs ?? [];
  if (!Array.isArray(rawOpaqueRefs)) return null;
  const opaqueRefs = normalizePersonalAreaOpaqueRefs(rawOpaqueRefs);
  if (opaqueRefs.length !== rawOpaqueRefs.length) return null;
  const rawEvidence = value.evidencePack ?? value.evidence_pack ?? null;
  if (rawEvidence != null && !isObject(rawEvidence)) return null;
  const evidence = rawEvidence;
  let evidencePack = null;
  if (evidence) {
    const checkRef = typeof evidence.checkRef === "string"
      ? evidence.checkRef.trim()
      : typeof evidence.check_ref === "string" ? evidence.check_ref.trim() : "";
    const rawEvidenceRefs = evidence.refs;
    if (!Array.isArray(rawEvidenceRefs)) return null;
    const evidenceRefs = normalizePersonalAreaOpaqueRefs(rawEvidenceRefs, 4)
      .filter((ref) => /^(?:finding|source):/.test(ref));
    if (
      evidence.contract === RAZIEL_PERSONAL_AREA_EVIDENCE_CONTRACT
      && evidence.checked === true
      && /^check:[A-Za-z0-9_-]{8,96}$/.test(checkRef)
      && evidenceRefs.length
      && evidenceRefs.length === rawEvidenceRefs.length
    ) {
      evidencePack = Object.freeze({
        contract: RAZIEL_PERSONAL_AREA_EVIDENCE_CONTRACT,
        checked: true,
        check_ref: checkRef,
        refs: Object.freeze(evidenceRefs),
      });
    } else return null;
  }
  return Object.freeze({
    id: RAZIEL_PERSONAL_AREA_COMPANION_ACTION,
    surface: "personal_area",
    capability,
    focus,
    opaque_refs: Object.freeze(opaqueRefs),
    ...(evidencePack ? { evidence_pack: evidencePack } : {}),
  });
}

function createPersonalAreaCompanionSnapshot(action, capturedAt) {
  return Object.freeze({
    v: 1,
    surface: "personal_area",
    capturedAt: cleanInline(capturedAt, 40),
    companionAction: action,
    description: "ליווי מפורש באזור האישי",
  });
}

function createElsPlanningSnapshot(action, capturedAt) {
  return Object.freeze({
    v: 1,
    surface: "els",
    capturedAt: cleanInline(capturedAt, 40),
    description: `תוכנית חיפוש ELS מוצעת · ${action.scope === "tanakh" ? "כל התנ״ך" : "תורה"}`,
  });
}

function sourceName(value) {
  if (typeof value === "string") return cleanInline(value, 120);
  if (!isObject(value)) return null;
  return cleanInline(
    value.original_name
      ?? value.originalName
      ?? value.source_name
      ?? value.sourceName
      ?? value.sourceLabel
      ?? value.name
      ?? value.label
      ?? value.title,
    120,
  );
}

function uniqueSourceNames(values) {
  const seen = new Set();
  const names = [];
  for (const value of values.flat(Infinity)) {
    const name = sourceName(value);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
    if (names.length === LIMITS.sourceNames) break;
  }
  return names;
}

function normalizeNumberFocus(value) {
  if (!isObject(value)) return null;
  const rawResult = value.resultValue ?? value.result;
  const resultValue = rawResult == null || rawResult === "" ? null : Number(rawResult);
  const out = compactObject({
    root: cleanInline(value.root, 40),
    expression: cleanInline(value.expression ?? value.root, 80),
    // A method button names its own method (methodKey); it outranks the method the page had selected,
    // so two different selections are never sent as the same request.
    method: cleanInline(value.methodKey ?? value.method ?? value.methodLabel, 60),
    result: resultValue != null && Number.isFinite(resultValue) ? resultValue : null,
    crossingPartner: cleanInline(value.crossingPartner ?? value.partner, 80),
  });
  return Object.keys(out).length ? out : null;
}

function normalizeReadingFocus(value) {
  if (!isObject(value)) return null;
  const out = compactObject({
    label: cleanInline(value.label, 120),
    primary: cleanInline(value.primary, 160),
    sourceLabel: cleanInline(value.sourceLabel, 120),
    reference: cleanInline(value.reference ?? value.locator, 120),
  });
  return Object.keys(out).length ? out : null;
}

function normalizeElsFocus(value) {
  if (!isObject(value)) return null;
  const occurrence = isObject(value.occurrence) ? value.occurrence : value;
  const direction = cleanInteger(occurrence.dir);
  const out = compactObject({
    term: cleanInline(occurrence.term ?? value.term ?? value.text?.term, 80),
    scope: ["torah", "tanakh"].includes(occurrence.scope ?? value.scope) ? occurrence.scope ?? value.scope : null,
    occurrence: cleanInline(occurrence.occurrenceRef ?? occurrence.occurrence_id ?? occurrence.occurrence, 120),
    corpus: cleanInline(occurrence.corpusId ?? occurrence.corpus, 80),
    start: cleanInteger(occurrence.start),
    end: cleanInteger(occurrence.end),
    skip: cleanInteger(occurrence.skip),
    dir: [-1, 1].includes(direction) ? direction : null,
  });
  const replayReady = value.grounding === ELS_RAZIEL_GROUNDING || (value.surface === "els"
    && value.result?.status === "OK" && value.result?.contract === "els_2029_projection_v1"
    && value.result?.presentationPolicy === "exact_replay_v1");
  if (replayReady && normalizeElsRazielOccurrence(out)) {
    out.grounding = ELS_RAZIEL_GROUNDING;
    if (isElsReadingJobId(value.readingJobId)) out.readingJobId = value.readingJobId;
  }
  return Object.keys(out).length ? out : null;
}

function normalizeRazielSurfaceContext(value) {
  if (!isObject(value)) return null;
  const navigation = isObject(value.navigation) ? value.navigation : {};
  const returnToValue = isObject(navigation.returnTo) ? navigation.returnTo : null;
  const returnSubject = returnToValue ? compactObject({
    type: returnToValue.subjectType,
    id: returnToValue.subjectId,
    label: returnToValue.subjectLabel,
  }) : null;
  return buildRazielSurfaceContext({
    lens: value.lens,
    journey: value.journey,
    subject: value.subjectHref ? { href: value.subjectHref } : null,
    dimensions: {
      surfaceFocus: value.focus,
      readingFocus: value.reading,
      entrySource: navigation.entrySource,
      sourceRef: navigation.sourceRef,
      journeySemanticId: navigation.journeySemanticId,
      journeyRoot: navigation.journeyRoot,
      journeyVisitedValues: navigation.journeyVisitedValues,
      surfaceSections: Array.isArray(value.sections) ? value.sections.map((label) => ({ label })) : [],
      surfaceFindings: Array.isArray(value.findings) ? value.findings.map((label) => ({ label })) : [],
    },
    selection: navigation.selection,
    returnTo: returnToValue ? {
      label: returnToValue.label,
      href: returnToValue.href,
      subject: returnSubject && Object.keys(returnSubject).length ? returnSubject : null,
    } : null,
  });
}

function describeSnapshot({ subject, number, reading, els, sourceNames }) {
  const parts = [];
  if (subject?.label || subject?.id) parts.push(`מוקד המחקר: ${subject.label || subject.id}`);
  if (reading?.primary || reading?.label) parts.push(`קוראים עכשיו: ${reading.primary || reading.label}`);
  if (number?.expression) {
    parts.push(`מוקד מספרי: ${number.expression}${number.method ? ` בשיטת ${number.method}` : ""}${number.result != null ? ` = ${number.result}` : ""}`);
  }
  if (els?.term || els?.occurrence) parts.push(`מופע ELS: ${els.term || els.occurrence}`);
  if (sourceNames.length) parts.push(`מקורות: ${sourceNames.join(" · ")}`);
  return parts.join(". ") || "אין כרגע מוקד מחקר פעיל.";
}

export function createRazielRequestContextSnapshot(context = null, view = {}, capturedAt = null) {
  const current = isObject(context) ? context : {};
  const dimensions = isObject(current.dimensions) ? current.dimensions : {};
  const subjectValue = isObject(view.subject) ? view.subject : current.subject;
  const subject = isObject(subjectValue)
    ? compactObject({
      type: cleanInline(subjectValue.type, 40),
      id: cleanInline(subjectValue.id ?? subjectValue.ref, 120),
      label: cleanInline(subjectValue.label ?? subjectValue.title, 160),
    })
    : null;
  const number = normalizeNumberFocus(view.numberFocus ?? dimensions.numberCoreFocus ?? dimensions.surfaceFocus);
  const reading = normalizeReadingFocus(view.readingFocus ?? dimensions.readingFocus);
  const els = normalizeElsFocus(view.elsFocus);
  const findingSources = Array.isArray(dimensions.surfaceFindings)
    ? dimensions.surfaceFindings.map((item) => item?.sourceLabel)
    : [];
  const sourceNames = uniqueSourceNames([
    view.sources || [],
    reading?.sourceLabel,
    dimensions.surfaceFocus?.sourceLabel,
    findingSources,
  ]);
  const journeyValue = isObject(current.journey) ? current.journey : null;
  const journey = journeyValue ? compactObject({
    kind: cleanInline(journeyValue.kind, 40),
    id: cleanInline(journeyValue.id, 120),
    position: typeof journeyValue.position === "number" || typeof journeyValue.position === "string"
      ? cleanInline(journeyValue.position, 40)
      : null,
    revisionNo: cleanInteger(journeyValue.revisionNo),
  }) : null;
  const surfaceContext = buildRazielSurfaceContext(current);
  const snapshot = {
    v: 1,
    surface: cleanInline(view.surface ?? current.surface ?? current.lens ?? subject?.type ?? "frame", 40),
    lens: cleanInline(current.lens, 60),
    subjectHref: wholeRazielHref(isObject(current.subject) ? current.subject.href : null) || null,
    subject: subject && Object.keys(subject).length ? subject : null,
    focus: compactObject({ number, reading, els }),
    journey: journey && Object.keys(journey).length ? journey : null,
    sourceNames,
    capturedAt: cleanInline(capturedAt, 40),
    ...(normalizeElsRazielMatrixContext(view.elsMatrixContext) ? { elsMatrixContext: normalizeElsRazielMatrixContext(view.elsMatrixContext) } : {}),
    ...(surfaceContext ? { surfaceContext } : {}),
  };
  return { ...snapshot, description: describeSnapshot({ subject, number, reading, els, sourceNames }) };
}

function normalizeContinuationContextSnapshot(value) {
  if (!isObject(value)) return null;
  const subjectValue = isObject(value.subject) ? value.subject : null;
  const subject = subjectValue ? compactObject({
    type: cleanInline(subjectValue.type, 40),
    id: cleanInline(subjectValue.id ?? subjectValue.ref, 120),
    label: cleanInline(subjectValue.label ?? subjectValue.title, 160),
  }) : null;
  const focusValue = isObject(value.focus) ? value.focus : {};
  const number = normalizeNumberFocus(focusValue.number);
  const reading = normalizeReadingFocus(focusValue.reading);
  const els = normalizeElsFocus(focusValue.els);
  const journeyValue = isObject(value.journey) ? value.journey : null;
  const journey = journeyValue ? compactObject({
    kind: cleanInline(journeyValue.kind, 40),
    id: cleanInline(journeyValue.id, 120),
    position: typeof journeyValue.position === "number" || typeof journeyValue.position === "string"
      ? cleanInline(journeyValue.position, 40)
      : null,
    revisionNo: cleanInteger(journeyValue.revisionNo),
  }) : null;
  const sourceNames = uniqueSourceNames([Array.isArray(value.sourceNames) ? value.sourceNames : []]);
  const surfaceContext = normalizeRazielSurfaceContext(value.surfaceContext);
  const normalized = {
    v: 1,
    surface: cleanInline(value.surface, 40) || "frame",
    lens: cleanInline(value.lens, 60),
    subjectHref: wholeRazielHref(value.subjectHref) || null,
    subject: subject && Object.keys(subject).length ? subject : null,
    focus: compactObject({ number, reading, els }),
    journey: journey && Object.keys(journey).length ? journey : null,
    sourceNames,
    capturedAt: cleanInline(value.capturedAt, 40),
    ...(normalizeElsRazielMatrixContext(value.elsMatrixContext) ? { elsMatrixContext: normalizeElsRazielMatrixContext(value.elsMatrixContext) } : {}),
    ...(surfaceContext ? { surfaceContext } : {}),
  };
  const description = cleanInline(value.description, LIMITS.context)
    || describeSnapshot({ subject, number, reading, els, sourceNames });
  return { ...normalized, description };
}

export function createRazielContinuationSnapshot({ contextSnapshot, facts = "", viewMode = RAZIEL_DEFAULT_VIEW_MODE } = {}) {
  const boundedContextSnapshot = normalizeContinuationContextSnapshot(contextSnapshot);
  if (!boundedContextSnapshot) return null;
  return Object.freeze({
    contextSnapshot: boundedContextSnapshot,
    facts: cleanInline(facts, LIMITS.factPack) || "",
    viewMode: normalizeRazielViewMode(viewMode),
  });
}

export function selectRazielContinuation(thread = [], { turnId = null, question = null } = {}) {
  const messages = Array.isArray(thread) ? thread : [];
  const targetTurnId = cleanInline(turnId, 120);
  const targetQuestion = cleanInline(question, LIMITS.question);
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "raziel" || !isObject(message.continuation)) continue;
    if (targetTurnId && cleanInline(message.turnId, 120) !== targetTurnId) continue;
    if (!targetTurnId && targetQuestion && cleanInline(message.question, LIMITS.question) !== targetQuestion) continue;
    return createRazielContinuationSnapshot(message.continuation);
  }
  return null;
}

// The conversation remembers the path (what the person asked), never an earlier answer: a finding behind that answer may
// have been corrected, removed or closed since, so each turn reads the evidence again.
export function buildRazielTranscript(thread = []) {
  const messages = (Array.isArray(thread) ? thread : []).filter((message) => message?.role !== "raziel");
  return messages.slice(-2)
    .map((message) => {
      const role = message?.role === "raziel" ? "רזיאל" : "משתמש";
      const text = cleanInline(message?.text, LIMITS.transcriptTurn);
      return text ? `${role}: ${text}` : null;
    })
    .filter(Boolean)
    .join("\n")
    .slice(0, LIMITS.transcript);
}

// A question that names its own number or expression is answered about it, not through what the room
// happens to show: the room's number focus (and its lines) is left out of this one turn. A question on
// a topic of its own also leaves out the room's finding selection and source reference.
const SURFACE_NOUN = /^ה?(?:ממצא(?:ים)?|פסוק(?:ים)?|מקור(?:ות)?|דבר(?:ים)?|תמונה|וידאו|סרטון|חוקר|מספר|ביטוי|צופן|שורה|פוסט|מאמר|נקודה|רמז|קשר|חשבון|חישוב|שיטה|ערך|הצלבה|תוצאה|פריט|סעיף|כותרת|דף|עמוד|שאלה|תשובה)(?:\s|$)/u;

function namesForeignTopic(question, snapshot) {
  if (razielFollowUpShape(question) || razielPointsAtRoom(question) || isRazielCurrentSurfaceQuestion(question)) return false;
  const topics = razielTopicSubjects(question).map((item) => String(item.label));
  if (!topics.length || topics.every((topic) => SURFACE_NOUN.test(topic))) return false;
  const number = snapshot.focus?.number;
  const surface = snapshot.surfaceContext;
  const shown = [snapshot.subject?.label, snapshot.subject?.id, number?.expression, number?.root, number?.result,
    number?.crossingPartner, surface?.focus?.label, surface?.focus?.sectionLabel, surface?.reading?.label,
    surface?.reading?.primary, snapshot.focus?.reading?.label, snapshot.focus?.reading?.primary]
    .filter((value) => value != null && value !== "").map(String);
  return !topics.some((topic) => shown.some((label) => label.includes(topic) || topic.includes(label)));
}

// What is being read and the ELS axis stay: a question about the text on screen still needs them.
function withoutSurfaceReference(surface) {
  if (!surface) return surface;
  const { focus, subjectHref, navigation, ...rest } = surface;
  const { selection, sourceRef, ...trail } = navigation || {};
  return { ...rest, ...(Object.keys(trail).length ? { navigation: trail } : {}) };
}

function roomContextFor(question, snapshot, facts) {
  if (!snapshot) return { snapshot, facts };
  const foreign = namesForeignTopic(question, snapshot);
  const number = snapshot.focus?.number;
  const request = number ? resolveRazielCanonicalRequest(question) : null;
  const named = request?.status === "resolved" ? (request.subjects || []).map((item) => String(item.label ?? item.value)) : [];
  const shown = [number?.expression, number?.root, number?.result, number?.crossingPartner, snapshot.subject?.id]
    .filter((value) => value != null).map(String);
  const dropNumber = !!number && (foreign || (named.length > 0 && !named.some((name) => shown.includes(name))));
  if (!foreign && !dropNumber) return { snapshot, facts };
  const focus = { ...snapshot.focus };
  delete focus.number;
  const pointed = foreign ? ["number", "finding"] : ["number"];
  const subject = pointed.includes(snapshot.subject?.type) ? null : snapshot.subject;
  return {
    snapshot: {
      ...snapshot, focus, subject,
      ...(foreign ? { subjectHref: null, surfaceContext: withoutSurfaceReference(snapshot.surfaceContext) } : {}),
      description: describeSnapshot({
        subject, number: null, reading: focus.reading, els: focus.els, sourceNames: foreign ? [] : snapshot.sourceNames || [],
      }),
    },
    facts: dropNumber ? String(facts || "").split("\n").filter((line) => !/^(?:שורש עמוד|מוקד מספר|מוקד נבחר):/u.test(line)).join("\n") : facts,
  };
}

function snapshotSurfaceSemantic(snapshot) {
  if (!snapshot) return null;
  const semantic = compactObject({
    surface: snapshot.surface,
    subject: snapshot.subject,
    number: snapshot.focus?.number,
    reading: snapshot.focus?.reading,
    els: snapshot.focus?.els,
    context: snapshot.surfaceContext
      || compactObject({ lens: snapshot.lens, journey: snapshot.journey, subjectHref: snapshot.subjectHref }),
  });
  return Object.keys(semantic).length ? semantic : null;
}

// Reuse a completed reading by opaque job reference, never by replaying client
// findings as facts. The server rechecks the principal, exact axis and receipts.
function withElsReadingReference(snapshot, state) {
  const focus = snapshot?.focus?.els;
  const matrix = normalizeElsRazielMatrixContext(snapshot?.elsMatrixContext);
  const axis = normalizeElsRazielOccurrence(focus);
  if (!axis || (focus.grounding !== ELS_RAZIEL_GROUNDING && !sameElsRazielOccurrence(axis, matrix?.axis))) return snapshot;
  let readingJobId = isElsReadingJobId(focus.readingJobId) ? focus.readingJobId : null;
  const previous = state?.contextSnapshot?.focus?.els;
  if (!readingJobId && sameElsRazielOccurrence(axis, previous) && isElsReadingJobId(previous?.readingJobId)) {
    readingJobId = previous.readingJobId;
  }
  for (const message of (Array.isArray(state?.thread) ? state.thread.slice(-LIMITS.threadMessages) : []).reverse()) {
    const result = message?.role === "raziel" ? message.elsMatrixReading : null;
    if (result?.contract !== "els_matrix_reading_v1" || result.state !== "COMPLETE" || result.is_test_fixture === true
      || result.provider?.kind !== "anthropic_live" || result.axis?.verification_state !== "MATCH"
      || !isElsReadingJobId(result.job?.id)
      || !sameElsRazielOccurrence(axis, { ...result.axis, corpusId: result.axis.corpus_id })) continue;
    readingJobId = result.job.id;
    break;
  }
  return { ...snapshot, focus: { ...snapshot.focus, els: { ...focus, grounding: ELS_RAZIEL_GROUNDING,
    ...(readingJobId ? { readingJobId } : {}) } } };
}

// Loaded only after an explicit submit. Request composition, conversation resolution and response
// projection are stateless adapters; the single session and its reducer remain eagerly mounted.
export function buildRazielSessionRequest({
  question,
  state,
  contextSnapshot,
  facts = "",
  intelligenceLevel = "fast",
  again = false,
  viewMode = RAZIEL_DEFAULT_VIEW_MODE,
  companionAction = null,
  elsPlanningAction = null,
  elsMatrixReadingAction = null,
  selfContained = false,
  referencedFinding = null,
} = {}) {
  const subject = cleanInline(question, LIMITS.question);
  if (!subject) return null;
  const normalizedCompanionAction = normalizeRazielPersonalAreaCompanionAction(companionAction);
  const normalizedElsPlanningAction = normalizeElsRazielPlanningAction(elsPlanningAction);
  const normalizedElsMatrixReadingAction = normalizeElsMatrixReadingAction(elsMatrixReadingAction);
  if (companionAction != null && elsPlanningAction != null) return null;
  if (elsMatrixReadingAction != null) {
    // One explicit matrix reading in this same session: it needs a valid matrix context (only its axis is used by the server), a fixed subject, deep level and no free facts.
    const readingMatrix = normalizeElsRazielMatrixContext(contextSnapshot?.elsMatrixContext);
    if (!normalizedElsMatrixReadingAction || !readingMatrix || companionAction != null || elsPlanningAction != null || subject !== ELS_MATRIX_READING_SUBJECT) return null;
    return {
      subject: ELS_MATRIX_READING_SUBJECT,
      facts: "",
      context: null,
      again: false,
      intelligenceLevel: "deep",
      surfaceSemantic: snapshotSurfaceSemantic(contextSnapshot),
      conversationResolution: null,
      researchContract: RAZIEL_CANONICAL_RESEARCH_CONTRACT,
      elsMatrixContext: readingMatrix,
      elsMatrixReadingAction: normalizedElsMatrixReadingAction,
    };
  }
  if (companionAction != null) {
    if (!normalizedCompanionAction || subject !== RAZIEL_PERSONAL_AREA_COMPANION_SUBJECT) return null;
    return {
      subject: RAZIEL_PERSONAL_AREA_COMPANION_SUBJECT,
      facts: "",
      context: null,
      again: false,
      intelligenceLevel: "fast",
      surfaceSemantic: { surface: "personal_area" },
      conversationResolution: null,
      researchContract: RAZIEL_CANONICAL_RESEARCH_CONTRACT,
      companionAction: normalizedCompanionAction,
    };
  }
  if (elsPlanningAction != null) {
    if (!normalizedElsPlanningAction || subject !== ELS_RAZIEL_PLANNING_SUBJECT) return null;
    return {
      subject: ELS_RAZIEL_PLANNING_SUBJECT,
      facts: "",
      context: null,
      again: false,
      intelligenceLevel: normalizedElsPlanningAction.locked_phrases.length
        && normalizedElsPlanningAction.story.length <= 240 ? "fast" : "deep",
      surfaceSemantic: { surface: "els" },
      conversationResolution: null,
      researchContract: RAZIEL_CANONICAL_RESEARCH_CONTRACT,
      elsPlanningAction: normalizedElsPlanningAction,
    };
  }
  // The room as it is sent with this question (its number focus is left out when the question is about another subject).
  ({ snapshot: contextSnapshot, facts } = roomContextFor(subject, contextSnapshot, facts));
  const surfaceSemantic = snapshotSurfaceSemantic(contextSnapshot);
  const matrixContext = normalizeElsRazielMatrixContext(contextSnapshot?.elsMatrixContext);
  // A rewritten follow-up already names its subject: it is read on its own, not against the thread.
  const resolvedTurn = resolveRazielConversationTurn({
    question: subject,
    thread: selfContained ? [] : state?.thread,
    surfaceSemantic: selfContained ? null : surfaceSemantic,
  });
  const transcript = buildRazielTranscript(state?.thread);
  const block = transcript ? `שיחה אחרונה:\n${transcript}` : "";
  const heading = cleanInline(contextSnapshot?.description, LIMITS.context) || "";
  const headingRoom = Math.max(0, LIMITS.context - block.length - (block && heading ? 1 : 0));
  const boundedContext = [heading.slice(0, headingRoom), block]
    .filter(Boolean)
    .join("\n")
    .slice(0, LIMITS.context) || null;
  return {
    subject,
    facts: matrixContext || surfaceSemantic?.els?.grounding === ELS_RAZIEL_GROUNDING ? "" : cleanInline(facts, LIMITS.factPack) || "",
    context: boundedContext,
    again: Boolean(again),
    intelligenceLevel: intelligenceLevel === "deep" ? "deep" : "fast",
    surfaceSemantic,
    conversationResolution: projectRazielConversationResolution(resolvedTurn),
    researchContract: RAZIEL_CANONICAL_RESEARCH_CONTRACT,
    ...(matrixContext ? { elsMatrixContext: matrixContext } : {}),
    // A pointed finding is read again by its own row, under the permission of the moment.
    ...(referencedFinding?.researchObjectId ? { referencedFinding: { research_object_id: referencedFinding.researchObjectId } }
      : referencedFinding?.ref ? { referencedFinding: { finding_ref: referencedFinding.ref } } : {}),
    ...(normalizeRazielViewMode(viewMode) !== RAZIEL_DEFAULT_VIEW_MODE
      ? { viewMode: normalizeRazielViewMode(viewMode) }
      : {}),
  };
}

// ── Canonical navigation actions (RAZIEL_CANONICAL_NAVIGATION_ACTIONS_V1) ──────────────────────────
// Explicit navigation requests are answered here, deterministically, before any request is built:
// no model, no transport, no URL from model output. Grammar, routes and copy live in the shared
// module that wa-raziel also imports. This adapter only supplies the VERIFIED conversation focus:
// a number the person typed, a server-calculated value in the answer's evidence summary, a page we
// opened ourselves, or the current surface's number subject. Anything else asks instead of guessing.

function distinctNumbers(values) {
  return [...new Set(values.filter((value) => isValidRazielNavigationNumber(value)).map(Number))];
}

function focusFromRazielMessage(message) {
  const navigated = cleanInteger(message.navigationAction?.number);
  if (isValidRazielNavigationNumber(navigated)) return { number: navigated, source: "conversation" };
  const calculations = normalizeRazielEvidenceSummary(message.evidenceSummary)?.calculations || [];
  const regular = calculations.filter((item) => isRegularMethodIdentity(item.method));
  const values = distinctNumbers((regular.length ? regular : calculations).map((item) => item.value));
  if (values.length === 1) return { number: values[0], source: "conversation" };
  return values.length > 1 ? { ambiguous: true } : null;
}

function focusFromUserMessage(message) {
  const identities = Array.isArray(message.identity_resolution?.identities) ? message.identity_resolution.identities : [];
  if (!identities.length) {
    // A navigation request keeps the same topic; any other message without a resolved subject ends the stretch,
    // so an older number is never reached across an unrelated conversation.
    return parseRazielNavigationRequest(message.text) ? null : { unresolved: true };
  }
  const numbers = distinctNumbers(identities.filter((item) => item?.type === "number").map((item) => cleanInteger(item.value ?? item.id)));
  if (numbers.length === 1) return { number: numbers[0], source: "conversation" };
  if (numbers.length > 1) return { ambiguous: true };
  // The latest subject is an expression/word whose value was not verified in its answer: do not reach
  // past it to an older number.
  return { unresolved: true };
}

// Most recent verified focus wins; the current surface subject is only a fallback for a thread
// that has no subject of its own.
export function selectRazielVerifiedNumberFocus({ thread = [], surfaceSemantic = null } = {}) {
  const messages = Array.isArray(thread) ? thread : [];
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!isObject(message)) continue;
    // A personal-area companion answer is private context: it never supplies a navigation focus and ends the stretch.
    if (message.role === "raziel" && messages[index - 1]?.role === "user"
      && messages[index - 1].text === RAZIEL_PERSONAL_AREA_COMPANION_SUBJECT) return null;
    const found = message.role === "raziel" ? focusFromRazielMessage(message)
      : message.role === "user" ? focusFromUserMessage(message) : null;
    if (!found) continue;
    return found.unresolved ? null : found;
  }
  const subject = surfaceSemantic?.subject;
  if (subject?.type === "number") {
    const number = cleanInteger(subject.id ?? subject.label);
    if (isValidRazielNavigationNumber(number)) return { number, source: "surface" };
  }
  return null;
}

// Presentation state of a registry link for a PUBLIC visitor, from the same router the pages use. A closed route is never
// offered as open by Raziel; the resolver answers with the honest reason and the registry's open alternative instead.
const RAZIEL_OPEN_ROUTE_STATES = new Set(["public", "continuation", "account", "service-closed", "post-lookup"]);
export function razielSiteLinkState(item) {
  if (item?.external) return "open";
  if (closedAreaFlag(item?.href)) return "closed"; // the live switch the menu, the footer and the page follow
  return RAZIEL_OPEN_ROUTE_STATES.has(publicReadingLinkState2029(item?.href)) ? "open" : "closed";
}

export function resolveRazielNavigationTurn({ question, state, contextSnapshot } = {}) {
  const thread = Array.isArray(state?.thread) ? state.thread : [];
  const latest = thread[thread.length - 1];
  if (isObject(latest?.navigationClarify)) {
    const followUp = resolveRazielNavigationFollowUp({ text: question, pendingIntent: latest.navigationClarify.intent });
    if (followUp) return followUp;
  }
  const request = parseRazielNavigationRequest(question);
  if (!request) return null;
  const focus = razielNavigationNeedsFocus(request)
    ? selectRazielVerifiedNumberFocus({ thread, surfaceSemantic: snapshotSurfaceSemantic(contextSnapshot) })
    : null;
  return resolveRazielNavigationAction({ request, focus, linkState: razielSiteLinkState });
}

export function createRazielNavigationTurnSucceededAction({ state, navigation, completedAt }) {
  const action = navigation?.type === "navigate" ? normalizeRazielNavigationAction(navigation) : null;
  const answer = cleanAnswer(navigation?.message);
  const turn = state?.currentTurn || {};
  const message = {
    role: "raziel",
    text: answer,
    level: "deterministic",
    question: turn.question || null,
    turnId: turn.id || null,
    continuation: null,
    sourceNames: [],
    grounding: "deterministic",
    ...(action ? { navigationAction: action } : {}),
    ...(navigation?.type === "finding_clarify" ? { findingClarify: { items: navigation.items } } : {}),
    ...(navigation?.type === "clarify" ? { navigationClarify: { intent: navigation.intent, reason: navigation.reason } } : {}),
  };
  return {
    type: "turn_succeeded",
    patch: {
      thread: [...(Array.isArray(state?.thread) ? state.thread : []), message].slice(-LIMITS.threadMessages),
      busy: false,
      currentTurn: { ...turn, status: "complete", completedAt },
      response: { v: 1, answer, deterministic: true, intelligenceLevel: "deterministic", sourceNames: [] },
      provenance: compactObject({
        turnId: cleanInline(turn.id, 120),
        transport: "deterministic_navigation",
        requestedAt: cleanInline(turn.startedAt, 40),
        completedAt: cleanInline(completedAt, 40),
        intelligenceLevel: "deterministic",
        deterministic: true,
        basis: "raziel_canonical_navigation_actions_v1",
        modelCalls: 0,
        sourceNames: [],
      }),
      status: "ready",
      announcement: "רזיאל מוכן.",
    },
  };
}

// ── Follow-up turns ───────────────────────────────────────────────────────────────────────────
// "מה המשמעות שלו?", "למה?", "ובשיטת קדמי?": the subject is taken from the person's own earlier
// turns, or from the room they are in, and the turn is sent as one explicit question about it.
// Earlier answers are never read as evidence; the server checks the subject again.
const ROOM_SUBJECT_TYPES = new Set(["number", "post", "topic", "person", "book", "event", "place", "name", "verse", "phrase", "word", "entity", "source"]);
const FOLLOW_UP_CLARIFY = "על מה לשאול? אפשר לכתוב את המספר, השם או הביטוי, ואמשיך משם.";

function razielRoomSubject(snapshot) {
  const calculator = /^(?:gematria|calculator(?:-pro)?(?:-2029)?)$/u.test(String(cleanInline(snapshot?.surface, 40) || ""));
  const expression = calculator ? cleanInline(snapshot?.focus?.number?.expression, 120) : "";
  if (expression) return { type: "phrase", label: expression };
  const subject = snapshot?.subject;
  const type = String(cleanInline(subject?.type, 30) || "").toLowerCase();
  if (!subject || !ROOM_SUBJECT_TYPES.has(type)) return null;
  if (type === "number") {
    const value = cleanInteger(subject.id ?? subject.label);
    return value >= 1 && value <= 999999 ? { type: "number", value, label: String(value) } : null;
  }
  const label = cleanInline(subject.label ?? subject.id, 120);
  return label ? { type: "phrase", label } : null;
}

const identitiesAsSubjects = (message) => (Array.isArray(message?.identity_resolution?.identities) ? message.identity_resolution.identities : [])
  .flatMap((identity) => {
    if (identity?.type === "number") {
      const value = cleanInteger(identity.value ?? identity.id);
      return value >= 1 && value <= 999999 ? [{ type: "number", value, label: String(value) }] : [];
    }
    const label = cleanInline(identity?.label, 120);
    return label && (identity.type === "phrase" || identity.type === "word") ? [{ type: "phrase", label }] : [];
  });

const identityOf = (subject) => (subject.type === "number"
  ? { type: "number", value: subject.value, identity_key: `number:${subject.value}` }
  : { type: "phrase", label: subject.label, identity_key: `phrase:${subject.label}` });

function resolveRazielFollowUpTurn({ question, thread, contextSnapshot }) {
  const shape = razielFollowUpShape(question);
  if (!shape) return null;
  const messages = Array.isArray(thread) ? thread : [];
  const turns = messages.map((message, position) => ({ message, position })).filter(({ message }) => message?.role === "user");
  const prior = razielPriorSubjects(turns.map(({ message }) => ({ text: message.text, subjects: identitiesAsSubjects(message) })),
    { two: razielPointsAtTwo(question) });
  const talk = prior.subjects;
  const shown = razielRoomSubject(contextSnapshot);
  // "המספר הזה" in a room that is not a number cannot mean the room.
  const room = shown && shown.type !== "number" && /(?:^|\s)ו?ה?מספר\s+הזה/u.test(question) ? null : shown;
  // The room "moved" when the person is now on a different subject than the one shown when they asked.
  const answered = prior.index >= 0 ? messages.slice(turns[prior.index].position + 1).find((message) => message?.role === "raziel") : null;
  const roomThen = razielRoomSubject(answered?.continuation?.contextSnapshot);
  const moved = Boolean(room && talk.length && (roomThen?.label || "") !== room.label && !talk.some((subject) => subject.label === room.label));

  const chosen = room && (razielPointsAtRoom(question) || moved || !talk.length)
    ? { subjects: [room], source: "room" }
    : talk.length ? { subjects: talk, source: "conversation" } : null;
  if (!chosen) {
    const focus = contextSnapshot?.focus || {};
    const onScreen = focus.number || focus.reading || focus.els || contextSnapshot?.elsMatrixContext;
    if (onScreen || isRazielCurrentSurfaceQuestion(question)) return null;
    // The topic changed to something that cannot be read as a subject: ask as is, without an older one.
    if (prior.index >= 0) return { standalone: true };
    // A full sentence with its own content is sent as it is; only a bare pointer asks back.
    return turns.length || !(razielNamesNothing(question) || question.split(/\s+/u).length <= 3) ? null : { clarify: FOLLOW_UP_CLARIFY };
  }
  // "תפרט לי אותן" does not point at one number.
  if (chosen.subjects.length < 2 && chosen.subjects[0].type === "number"
    && /(?:^|\s)ו?(?:אותם|אותן|שלהם|שלהן|עליהם|עליהן)(?:[?!.]|\s|$)/u.test(question)) return { standalone: true };
  const label = chosen.subjects.map((subject) => subject.label).join(" ו־");
  // Forms that both sides already execute with the carried identity keep their exact words.
  const carried = chosen.source === "conversation"
    && chosen.subjects.every((subject) => (subject.type === "number"
      ? isRazielAdmittedNumberFollowUp(question)
      : Boolean(resolveRazielExpressionContinuationDirective(question))));
  return {
    question: carried || isRazielCurrentSurfaceQuestion(question) ? null : razielWithSubject(question, label),
    subjects: chosen.subjects,
    source: chosen.source,
    label,
  };
}

// "בדוק לעומק" repeats a turn whose words were shown with what was checked ("… · 358"). The same
// resolution runs again on the words the person typed, against the conversation before that turn.
function razielRepeatedQuestion(subject, thread, turnId, contextSnapshot) {
  const messages = Array.isArray(thread) ? thread : [];
  const at = messages.findIndex((message) => message?.role === "user" && message.turnId === turnId);
  const typed = at >= 0 ? cleanInline(messages[at].text, LIMITS.question).split(" · ")[0] : "";
  if (!typed || typed === cleanInline(messages[at].text, LIMITS.question)) return null;
  const before = messages.slice(0, at);
  const reference = resolveRazielFindingReference(typed, before);
  if (reference?.question) return reference.question;
  return resolveRazielFollowUpTurn({ question: typed, thread: before, contextSnapshot })?.question || null;
}

export function prepareRazielSessionSubmission({
  question,
  state,
  researchContext,
  facts = "",
  intelligenceLevel = "fast",
  again = false,
  view = {},
  projection = null,
  viewMode = null,
  viewModeOverride = null,
  continuationTurnId = null,
  companionAction = null,
  elsPlanningAction = null,
  elsMatrixReadingAction = null,
  startedAt,
  createTurnId,
} = {}) {
  const normalizedCompanionAction = normalizeRazielPersonalAreaCompanionAction(companionAction);
  const normalizedElsPlanningAction = normalizeElsRazielPlanningAction(elsPlanningAction);
  const normalizedElsMatrixReadingAction = normalizeElsMatrixReadingAction(elsMatrixReadingAction);
  const subject = cleanInline(
    normalizedCompanionAction
      ? RAZIEL_PERSONAL_AREA_COMPANION_SUBJECT
      : normalizedElsPlanningAction ? ELS_RAZIEL_PLANNING_SUBJECT
        : normalizedElsMatrixReadingAction ? ELS_MATRIX_READING_SUBJECT : question,
    LIMITS.question,
  );
  if (!subject) return null;
  if (view?.elsMatrixContext != null && !normalizeElsRazielMatrixContext(view.elsMatrixContext)) return null;
  if (companionAction != null && !normalizedCompanionAction) return null;
  if (elsPlanningAction != null && !normalizedElsPlanningAction) return null;
  if (companionAction != null && elsPlanningAction != null) return null;
  // The reading is an explicit action of its own: it never rides with another action, never repeats/continues a turn, and always carries the matrix it reads around.
  if (elsMatrixReadingAction != null && (!normalizedElsMatrixReadingAction || companionAction != null || elsPlanningAction != null || again
    || continuationTurnId != null || viewModeOverride != null || !normalizeElsRazielMatrixContext(view?.elsMatrixContext))) return null;
  const oldMatrix = normalizeElsRazielMatrixContext(state?.contextSnapshot?.elsMatrixContext);
  const currentEls = normalizeElsFocus(view?.elsFocus);
  const sameMatrix = sameElsRazielOccurrence(currentEls, oldMatrix?.axis);
  const requestView = view?.elsMatrixContext || !sameMatrix ? view : { ...view, elsMatrixContext: oldMatrix };
  // Navigation is checked ONLY for an ordinary explicit request. The personal-area companion action, continuations
  // (deepen / one-shot / again) and per-request view-mode overrides are decided above and never routed as navigation.
  const ordinaryExplicitRequest = !normalizedCompanionAction
    && !normalizedElsPlanningAction
    && !normalizedElsMatrixReadingAction
    && companionAction == null
    && elsPlanningAction == null
    && elsMatrixReadingAction == null
    && !again
    && continuationTurnId == null
    && viewModeOverride == null;
  // "תעמיק בנקודה השנייה": the referenced item becomes an explicit question, so the server checks it again.
  let reference = null;
  let followUp = null;
  if (ordinaryExplicitRequest) {
    const navContextSnapshot = createRazielRequestContextSnapshot(researchContext, requestView, startedAt);
    reference = resolveRazielFindingReference(subject, state?.thread);
    let navigation = reference?.type === "finding_clarify" ? reference
      : reference ? null : resolveRazielNavigationTurn({ question: subject, state, contextSnapshot: navContextSnapshot });
    if (!navigation && !reference) {
      followUp = resolveRazielFollowUpTurn({ question: subject, thread: state?.thread, contextSnapshot: navContextSnapshot });
      if (followUp?.clarify) navigation = { type: "follow_up_clarify", message: followUp.clarify };
    }
    if (navigation) {
      return {
        navigation,
        request: null,
        contextSnapshot: navContextSnapshot,
        turn: {
          id: createTurnId(),
          question: subject,
          identityResolution: null,
          intelligenceLevel: "fast",
          again: false,
          projection: projection === "mobile" ? "mobile" : projection === "desktop" ? "desktop" : null,
          startedAt,
          continuation: null,
        },
      };
    }
    // An already-open companion can still carry occurrence A after the page
    // selects B. Do not answer A as if it were B; reopen on the selected locus.
    const selected = researchContext?.selection;
    if ((currentEls?.grounding === ELS_RAZIEL_GROUNDING || sameMatrix) && selected?.entityType === "els"
      && (selected.corpus !== currentEls.scope || String(selected.term || "").replace(/\s/gu, "") !== currentEls.term
        || ["start", "skip", "dir"].some(key => selected[key] !== currentEls[key]))) return null;
  }
  const continuation = again ? selectRazielContinuation(state?.thread, {
    turnId: continuationTurnId,
    question: subject,
  }) : null;
  const contextSnapshot = continuation?.contextSnapshot
    || createRazielRequestContextSnapshot(researchContext, requestView, startedAt);
  const selectedFacts = continuation ? continuation.facts : facts;
  const selectedContextSnapshot = normalizedCompanionAction
    ? createPersonalAreaCompanionSnapshot(normalizedCompanionAction, startedAt)
    : normalizedElsPlanningAction
      ? createElsPlanningSnapshot(normalizedElsPlanningAction, startedAt)
    : normalizedElsMatrixReadingAction ? contextSnapshot : withElsReadingReference(contextSnapshot, state);
  // A plain continuation (deepen) keeps the mode of the answer it extends. A one-shot per-request mode (the surprise)
  // replaces it for this request only; the stored answer and the session's own mode are not modified.
  const oneShotViewMode = viewModeOverride == null ? null : normalizeRazielViewMode(viewModeOverride);
  const selectedViewMode = continuation?.viewMode && !oneShotViewMode ? continuation.viewMode : oneShotViewMode ?? viewMode ?? state?.viewMode;
  // "מתפרע" is an explicit request for interpretive depth: the user's choice of that mode (or of the one-shot) sends
  // intelligence_level "deep". The server never derives a provider or model from view_mode; its router still owns that choice.
  const repeated = again ? razielRepeatedQuestion(subject, state?.thread, continuationTurnId, selectedContextSnapshot) : null;
  const request = buildRazielSessionRequest({
    question: cleanInline(reference?.question || followUp?.question || repeated || subject, LIMITS.question),
    state,
    contextSnapshot: selectedContextSnapshot,
    facts: normalizedCompanionAction || normalizedElsPlanningAction || normalizedElsMatrixReadingAction ? "" : selectedFacts,
    intelligenceLevel: normalizeRazielViewMode(selectedViewMode) === "exploratory"
      || (ordinaryExplicitRequest && isRazielExplicitDepthRequest(subject)) ? "deep" : intelligenceLevel,
    again,
    viewMode: selectedViewMode,
    companionAction: normalizedCompanionAction,
    elsPlanningAction: normalizedElsPlanningAction,
    elsMatrixReadingAction: normalizedElsMatrixReadingAction,
    selfContained: Boolean(followUp?.question || followUp?.standalone || repeated),
    referencedFinding: reference?.type === "resolved" && (reference.researchObjectId || reference.ref) ? reference : null,
  });
  if (!request) return null;
  const readingAxis = selectedContextSnapshot?.elsMatrixContext?.axis;
  // A resumed job keeps its start-time view. The currently displayed view is never its new origin.
  const readingAction = normalizedElsMatrixReadingAction;
  const previousReading = readingAction && [...(state?.thread || []), state?.currentTurn].filter(Boolean).reverse().find(item =>
    (readingAction.job_id && readingAction.job_id === (item.elsMatrixReading?.job?.id || item.progress?.jobId))
    || (readingAction.job_token && readingAction.job_token === (item.elsMatrixReading?.job?.token || item.progress?.jobToken)));
  const candidateSnapshot = readingAction?.op === "start" ? view?.elsReturnSnapshot : previousReading?.elsReturnSnapshot;
  const returnSnapshot = readingAction && readingAxis
    ? copyElsResearchReturn(candidateSnapshot, { ...readingAxis, corpus: readingAxis.scope }) : null;
  const turn = {
    ...(returnSnapshot ? { elsReturnSnapshot: returnSnapshot } : {}),
    id: createTurnId(),
    question: normalizedElsPlanningAction
      ? cleanInline(normalizedElsPlanningAction.story, LIMITS.question)
      // The person's own words stay in the thread, with the item that was actually checked.
      : reference ? cleanInline(`${subject} · ${reference.label}`, LIMITS.question)
        : followUp?.question ? cleanInline(`${subject} · ${followUp.label}`, LIMITS.question)
          : repeated ? subject : request.subject,
    // A follow-up keeps its subject in the thread, so the next turn and "פתח את הדף" still know it.
    identityResolution: followUp?.subjects ? {
      identities: followUp.subjects.map(identityOf),
      explicit_text_computation: false,
    } : request.conversationResolution ? {
      identities: request.conversationResolution.identities,
      explicit_text_computation: false,
    } : null,
    intelligenceLevel: request.intelligenceLevel,
    again: request.again,
    ...(normalizedElsMatrixReadingAction ? { kind: "els_matrix_reading", readingOp: normalizedElsMatrixReadingAction.op } : {}),
    projection: projection === "mobile" ? "mobile" : projection === "desktop" ? "desktop" : null,
    startedAt,
    continuation: createRazielContinuationSnapshot({
      contextSnapshot: selectedContextSnapshot,
      facts: request.facts,
      viewMode: selectedViewMode,
    }),
  };
  return { request, turn, contextSnapshot: selectedContextSnapshot };
}

// What a server answer reports about the mode it actually applied (plan_meta.view_mode / view_mode).
// "applied:false" (no Bundle / quota / degraded) must never be presented as a landscape/exploratory answer.
export function normalizeRazielViewModeReport(response) {
  const raw = response?.view_mode ?? response?.plan_meta?.view_mode;
  if (!raw || typeof raw !== "object") return null;
  const requested = normalizeRazielViewMode(raw.requested);
  if (requested === RAZIEL_DEFAULT_VIEW_MODE) return null;
  return Object.freeze({
    requested,
    applied: raw.applied === true,
    reason: typeof raw.reason === "string" ? raw.reason.slice(0, 40) : null,
  });
}


export function extractRazielSourceNames(response = null) {
  if (!isObject(response)) return [];
  const provenanceSources = isObject(response.provenance) ? response.provenance.sources : [];
  return uniqueSourceNames([response.sources || [], response.evidence || [], provenanceSources || []]);
}

export function normalizeRazielEvidenceSummary(value = null) {
  if (!isObject(value)) return null;
  const numberLink = (input) => {
    const value = cleanInteger(input);
    return value && value >= 1 && value <= 999999 ? { value, href: `${NUMBER_PAGE_BASE}/${value}` } : null;
  };
  const calculations = (Array.isArray(value.calculations) ? value.calculations : []).slice(0, 6).flatMap((item) => {
    if (!isObject(item)) return [];
    const expression = cleanInline(item.expression, 120);
    const method = cleanInline(item.method, 60);
    const link = item.value === 0 ? { value: 0 } : numberLink(item.value);
    const partner = cleanInline(item.partner, 120);
    const methodVersion = cleanInteger(item.method_version ?? item.methodVersion);
    return expression && method && link ? [{ expression, method, ...link, ...(partner ? { partner } : {}), ...(methodVersion ? { methodVersion } : {}) }] : [];
  });
  const findings = (Array.isArray(value.findings) ? value.findings : []).slice(0, 8).flatMap((item) => {
    if (!isObject(item)) return [];
    const label = cleanInline(item.label, 140);
    if (!label) return [];
    const link = numberLink(item.value);
    const methods = (Array.isArray(item.methods) ? item.methods : []).slice(0, 4).flatMap((methodItem) => {
      if (!isObject(methodItem)) return [];
      const method = cleanInline(methodItem.method, 60);
      const methodLink = numberLink(methodItem.value);
      return method && methodLink ? [{ method, value: methodLink.value }] : [];
    });
    // A finding keeps who it is along the conversation: its identity, its source, and the row it can be read again by.
    const researchObjectId = cleanInline(item.research_object_id ?? item.researchObjectId, 64);
    const findingId = cleanInline(item.finding_id ?? item.findingId, 200);
    const sourceRef = cleanInline(item.source_ref ?? item.sourceRef, 200);
    const alsoIds = [item.also_research_object_ids ?? item.alsoResearchObjectIds].flat()
      .map((id) => cleanInline(id, 64)).filter(Boolean).slice(0, 8);
    return [{
      label,
      lane: cleanInline(item.lane, 40),
      method: cleanInline(item.method, 60),
      sourceName: cleanInline(item.source_name ?? item.sourceName, 120),
      ...(researchObjectId ? { researchObjectId } : {}),
      ...(findingId ? { findingId } : {}),
      ...(sourceRef ? { sourceRef } : {}),
      ...((item.method_version_status ?? item.methodVersionStatus) === "not_recorded" ? { methodVersionStatus: "not_recorded" } : {}),
      ...(alsoIds.length ? { alsoResearchObjectIds: alsoIds } : {}),
      ...(link || {}),
      ...(methods.length ? { methods } : {}),
    }];
  });
  if (!calculations.length && !findings.length) return null;
  return {
    title: cleanInline(value.title, 100) || "מה רזיאל מצא",
    calculations,
    findings,
    mapAvailable: value.map_available === true || value.mapAvailable === true,
  };
}

export function formatRazielEvidenceSummary(value = null, { expanded = false } = {}) {
  const summary = normalizeRazielEvidenceSummary(value);
  if (!summary) return "";
  const count = summary.calculations.length + summary.findings.length;
  if (!expanded) {
    return summary.mapAvailable
      ? `🔎 רזיאל מצא ${count} חיבורים מאחורי התשובה · אפשר לפתוח את התמונה המלאה.`
      : `🔎 רזיאל מצא ${count} חיבורים מאחורי התשובה.`;
  }
  const lines = [];
  const seen = new Set();
  const add = (text) => {
    if (!text || seen.has(text)) return;
    seen.add(text);
    lines.push(`• ${text}`);
  };
  for (const item of summary.calculations) add(`${item.expression} · ${item.method} = ${item.value} · חישוב מאומת`);
  for (const item of summary.findings) {
    const methodText = item.methods?.length
      ? item.methods.map((method) => `${method.method}=${method.value}`).join(" · ")
      : [item.method, item.value].filter((part) => part !== null && part !== undefined && part !== "").join(" = ");
    const lane = item.lane === "source_claim" ? "טענת מקור" : item.lane === "engine_finding" ? "ממצא מחושב" : "חישוב שנבדק";
    add(`${item.label}${methodText ? ` · ${methodText}` : ""} · ${lane}${item.sourceName ? ` · ${item.sourceName}` : ""}`);
  }
  return [`🔎 ${summary.title}`, ...lines, "כך הגענו לתשובה; הטקסט שמעל הוא ההסבר של רזיאל.", ...(summary.mapAvailable ? ["כדי לראות את כל הקשרים, אפשר לבחור „🗺️ פתח מפת מחקר” שמתחת."] : [])].join("\n");
}

const RAZIEL_SUGGESTED_ACTION_LABELS = Object.freeze({
  all_methods: "בדוק בכל השיטות",
  save_conversation: "שמור את השיחה",
  deepen: "להעמיק בתשובה",
  save_as_life_journey_hint: "שמור כרמז במסע שלי",
});

// suggested_paths is an executable surface, not prose. Accept only the closed server registry,
// derive labels locally, and cap it at two actions even if an older or malformed response sends more.
export function normalizeRazielSuggestedActions(value = null) {
  if (!Array.isArray(value)) return [];
  const actions = [];
  const seen = new Set();
  for (const item of value) {
    if (!isObject(item) || seen.has(item.id)) continue;
    if (item.id === "all_methods") {
      const subject = cleanInline(item.subject, 120);
      if (!subject) continue;
      actions.push({ id: item.id, label: RAZIEL_SUGGESTED_ACTION_LABELS[item.id], subject });
    } else if (item.id === "open_number") {
      const href = typeof item.href === "string" ? item.href.trim() : "";
      const match = href.match(/^\/(?:2029\/)?number\/([1-9]\d{0,5})$/);
      const number = match ? Number(match[1]) : 0;
      if (!Number.isSafeInteger(number) || number < 1 || number > 999999) continue;
      actions.push({ id: item.id, label: `פתח את המספר ${number}`, href: `${NUMBER_PAGE_BASE}/${number}` });
    } else if (item.id === "save_as_life_journey_hint") {
      if (item.href !== "/2029/journey?focus=hints") continue;
      actions.push({
        id: item.id,
        label: RAZIEL_SUGGESTED_ACTION_LABELS[item.id],
        href: "/2029/journey?focus=hints",
      });
    } else if (item.id === "save_conversation" || item.id === "deepen") {
      actions.push({ id: item.id, label: RAZIEL_SUGGESTED_ACTION_LABELS[item.id] });
    } else {
      continue;
    }
    seen.add(item.id);
    if (actions.length === 2) break;
  }
  return actions;
}

export function normalizeRazielResponse(response, requestedLevel = "fast", request = null) {
  if (!isObject(response)) return null;
  const answer = cleanAnswer(response.answer);
  if (!answer) return null;
  const intelligenceLevel = response.deterministic
    ? "deterministic"
    : cleanInline(response.intelligence_level, 30) || (requestedLevel === "deep" ? "deep" : "fast");
  const viewModeReport = normalizeRazielViewModeReport(response);
  const evidenceSummary = normalizeRazielEvidenceSummary(response.evidence_summary);
  const suggestedActions = normalizeRazielSuggestedActions(response.suggested_paths);
  const elsSearchPlan = request?.elsPlanningAction
    ? normalizeElsRazielSearchPlan(response.els_search_plan, request.elsPlanningAction)
    : null;
  // A reading result is trusted only as the answer to a reading action that this session sent: otherwise an ordinary answer could never carry one.
  const elsMatrixReading = request?.elsMatrixReadingAction
    ? normalizeElsMatrixReadingResult(response.els_matrix_reading)
    : null;
  // The conversation stays readable.  The full calculation/source appendix belongs to the
  // explicit Research Map action; ordinary and exploratory answers retain only a compact,
  // auditable pointer while keeping the structured evidence on the message object.
  const evidenceText = formatRazielEvidenceSummary(response.evidence_summary, {
    expanded: viewModeReport?.requested === "landscape" && viewModeReport.applied === true,
  });
  return {
    v: cleanInteger(response.v) || 1,
    answer: evidenceText ? `${answer.slice(0, Math.max(1, LIMITS.answer - evidenceText.length - 2)).trim()}\n\n${evidenceText}` : answer,
    deterministic: response.deterministic === true,
    intelligenceLevel,
    sourceNames: extractRazielSourceNames(response),
    ...(evidenceSummary ? { evidenceSummary } : {}),
    ...(suggestedActions.length ? { suggestedActions } : {}),
    ...(viewModeReport ? { viewMode: viewModeReport } : {}),
    ...(elsSearchPlan ? { elsSearchPlan } : {}),
    ...(elsMatrixReading ? { elsMatrixReading } : {}),
  };
}

function normalizeUsage(value) {
  if (!isObject(value)) return null;
  const inputTokens = cleanInteger(value.input_tokens ?? value.inputTokens);
  const outputTokens = cleanInteger(value.output_tokens ?? value.outputTokens);
  const usage = compactObject({ inputTokens, outputTokens });
  return Object.keys(usage).length ? usage : null;
}

export function createRazielProvenance({ response, turn, completedAt }) {
  const normalized = normalizeRazielResponse(response, turn?.intelligenceLevel);
  if (!normalized) return null;
  const plan = isObject(response.plan_meta) ? response.plan_meta : {};
  return compactObject({
    turnId: cleanInline(turn?.id, 120),
    transport: "askRaziel",
    requestedAt: cleanInline(turn?.startedAt, 40),
    completedAt: cleanInline(completedAt, 40),
    responseContract: normalized.v,
    intelligenceLevel: normalized.intelligenceLevel,
    deterministic: normalized.deterministic,
    basis: cleanInline(response.basis, 80),
    traceId: cleanInline(response.trace_id ?? response.traceId, 120),
    engine: cleanInline(response.engine, 80),
    model: cleanInline(response.model, 120),
    capabilityClass: cleanInline(plan.capability_class, 80),
    // 'ready' only when the server built a valid canonical Result Bundle for this answer (gates the one-shot surprise action).
    bundleStatus: cleanInline(isObject(plan.canonical_result_bundle) ? plan.canonical_result_bundle.status : null, 20),
    viewMode: normalized.viewMode
      ? (normalized.viewMode.applied ? normalized.viewMode.requested : `${normalized.viewMode.requested}:not_applied`)
      : null,
    usage: normalizeUsage(response.usage),
    sourceNames: normalized.sourceNames,
  });
}

export function createRazielTurnSucceededAction({ state, response, provenance, completedAt }) {
  const sourceNames = Array.isArray(response?.sourceNames) ? response.sourceNames : [];
  const grounding = response?.deterministic === true || response?.intelligenceLevel === "deterministic"
    ? "deterministic"
    : sourceNames.length ? "sourced" : "interpretation";
  const previousEvidence = [...(Array.isArray(state?.thread) ? state.thread : [])]
    .reverse()
    .find((item) => item?.role === "raziel" && item?.evidenceSummary)?.evidenceSummary || null;
  const repeatsEvidence = state?.currentTurn?.again === true
    && previousEvidence != null
    && response?.evidenceSummary != null
    && JSON.stringify(previousEvidence) === JSON.stringify(response.evidenceSummary);
  const evidenceText = repeatsEvidence ? formatRazielEvidenceSummary(response.evidenceSummary) : "";
  const repeatedSuffix = evidenceText && response.answer.endsWith(`\n\n${evidenceText}`)
    ? response.answer.slice(0, -(evidenceText.length + 2)).trim()
    : response.answer;
  const presentedAnswer = repeatsEvidence
    ? `${repeatedSuffix}\n\n🔎 מה שרזיאל מצא זהה לתשובה הקודמת; התמונה המלאה עדיין זמינה לפתיחה.`
    : response.answer;
  const presentedResponse = repeatsEvidence ? { ...response, answer: presentedAnswer } : response;
  const message = {
    role: "raziel",
    text: presentedAnswer,
    level: response.intelligenceLevel,
    question: state?.currentTurn?.question || null,
    turnId: state?.currentTurn?.id || null,
    continuation: state?.currentTurn?.continuation || null,
    ...(state?.currentTurn?.elsReturnSnapshot ? { elsReturnSnapshot: state.currentTurn.elsReturnSnapshot } : {}),
    sourceNames,
    grounding,
    ...(response.evidenceSummary ? { evidenceSummary: response.evidenceSummary } : {}),
    ...(response.suggestedActions?.length ? { suggestedActions: response.suggestedActions } : {}),
    ...(response.viewMode ? { viewMode: response.viewMode.requested, viewModeApplied: response.viewMode.applied } : {}),
    ...(response.elsSearchPlan ? { elsSearchPlan: response.elsSearchPlan } : {}),
    ...(response.elsMatrixReading ? { elsMatrixReading: response.elsMatrixReading } : {}),
  };
  return {
    type: "turn_succeeded",
    patch: {
      thread: [...(Array.isArray(state?.thread) ? state.thread : []), message].slice(-LIMITS.threadMessages),
      busy: false,
      currentTurn: { ...state?.currentTurn, status: "complete", completedAt },
      response: presentedResponse,
      provenance,
      status: "ready",
      announcement: "התשובה של רזיאל מוכנה.",
    },
  };
}
