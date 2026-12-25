import ResearchActions2029 from "../components/experience2029/ResearchActions2029.jsx";
import { OWNER_HALL } from "../lib/publicLaunch2029.js";
import { ROYAL_SHELL_PREVIEW } from "../components/experience2029/royalShellPreview2029.js";
import { WorldExactReturn2029 } from "../components/research/WorldExactReturn2029.jsx";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { recordSiteActivity } from "../lib/siteActivity2029.js";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import ContextReturnAction2029 from "../components/experience2029/ContextReturnAction2029.jsx";
import { traceNumber, isVerifiedMethodTrace } from "../lib/research/gematriaTracePresentation.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
// Finding share (ZURIEL 18.11.2026): a small button inside this (already lazy) page; the share actions load when the sheet opens.
import FindingShare2029 from "../components/experience2029/FindingShare2029.jsx";
import SectionPulseSlot2029 from "../components/experience2029/SectionPulseSlot2029.jsx";
import RoyalGaugeSlot2029 from "../components/gauges2029/RoyalGaugeSlot2029.jsx";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { useFeatureState } from "../lib/featureState.js";
import { personalActionsLocked } from "../lib/publicLaunch2029.js";
import { entityIdentity } from "../lib/research/researchSyncState.js";
import PersonalSaveButton2029 from "../components/userCenter/PersonalSaveButton2029.jsx";
import { entityFromNumber, entityFromPhrase } from "../lib/research/entity.js";
import { fetchEntityHubProjection, fetchTopicSourceContext } from "../lib/research/entityHubProjection.js";
import { fetchWorldProminenceInputs } from "../lib/research/worldProminenceInputs.js";
import { buildWorldContextualProminence } from "../lib/research/worldContextualProminence.js";
import { buildNumberDeepViewProjection } from "../lib/research/numberDeepViewProjection.js";
import { fetchGematriaMethodTrace } from "../lib/research/gematriaTrace.js";
import { runNumberMathProfile } from "../lib/research/numberMathProfileFinding.js";
import { fetchNumberSystemMethods } from "../lib/research/numberSystemMethods.js";
import {
  buildNumberCoreProjection,
  documentedNumberAnchorExpression,
  fetchNumberMethodProfile,
  fetchNumberHiddenCrossings,
  methodProfileEntry,
  phraseOf,
} from "../lib/research/numberCoreProjection.js";
import NumberCore2029 from "../components/number2029/NumberCore2029.jsx";
import { revealNumberSection } from "../components/number2029/numberSections2029.js";
import NumberPathContinuation2029 from "../components/number2029/NumberPathContinuation2029.jsx";
import { selectedTopicSourceReturn, resolveJourneySourceReturn } from "../lib/research/journeySourceReturn.js";
import { applySeo } from "../lib/seo.js";
import { getValuePhrasesPage, langLinksList, supabase } from "../lib/supabaseApi2029.js";
import { canonicalMethodPublicLabel, canonicalResearchPublicLabel } from "../lib/presentation/canonicalPresentation.js";
import { isCalculatorReturnTarget, numberExpressionFocusHref, numberReadingReturnHref, parseNumberExpressionFocus, resolveExpressionFocus } from "../lib/research/numberExpressionFocus.js";
import { createNumberMethodProfileReuse } from "../lib/research/numberMethodProfileReuse.js";
import { defaultNumberReadingExpression } from "../lib/research/numberReadingOrder.js";
import { buildNumberCuration2029, fetchCurationCatalog2029 } from "../lib/research/curationProjection2029.js";
import { DEFAULT_VERSE_GEMATRIA_LIMIT, fetchVersesByGematria } from "../lib/research/verseGematriaSources.js";
import { GOLDEN_WORLD_JOURNEY_878 } from "../lib/research/worldJourneyProjection.js";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";
import { readNumberCut, withNumberCut } from "../lib/research/numberCutAddress2029.js";
import { cipherAnchorNumber } from "../lib/elsSavedMatrix.js";
import "./number2029.css";
import { publicLabelText } from "../lib/publicIdentity.js";
// Number page modes מלכות · מצפה · מסע (ZURIEL 24.12.2026). The journey view and the community room load on demand.
import NumberModeBar2029 from "../components/number2029/modes/NumberModeBar2029.jsx";
import KingdomSwitch2029, { useKingdomPreview } from "../components/number2029/kingdom/KingdomSwitch2029.jsx";
import { useExperienceMode } from "../lib/experiencePreset2029.js";
import { openRazielWithAnalysis } from "../components/number2029/modes/numberAnalysisBridge2029.js";
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
const logSearch = (...args) => void import("../lib/searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});
const NumberDeepView2029 = React.lazy(() => import("../components/number2029/NumberDeepView2029.jsx"));
const NumberLivingWorld2029 = React.lazy(() => import("../components/number2029/NumberLivingWorld2029.jsx"));
const NumberJourneyView2029 = React.lazy(() => import("../components/number2029/modes/NumberJourneyView2029.jsx"));
const NumberCommunityRoom2029 = React.lazy(() => import("../components/number2029/modes/NumberCommunityRoom2029.jsx"));
// View entries that were showing the journey, so an exact return comes back to the same view.
const JOURNEY_VIEW_ENTRIES = new Set();

const GOLDEN_878_JOURNEY_ID = GOLDEN_WORLD_JOURNEY_878.id;
const GOLDEN_878_JOURNEY_OPEN = GOLDEN_WORLD_JOURNEY_878.locked !== true;
const CONVERGENCE_LABEL = canonicalResearchPublicLabel("convergence");
const CONVERGENCES_LABEL = canonicalResearchPublicLabel("convergence", { plural: true });
const NUMBER_METHOD_RESULT_CACHE = new Map();
// Only canonical method rows are reused; no personal data or pending promise.
const NUMBER_METHOD_PROFILE_REUSE = createNumberMethodProfileReuse();
const NUMBER_PAGE_PROJECTION_CACHE = new Map();
const NUMBER_REGULAR_PHRASE_CACHE = new Map();
const NUMBER_HIDDEN_CROSS_CACHE = new Map();
const NUMBER_SYSTEM_METHODS_CACHE = new Map();
const EMPTY_METHOD_PROFILE_ROWS = Object.freeze([]);
const PENDING_REGULAR_PHRASES = Object.freeze({ loading: true, rows: EMPTY_METHOD_PROFILE_ROWS, count: 0, error: null });
const clean = (value) => value == null ? "" : String(value).trim();

function rememberBounded(cache, key, value, max = 36) {
  cache.delete(key);
  cache.set(key, value);
  while (cache.size > max) cache.delete(cache.keys().next().value);
  return value;
}

function deferClientWork(callback, { delay = 120, timeout = 700 } = {}) {
  if (typeof window === "undefined") {
    callback();
    return () => {};
  }
  let cancelled = false;
  let timer = null;
  let idle = null;
  const run = () => {
    if (cancelled) return;
    if (typeof window.requestIdleCallback === "function") {
      idle = window.requestIdleCallback(() => { if (!cancelled) callback(); }, { timeout });
    } else {
      callback();
    }
  };
  timer = window.setTimeout(run, delay);
  return () => {
    cancelled = true;
    if (timer != null) window.clearTimeout(timer);
    if (idle != null && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
  };
}

function worldSnapshotKindLabel(item) {
  const kind = clean(item?.kind);
  const type = clean(item?.type);
  if (kind === "graph-relation") return type === "number" ? "מספר מחובר" : "קשר";
  if (kind === "research") return "מחקר";
  if (kind === "topic") return CONVERGENCE_LABEL;
  if (kind === "source") return "מקור";
  if (kind === "temporal-control") return "זמן";
  return type || "חיבור";
}

function methodKey(group) {
  return clean(group?.registry?.method_key || group?.method_key || group?.method);
}

function methodLabel(group) {
  return canonicalMethodPublicLabel({
    method_key: group?.registry?.method_key || group?.method_key || group?.method,
    display_label: group?.registry?.display_label || group?.display_label,
  });
}

function methodProfileLabel(profile) {
  return canonicalMethodPublicLabel({
    method_key: profile?.methodKey,
    display_label: profile?.displayLabel,
  });
}

function normalizedMethodName(value) {
  return clean(value).replace(/[\s"'״׳’‘\-_/]/g, "");
}

function isRegularMethodIdentity(value) {
  return normalizedMethodName(value) === "רגיל";
}

function technicalSourceText(value) {
  const text = clean(value);
  return /^(chat:|channel_updates:|wa_bot_log:|work_log:|gallery_images:|research-cue:|book:|https?:\/\/)/i.test(text);
}

function sourceLabel(row) {
  const label = clean(publicLabelText(row?.label || row?.display_name || row?.title || row?.name || row?.source_label));
  if (label && !technicalSourceText(label)) return label;
  const type = clean(row?.type || row?.kind);
  if (type === "verse") return "מקור מקראי";
  if (type.includes("book")) return "ספר / מקור";
  return "מקור מחקר";
}

function sourceDetail(row) {
  const detail = clean(row?.locator || row?.citation || row?.reference || row?.subtitle);
  return detail && !technicalSourceText(detail) ? detail : "";
}



function expressionItems(families) {
  const seen = new Set();
  const rows = [];
  for (const group of families || []) {
    const method = methodLabel(group);
    const key = methodKey(group);
    for (const raw of Array.isArray(group?.phrases) ? group.phrases : []) {
      const phrase = phraseOf(raw);
      if (!phrase || seen.has(phrase)) continue;
      seen.add(phrase);
      rows.push({ phrase, method, methodKey: key });
    }
  }
  return rows;
}

function firstPathTarget(topics, root, zeroScale) {
  for (const topic of topics || []) {
    const values = [
      ...(Array.isArray(topic?.highlight_numbers) ? topic.highlight_numbers : []),
      ...(Array.isArray(topic?.numbers) ? topic.numbers : []),
    ].map(Number).filter(Number.isSafeInteger);
    const target = values.find((value) => value !== root);
    if (target != null) return { target, topic };
  }
  const scaleTarget = (zeroScale || []).map(Number).find((value) => Number.isSafeInteger(value) && value !== root);
  return scaleTarget != null ? { target: scaleTarget, topic: null } : null;
}

const MATH_FAMILY_HE = {
  prime: "מספר ראשוני",
  triangular: "מספר משולשי",
  square: "מספר ריבועי",
  pentagonal: "מספר מחומש",
  hexagonal: "מספר משושה",
  heptagonal: "מספר משובע",
  octagonal: "מספר מתומן",
  cube: "מספר מעוקב",
  power_of_two: "חזקה של 2",
  perfect: "מספר מושלם",
  abundant: "מספר שופע",
  deficient: "מספר חסר",
  semiprime: "חצי־ראשוני",
  palindrome_base10: "פלינדרום עשרוני",
  repdigit_base10_multi_digit: "ספרות חוזרות",
  harshad_base10: "Harshad / Niven",
  happy_base10: "מספר שמח",
  narcissistic_base10: "Armstrong",
  palindromic_prime_base10: "ראשוני פלינדרומי",
  twin_prime: "ראשוני תאום (הפרש 2)",
  cousin_prime: "ראשוני בהפרש 4",
  sexy_prime: "ראשוני בהפרש 6",
  safe_prime: "ראשוני בטוח",
  sophie_germain_prime: "ראשוני סופי ג׳רמן",
  emirp: "ראשוני הפוך",
  circular_prime: "ראשוני מעגלי",
  left_truncatable_prime: "ראשוני קטום משמאל",
  right_truncatable_prime: "ראשוני קטום מימין",
  superprime: "ראשוני־על (אינדקס ראשוני)",
};

function factorizationText(profile) {
  const factors = profile?.arithmetic?.factorization?.factors || [];
  if (!profile?.arithmetic?.factorization?.complete) return "פירוק מוגבל — לא הושלם";
  if (!factors.length) return profile?.input?.value < 2 ? "ללא פירוק ראשוני" : "—";
  return factors.map((item) => item.exponent > 1 ? `${item.prime}^${item.exponent}` : String(item.prime)).join(" × ");
}

function NumberPageBody({ resolvedAddress = null }) {
  const { value } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const shell = use2029Shell();
  const research = useResearch();
  const auth = useAuth();
  const { user, isAdmin, loading: authLoading } = auth;
  const heichal = useFeatureState("lock_heichal", { requireFlag: true, readPublic: ROYAL_SHELL_PREVIEW, active: PUBLIC_READING_RELEASE && (ROYAL_SHELL_PREVIEW || isAdmin === true) });
  const openHeichal = !PUBLIC_READING_RELEASE || (ROYAL_SHELL_PREVIEW && !heichal.loading && heichal.publicState==="open") || (isAdmin === true && !authLoading && !heichal.loading && heichal.allowed)
    ? () => shell.go("/heichal") : undefined;
  const readerIdentity = user?.id || "guest";
  const root = resolvedAddress?.root ?? Number(value);
  const cipherAnchor = cipherAnchorNumber(root);
  const urlFocus = useMemo(() => resolvedAddress?.focus || parseNumberExpressionFocus(location.search), [location.search, resolvedAddress]);

  // Ephemeral continuation on browser Back, scoped to the current reader and history entry.
  const viewEntry = location.state?.sodEntryArrival === "exact_return" && location.state.sodViewEntry || location.key;
  const entry = ROYAL_SHELL_PREVIEW && research.viewReturn?.read("number",viewEntry);
  const restoreView = entry?.root === root ? entry : null;
  // A's research facets are temporary choices, not subscriptions or notifications.
  const [tracked, setTracked] = useState({ readerIdentity, numbers: {} });
  const toggleNumberFacet = (facet) => setTracked(previous => {
    const numbers = previous.readerIdentity === readerIdentity ? previous.numbers : {};
    const selected = numbers[root] || [];
    const next = selected.includes(facet) ? selected.filter(id => id !== facet) : [...selected, facet];
    return { readerIdentity, numbers: { ...numbers, [root]: next } };
  });
  useEffect(() => {
    setTracked(current => current.readerIdentity === readerIdentity ? current : { readerIdentity, numbers: {} });
  }, [readerIdentity]);
  const returnKey = readerIdentity + ":" + location.key + ":" + root;
  // מלכות · מצפה · מסע: presentation only. The page, its selection and its analysis stay mounted while the view changes.
  const [view, setView] = useState(() => JOURNEY_VIEW_ENTRIES.has(viewEntry) ? "journey" : "number");
  const [aiRequest, setAiRequest] = useState(0);
  const experienceMode = useExperienceMode();
  const [kingdomChoice, chooseKingdom] = useKingdomPreview();
  const kingdom = experienceMode === "royal" ? kingdomChoice : "";
  const chooseView = (next) => {
    if (next === "journey") JOURNEY_VIEW_ENTRIES.add(viewEntry); else JOURNEY_VIEW_ENTRIES.delete(viewEntry);
    setView(next);
  };
  const openNumberSection = (id) => {
    chooseView("number");
    if (id === "rf-ai") { setAiRequest((n) => n + 1); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      revealNumberSection(id);
      const node = id ? document.getElementById(id) : null;
      if (node) node.scrollIntoView({ block: "start" }); else window.scrollTo({ top: 0 });
    }));
  };
  const focusScope = `${readerIdentity}:${root}:${urlFocus.expression}:${urlFocus.method}:${urlFocus.crossingPartner}:${urlFocus.explicit}`;
  const [appliedFocusScope, setAppliedFocusScope] = useState(null);
  const [projectionAttempt, setProjectionAttempt] = useState(0);
  const [state, setState] = useState({ root, readerIdentity, loading: true, data: null, error: null });
  const [selectedMethodKey, setSelectedMethodKey] = useState("");
  const [activeExpression, setActiveExpression] = useState("");
  const [localSelection, setLocalSelection] = useState(null);
  const [traceState, setTraceState] = useState({ loading: false, finding: null, error: null });
  const [storedMethodProfileState, setMethodProfileState] = useState({ readerIdentity, loading: false, rows: [], error: null });
  const [methodReadAttempt, setMethodReadAttempt] = useState(0);
  const methodProfileState = storedMethodProfileState.readerIdentity === readerIdentity
    ? storedMethodProfileState : { loading: true, rows: EMPTY_METHOD_PROFILE_ROWS, error: null };
  const [methodResultState, setMethodResultState] = useState({ loading: false, data: null, error: null, key: null });
  const [languageBridgeState, setLanguageBridgeState] = useState({ loading: false, rows: [] });
  const [storedRegularPhraseState, setRegularPhraseState] = useState({ root, readerIdentity, ...PENDING_REGULAR_PHRASES });
  const [regularReadAttempt, setRegularReadAttempt] = useState(0);
  const regularPhraseState = storedRegularPhraseState.root === root && storedRegularPhraseState.readerIdentity === readerIdentity
    ? storedRegularPhraseState : PENDING_REGULAR_PHRASES;
  const [deepViewInputState, setDeepViewInputState] = useState({ loading: false, data: null, error: null });
  const [hiddenCrossState, setHiddenCrossState] = useState({ loading: false, rows: [], error: null });
  const [systemMethodsState, setSystemMethodsState] = useState({ loading: false, cards: [], error: null, key: null });
  const [curationState, setCurationState] = useState({ loading: false, catalog: null, error: null });
  const [deepRequested, setDeepRequested] = useState(false);
  const [focusExplicit, setFocusExplicit] = useState(false);
  const [navigationError, setNavigationError] = useState(null);
  const [focusedCrossingPartner, setFocusedCrossingPartner] = useState("");
  const [expandedVerseState, setExpandedVerseState] = useState({
    loading: false,
    rows: null,
    count: null,
    limit: DEFAULT_VERSE_GEMATRIA_LIMIT,
    error: null,
  });
  const deepSentinelRef = useRef(null);
  const navigationRequest = useRef(0);
  useEffect(() => () => { navigationRequest.current += 1; }, [location.key, readerIdentity]);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!Number.isInteger(root) || root < 0) {
      setState({ root, readerIdentity, loading: false, data: null, error: new Error("invalid-number") });
      return undefined;
    }
    let alive = true;
    const sameContextRoot = research.context?.subject?.type === "number" && String(research.context.subject.id) === String(root);
    // Public addresses are replayable: Back to a plain numeric URL must not
    // inherit the phrase from a later visit to the same number. Old internal
    // teaching routes keep their established context-only continuation.
    const contextExplicit = !resolvedAddress?.publicAddress && sameContextRoot
      && research.context?.dimensions?.expressionFocusExplicit === true;
    const contextExpression = contextExplicit ? clean(research.context?.selection?.expression) : "";
    const contextMethod = contextExplicit ? clean(research.context?.selection?.method) : "";
    const contextCrossing = contextExplicit ? clean(research.context?.selection?.crossingPartner) : "";
    const explicit = restoreView?.explicit ?? Boolean(restoreView?.text || urlFocus.explicit || contextExplicit);
    setAppliedFocusScope(focusScope);
    setFocusExplicit(explicit);
    setSelectedMethodKey(restoreView?.key || clean(urlFocus.method) || contextMethod);
    setActiveExpression(restoreView?.text || clean(urlFocus.expression) || contextExpression);
    setFocusedCrossingPartner(restoreView?.partner || clean(urlFocus.crossingPartner) || contextCrossing);
    setDeepRequested(false);
    setExpandedVerseState({
      loading: false,
      rows: null,
      count: null,
      limit: DEFAULT_VERSE_GEMATRIA_LIMIT,
      error: null,
    });

    const cacheKey = `${readerIdentity}:${root}`;
    const cached = NUMBER_PAGE_PROJECTION_CACHE.get(cacheKey);
    if (cached?.data) {
      setState({ root, readerIdentity, loading: false, data: cached.data, error: null });
      return () => { alive = false; };
    }
    setState({ root, readerIdentity, loading: true, data: null, error: null });

    const pending = cached?.promise || fetchEntityHubProjection({
      type: "number",
      key: String(root),
      relationLimit: 140,
      researchLimit: 80,
      topicLimit: 24,
      allowUnstoredNumber: true,
      parallelNumberReads: true,
    });
    if (!cached?.promise) rememberBounded(NUMBER_PAGE_PROJECTION_CACHE, cacheKey, { promise: pending }, 20);

    pending
      .then((data) => {
        if (data) rememberBounded(NUMBER_PAGE_PROJECTION_CACHE, cacheKey, { data }, 20);
        else NUMBER_PAGE_PROJECTION_CACHE.delete(cacheKey);
        if (alive) setState({ root, readerIdentity, loading: false, data, error: null });
      })
      .catch((error) => {
        NUMBER_PAGE_PROJECTION_CACHE.delete(cacheKey);
        if (alive) setState({ root, readerIdentity, loading: false, data: null, error });
      });
    return () => { alive = false; };
  }, [root, urlFocus.expression, urlFocus.method, urlFocus.crossingPartner, urlFocus.explicit, resolvedAddress?.publicAddress, readerIdentity, authLoading, projectionAttempt]);

  const data = state.root === root && state.readerIdentity === readerIdentity ? state.data : null;
  // An explicit in-page selection supersedes the incoming link only inside this history entry.
  const localFocusMatches = ROYAL_SHELL_PREVIEW && appliedFocusScope === focusScope
    && localSelection?.entry === returnKey && localSelection.expression === clean(activeExpression);
  const currentMethodRows = methodProfileState.expression === clean(activeExpression)
    && (!urlFocus.expression || clean(urlFocus.expression) === clean(activeExpression) || localFocusMatches)
      ? methodProfileState.rows : EMPTY_METHOD_PROFILE_ROWS;
  const hiddenCrossSourceKey = `${readerIdentity}:${clean(activeExpression)}::${currentMethodRows.map(row=>`${row.methodKey}:${row.computedValue}:${row.dbColumn}:${row.dependencyVersion ?? ""}`).join("|")}`;

  useEffect(() => {
    if (!data || !Number.isSafeInteger(root)) return undefined;
    let alive = true;
    fetchVersesByGematria(root, { limit: DEFAULT_VERSE_GEMATRIA_LIMIT })
      .then((result) => {
        if (alive) setExpandedVerseState((current) => current.limit > DEFAULT_VERSE_GEMATRIA_LIMIT
          ? current : { loading: false, rows: result.verses, count: result.count, limit: DEFAULT_VERSE_GEMATRIA_LIMIT, error: null });
      })
      .catch((error) => {
        if (alive) setExpandedVerseState((current) => ({ ...current, error }));
      });
    return () => { alive = false; };
  }, [data, root]);

  useEffect(() => {
    let alive = true;
    setCurationState((current) => current.catalog ? current : { loading: true, catalog: null, error: null });
    fetchCurationCatalog2029()
      .then((catalog) => { if (alive) setCurationState({ loading: false, catalog, error: null }); })
      .catch((error) => { if (alive) setCurationState({ loading: false, catalog: null, error }); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const node = deepSentinelRef.current;
    if (!node || deepRequested) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setDeepRequested(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setDeepRequested(true);
        observer.disconnect();
      }
    }, { rootMargin: "900px 0px", threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [data, root, deepRequested]);

  useEffect(() => {
    if (!deepRequested || !data?.identity || data.identity.type !== "number") {
      if (!deepRequested) setDeepViewInputState({ loading: false, data: null, error: null });
      return undefined;
    }
    let alive = true;
    setDeepViewInputState({ loading: true, data: null, error: null });
    fetchWorldProminenceInputs(data)
      .then((next) => {
        if (alive) setDeepViewInputState({ loading: false, data: next || null, error: null });
      })
      .catch((error) => {
        if (alive) {
          setDeepViewInputState({
            loading: false,
            data: { crossMethodStrength: null, access: { crossMethodStrength: false } },
            error,
          });
        }
      });
    return () => { alive = false; };
  }, [deepRequested, data, root]);

  const families = Array.isArray(data?.gematria?.families) ? data.gematria.families : [];
  const topics = Array.isArray(data?.topics?.rows) ? data.topics.rows : [];
  const relations = Array.isArray(data?.graph?.relations) ? data.graph.relations : [];
  const numberCuration = useMemo(() => buildNumberCuration2029({
    root,
    relations,
    catalog: curationState.catalog,
  }), [root, relations, curationState.catalog]);
  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const worlds = Array.isArray(data?.numberWorlds) ? data.numberWorlds : [];
  const researchFindings = Array.isArray(data?.research?.findings) ? data.research.findings : [];
  const timeline = Array.isArray(data?.timeline) ? data.timeline : [];
  const zeroScaleData = data?.zeroScale || null;
  const zeroScale = Array.isArray(zeroScaleData?.scale_chain) ? zeroScaleData.scale_chain : [];
  const mediaItems = Array.isArray(data?.media?.items) ? data.media.items : [];
  const surface = data?.surface || {};
  const anchorRow = data?.anchorProfile?.row || null;
  const anchorPhrase = documentedNumberAnchorExpression(anchorRow?.fact, root, families);

  const initialVerseGematriaRows = Array.isArray(data?.journeys?.numberKnowledgeJourney?.sources)
    ? data.journeys.numberKnowledgeJourney.sources.filter((source) => source?.type === "verse")
    : [];
  const initialVerseGematriaCount = Number.isFinite(Number(data?.journeys?.numberKnowledgeJourney?.sourceSummary?.count))
    ? Number(data.journeys.numberKnowledgeJourney.sourceSummary.count)
    : initialVerseGematriaRows.length;
  const verseGematriaRows = Array.isArray(expandedVerseState.rows)
    ? expandedVerseState.rows
    : initialVerseGematriaRows;
  const verseGematriaCount = Number.isFinite(Number(expandedVerseState.count))
    ? Number(expandedVerseState.count)
    : initialVerseGematriaCount;

  const loadMoreVerseGematria = async () => {
    if (!Number.isSafeInteger(root) || root < 0 || expandedVerseState.loading) return;
    const request = navigationRequest.current;
    const loaded = verseGematriaRows.length;
    const total = Math.max(verseGematriaCount, loaded);
    const nextLimit = Math.min(total || loaded + 18, Math.max(expandedVerseState.limit + 18, loaded + 1));
    if (nextLimit <= loaded) return;
    setExpandedVerseState((current) => ({ ...current, loading: true, error: null }));
    try {
      const result = await fetchVersesByGematria(root, { limit: nextLimit });
      if (request !== navigationRequest.current) return;
      setExpandedVerseState({
        loading: false,
        rows: result.verses,
        count: result.count,
        limit: nextLimit,
        error: null,
      });
    } catch (error) {
      if (request !== navigationRequest.current) return;
      setExpandedVerseState((current) => ({ ...current, loading: false, error }));
    }
  };

  const math = useMemo(() => {
    if (!Number.isSafeInteger(root) || root < 0) return null;
    try {
      return runNumberMathProfile(root, {
        provenance: { requestSource: "number-2029-preview", inputRef: `number:${root}` },
      })?.profile || null;
    } catch {
      return null;
    }
  }, [root]);

  const expressions = useMemo(() => expressionItems(families), [families]);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!Number.isSafeInteger(root) || root < 1) {
      setRegularPhraseState({ root, readerIdentity, loading: false, rows: [], count: 0, error: null });
      return undefined;
    }
    let alive = true;
    const cacheKey = `${readerIdentity}:${root}`;
    const cached = NUMBER_REGULAR_PHRASE_CACHE.get(cacheKey);
    if (cached) {
      setRegularPhraseState({ root, readerIdentity, loading: false, ...cached, error: null });
      return () => { alive = false; };
    }
    setRegularPhraseState({ root, readerIdentity, loading: true, rows: [], count: 0, error: null });
    getValuePhrasesPage(root, { limit: 30 })
      .then((page) => {
        rememberBounded(NUMBER_REGULAR_PHRASE_CACHE, cacheKey, page, 40);
        if (alive) setRegularPhraseState({ root, readerIdentity, loading: false, ...page, error: null });
      })
      .catch((error) => { if (alive) setRegularPhraseState({ root, readerIdentity, loading: false, rows: [], count: 0, error }); });
    return () => { alive = false; };
  }, [root, readerIdentity, authLoading, regularReadAttempt]);

  const loadMoreRegularPhrases = async () => {
    if (regularPhraseState.loading || regularPhraseState.rows.length >= regularPhraseState.count) return;
    const request = navigationRequest.current;
    setRegularPhraseState((current) => ({ ...current, loading: true, error: null }));
    try {
      const page = await getValuePhrasesPage(root, { offset: regularPhraseState.rows.length, limit: 30 });
      if (request !== navigationRequest.current) return;
      setRegularPhraseState((current) => {
        const next = { root, readerIdentity, loading: false, rows: [...current.rows, ...page.rows], count: page.count, error: null };
        rememberBounded(NUMBER_REGULAR_PHRASE_CACHE, `${readerIdentity}:${root}`, next, 40);
        return next;
      });
    } catch (error) {
      if (request !== navigationRequest.current) return;
      setRegularPhraseState((current) => ({ ...current, loading: false, error }));
    }
  };

  useEffect(() => {
    if (authLoading || urlFocus.explicit || focusExplicit) return;
    if (activeExpression && (selectedMethodKey || focusExplicit)) return;

    const anchorFamily = anchorPhrase
      ? families.find((group) => (group?.phrases || []).some((item) => phraseOf(item) === anchorPhrase))
      : null;
    const first = anchorFamily || families[0];
    const ordered = regularPhraseState.rows.length ? regularPhraseState.rows : data?.surface?.phrases || [];
    const phrase = activeExpression || (ROYAL_SHELL_PREVIEW && ordered.find(row => phraseOf(row) === anchorPhrase) ? anchorPhrase : null) || defaultNumberReadingExpression({ rows: ordered,
      loading: regularPhraseState.loading, error: regularPhraseState.error,
      fallback: anchorPhrase || phraseOf(first?.phrases?.[0]),
    });
    if (!phrase) return;
    const regular = families.find(group => isRegularMethodIdentity(methodKey(group)) || isRegularMethodIdentity(methodLabel(group)));
    if (!selectedMethodKey) setSelectedMethodKey(ordered.length ? methodKey(regular) || "רגיל" : methodKey(first));
    if (!activeExpression) setActiveExpression(phrase);
  }, [families, root, selectedMethodKey, activeExpression, anchorPhrase, focusExplicit, urlFocus.explicit, authLoading, regularPhraseState, data?.surface?.phrases]);

  useEffect(() => {
    const profileReuse = NUMBER_METHOD_PROFILE_REUSE.forReader(authLoading ? null : readerIdentity);
    if (authLoading) return undefined;
    const expr = clean(activeExpression);
    if (!expr || /^\d+$/.test(expr)) {
      setMethodProfileState({ readerIdentity, loading: false, rows: [], error: null });
      return undefined;
    }
    let alive = true;
    const reusableProfile = profileReuse.get(expr);
    const admitted = resolvedAddress?.methodProfile;
    const profile = admitted?.readerIdentity === readerIdentity && admitted?.expression === expr && Array.isArray(admitted.rows)
      ? Promise.resolve(admitted.rows) : reusableProfile ? Promise.resolve(reusableProfile) : methodProfileState.expression === expr && methodProfileState.rows.length
        ? Promise.resolve(methodProfileState.rows) : fetchNumberMethodProfile(expr);
    if (methodProfileState.expression !== expr) setMethodProfileState({ readerIdentity, loading: true, rows: [], error: null });
    profile
      .then((rows) => {
        if (!alive) return;
        if (!reusableProfile) profileReuse.remember(expr, rows);
        setMethodProfileState({ readerIdentity, loading: false, rows, expression: expr, error: null });
        const selected = rows.find((row) => row.methodKey === selectedMethodKey)
          || (!focusExplicit ? rows.find((row) => isRegularMethodIdentity(row.methodKey)) || rows[0] : null);
        if (selected && selected.methodKey !== selectedMethodKey) setSelectedMethodKey(selected.methodKey);
      })
      .catch((error) => {
        if (alive) setMethodProfileState({ readerIdentity, loading: false, rows: [], error });
      });
    return () => { alive = false; };
  }, [activeExpression, readerIdentity, authLoading, methodReadAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedMethodProfile = useMemo(
    () => methodProfileEntry(currentMethodRows, selectedMethodKey),
    [currentMethodRows, selectedMethodKey],
  );


  useEffect(() => {
    const expr = clean(activeExpression);
    if (!data || !expr || /^\d+$/.test(expr) || !currentMethodRows.length) {
      setHiddenCrossState({ key:hiddenCrossSourceKey, loading: false, rows: [], error: null });
      return undefined;
    }

    const cacheKey = hiddenCrossSourceKey;
    const cached = NUMBER_HIDDEN_CROSS_CACHE.get(cacheKey);
    if (cached) {
      setHiddenCrossState({ key:cacheKey, loading: false, rows: cached, error: null });
      return undefined;
    }

    let alive = true;
    const abort = new AbortController();
    let cancelDeferred = null;
    setHiddenCrossState({ key:cacheKey, loading: true, rows: [], error: null });
    cancelDeferred = deferClientWork(() => {
      if (!alive) return;
      fetchNumberHiddenCrossings(expr, currentMethodRows, { limit: 13, signal:abort.signal })
        .then((rows) => {
          const next = Array.isArray(rows) ? rows : [];
          if (alive) { rememberBounded(NUMBER_HIDDEN_CROSS_CACHE, cacheKey, next, 48);setHiddenCrossState({ key:cacheKey, loading: false, rows: next, error: null }); }
        })
        .catch((error) => {
          if (alive) setHiddenCrossState({ key:cacheKey, loading: false, rows: [], error });
        });
    }, { delay: 220, timeout: 900 });
    return () => {
      alive = false;
      abort.abort();
      cancelDeferred?.();
    };
  }, [activeExpression, currentMethodRows, readerIdentity, data, hiddenCrossSourceKey]);


  const regularMethodProfile = useMemo(
    () => currentMethodRows.find((row) => (
      isRegularMethodIdentity(row?.methodKey) || isRegularMethodIdentity(row?.displayLabel)
    )) || null,
    [currentMethodRows],
  );
  const regularGroup = useMemo(
    () => families.find((group) => (
      isRegularMethodIdentity(methodKey(group)) || isRegularMethodIdentity(methodLabel(group))
    )) || null,
    [families],
  );
  const regularExpressions = useMemo(() => {
    const seen = new Set();
    const rows = [];
    const add = (phrase, source = "lead_rank", meta = {}) => {
      const text = clean(phrase);
      if (!text || seen.has(text)) return;
      seen.add(text);
      rows.push({ phrase: text, value: root, source, ...meta });
    };

    // Existing Human-Gate curation is the ordering authority for equal-Regular phrases.
    for (const row of regularPhraseState.rows) {
      add(row?.phrase, "lead_rank", {
        leadRank: row?.lead_rank ?? null,
        verified: row?.is_verified === true,
      });
    }

    // A searched expression may be valid by the canonical Regular engine before it is stored/published.
    // Preserve it without reordering an already-curated public row.
    if (
      activeExpression
      && regularMethodProfile
      && Number(regularMethodProfile.computedValue) === root
      && !seen.has(clean(activeExpression))
    ) rows.push({ phrase: clean(activeExpression), value: root, source: "active_unstored", leadRank: null, verified: null });

    return rows;
  }, [activeExpression, regularMethodProfile, regularGroup, regularPhraseState, root]);

  const selectedGroup = useMemo(
    () => families.find((group) => methodKey(group) === selectedMethodKey) || null,
    [families, selectedMethodKey],
  );
  useEffect(() => {
    const key = selectedMethodProfile?.methodKey || selectedMethodKey;
    if (!data || !currentMethodRows.length || !key || !activeExpression) {
      setTraceState({ loading: false, finding: null, error: null });
      return undefined;
    }
    let alive = true;
    setTraceState({ loading: true, finding: null, error: null });
    fetchGematriaMethodTrace(key, activeExpression)
      .then((finding) => {
        if (alive) setTraceState({ loading: false, finding: finding || null, error: null });
      })
      .catch((error) => {
        if (alive) setTraceState({ loading: false, finding: null, error });
      });
    return () => { alive = false; };
  }, [selectedMethodProfile?.methodKey, selectedMethodKey, activeExpression, currentMethodRows, data]);

  const rawTrace = traceState.finding?.projection?.dimensions?.trace || null;
  const trace = currentMethodRows.length && isVerifiedMethodTrace(rawTrace, { expression: activeExpression, methodKey: selectedMethodProfile?.methodKey || selectedMethodKey }) ? rawTrace : null;
  const activeResult = traceNumber(trace?.result ?? selectedMethodProfile?.computedValue);

  useEffect(() => {
    const next = traceNumber(activeResult);
    if (!data || !Number.isSafeInteger(next) || next < 0) {
      setSystemMethodsState({ loading: false, cards: [], error: null, key: null });
      return undefined;
    }

    const cacheKey = `${readerIdentity}:${next}`;
    const cached = NUMBER_SYSTEM_METHODS_CACHE.get(cacheKey);
    if (cached) {
      setSystemMethodsState({ loading: false, cards: cached, error: null, key: next });
      return undefined;
    }

    let alive = true;
    let cancelDeferred = null;
    setSystemMethodsState({ loading: false, cards: [], error: null, key: next });
    cancelDeferred = deferClientWork(() => {
      if (!alive) return;
      setSystemMethodsState({ loading: true, cards: [], error: null, key: next });
      fetchNumberSystemMethods(next)
        .then((result) => {
          if (!alive) return;
          const cards = Array.isArray(result?.cards) ? result.cards : [];
          rememberBounded(NUMBER_SYSTEM_METHODS_CACHE, cacheKey, cards, 48);
          setSystemMethodsState({ loading: false, cards, error: null, key: next });
        })
        .catch((error) => {
          if (alive) setSystemMethodsState({ loading: false, cards: [], error, key: next });
        });
    }, { delay: 280, timeout: 950 });
    return () => {
      alive = false;
      cancelDeferred?.();
    };
  }, [activeResult, readerIdentity, data]);

  useEffect(() => {
    const next = traceNumber(activeResult);
    if (!data || !Number.isSafeInteger(next) || next === root) {
      setMethodResultState({ loading: false, data: null, error: null, key: null });
      return undefined;
    }

    const cacheKey = `${readerIdentity}:${next}`;
    const cached = NUMBER_METHOD_RESULT_CACHE.get(cacheKey);
    if (cached?.data) {
      setMethodResultState({ loading: false, data: cached.data, error: null, cached: true, key: next, readerIdentity });
      return undefined;
    }

    let alive = true;
    setMethodResultState({ loading: true, data: null, error: null, cached: false, key: next });
    const pending = cached?.promise || fetchEntityHubProjection({
      type: "number",
      key: String(next),
      relationLimit: 36,
      researchLimit: 16,
      topicLimit: 8,
      numberResearchLenses: ["number_lookup", "neighbors"],
      numberLookupLimit: 80,
      includeMedia: false,
    });
    if (!cached?.promise) rememberBounded(NUMBER_METHOD_RESULT_CACHE, cacheKey, { promise: pending }, 20);

    pending.then((nextData) => {
      const dataValue = nextData || null;
      if (dataValue) rememberBounded(NUMBER_METHOD_RESULT_CACHE, cacheKey, { data: dataValue }, 20);
      else NUMBER_METHOD_RESULT_CACHE.delete(cacheKey);
      if (alive) setMethodResultState({ loading: false, data: dataValue, error: null, cached: false, key: next, readerIdentity });
    }).catch((error) => {
      NUMBER_METHOD_RESULT_CACHE.delete(cacheKey);
      if (alive) setMethodResultState({ loading: false, data: null, error, cached: false, key: next });
    });
    return () => { alive = false; };
  }, [activeResult, root, readerIdentity, data]);

  useEffect(() => {
    const expr = clean(activeExpression);
    if (!expr || /^\d+$/.test(expr)) {
      setLanguageBridgeState({ loading: false, rows: [] });
      return undefined;
    }
    let alive = true;
    setLanguageBridgeState({ loading: true, rows: [] });
    langLinksList()
      .then((rows) => {
        if (!alive) return;
        const approved = (Array.isArray(rows) ? rows : []).filter((row) => (
          clean(row?.hebrew) === expr
          && ["approved", "verified"].includes(clean(row?.status).toLowerCase())
          && row?.human_verified === true
        ));
        setLanguageBridgeState({ loading: false, rows: approved.slice(0, 6) });
      })
      .catch(() => { if (alive) setLanguageBridgeState({ loading: false, rows: [] }); });
    return () => { alive = false; };
  }, [activeExpression, readerIdentity]);

  const leadMeeting = topics[0] || null;
  const leadExpression = expressions.find((item) => item.phrase !== activeExpression) || expressions[0] || null;
  const leadSource = sources[0] || null;
  const leadPath = firstPathTarget(topics, root, zeroScale);
  const leadMedia = mediaItems[0] || null;

  const activityCount = [
    Number(surface.postsCount ?? surface.posts?.length ?? 0),
    Number(surface.galleriesCount ?? surface.galleries?.length ?? 0),
    Number(surface.insightsCount ?? surface.insights?.length ?? 0),
    Number(surface.commentsCount ?? 0),
    Number(surface.eventsCount ?? 0),
  ].reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);

  const coreProjection = useMemo(() => buildNumberCoreProjection({
    root,
    expression: activeExpression,
    selectedMethodKey,
    methodProfile: currentMethodRows,
    families,
    topics,
    relations,
    sources,
    worlds,
    findings: researchFindings,
    timeline,
    media: mediaItems,
    surface,
    zeroScale: zeroScaleData,
    activityCount,
    journeyAvailable: true,
    heroMedia: leadMedia,
  }), [root, activeExpression, selectedMethodKey, currentMethodRows, families, topics, relations, sources, worlds, researchFindings, timeline, mediaItems, surface, zeroScaleData, activityCount, leadMedia]);

  const explicitStageResult = focusExplicit && (traceNumber(activeResult) != null)
    ? Number(activeResult)
    : root;
  const stageData = explicitStageResult !== root
    ? (methodResultState.key === explicitStageResult && methodResultState.readerIdentity === readerIdentity ? methodResultState.data : null)
    : data;
  const stageRoot = explicitStageResult;
  const stageFamilies = Array.isArray(stageData?.gematria?.families) ? stageData.gematria.families : [];
  const stageTopics = Array.isArray(stageData?.topics?.rows) ? stageData.topics.rows : [];
  const stageRelations = Array.isArray(stageData?.graph?.relations) ? stageData.graph.relations : [];
  const stageSources = Array.isArray(stageData?.sources) ? stageData.sources : [];
  const stageWorlds = Array.isArray(stageData?.numberWorlds) ? stageData.numberWorlds : [];
  const stageFindings = Array.isArray(stageData?.research?.findings) ? stageData.research.findings : [];
  const stageTimeline = Array.isArray(stageData?.timeline) ? stageData.timeline : [];
  const stageMedia = Array.isArray(stageData?.media?.items) ? stageData.media.items : [];
  const stageSurface = stageData?.surface || {};
  const stageZeroScale = stageData?.zeroScale || null;
  const stageActivityCount = [
    Number(stageSurface.postsCount ?? stageSurface.posts?.length ?? 0),
    Number(stageSurface.galleriesCount ?? stageSurface.galleries?.length ?? 0),
    Number(stageSurface.insightsCount ?? stageSurface.insights?.length ?? 0),
    Number(stageSurface.commentsCount ?? 0),
    Number(stageSurface.eventsCount ?? 0),
  ].reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);

  const stageProjection = useMemo(() => buildNumberCoreProjection({
    root: stageRoot,
    expression: activeExpression,
    selectedMethodKey,
    methodProfile: currentMethodRows,
    families: stageFamilies,
    topics: stageTopics,
    relations: stageRelations,
    sources: stageSources,
    worlds: stageWorlds,
    findings: stageFindings,
    timeline: stageTimeline,
    media: stageMedia,
    surface: stageSurface,
    zeroScale: stageZeroScale,
    activityCount: stageActivityCount,
    journeyAvailable: true,
    heroMedia: stageMedia[0] || null,
  }), [stageRoot, activeExpression, selectedMethodKey, currentMethodRows, stageFamilies, stageTopics, stageRelations, stageSources, stageWorlds, stageFindings, stageTimeline, stageMedia, stageSurface, stageZeroScale, stageActivityCount]);

  const deepViewModel = useMemo(() => buildNumberDeepViewProjection({
    root,
    researchRows: Array.isArray(data?.research?.rows) ? data.research.rows : [],
    crossMethodStrength: deepViewInputState.data?.crossMethodStrength || null,
    crossMethodStrengthAvailable: deepViewInputState.data?.access?.crossMethodStrength !== false,
  }), [root, data?.research?.rows, deepViewInputState.data]);


  const contextualWorld = useMemo(() => (
    data?.identity
      ? buildWorldContextualProminence(data, deepViewInputState.data || {}, { limit: 7, timeAware: true })
      : null
  ), [data, deepViewInputState.data]);

  const researchState = useMemo(() => {
    const items = Array.isArray(contextualWorld?.items) ? contextualWorld.items : [];
    const cross = contextualWorld?.contextSignals?.crossMethodStrength || null;
    const gold = items.filter((item) => item?.explainWhy?.humanCuration?.tier === "gold").length;
    const silver = items.filter((item) => item?.explainWhy?.humanCuration?.tier === "silver").length;
    const engineMatches = items.filter((item) => item?.explainWhy?.researchStrengthSignals?.includes("engine_match")).length;
    const withProvenance = items.filter((item) => item?.explainWhy?.researchStrengthSignals?.includes("provenance_present")).length;
    const uncertain = items.filter((item) => item?.explainWhy?.uncertainty).length;
    return {
      items,
      cross,
      gold,
      silver,
      engineMatches,
      withProvenance,
      uncertain,
      independent: Number.isFinite(Number(cross?.independentPhraseCount)) ? Number(cross.independentPhraseCount) : null,
      independentMethods: Number.isFinite(Number(cross?.independentP1MethodCount)) ? Number(cross.independentP1MethodCount) : null,
    };
  }, [contextualWorld]);

  const activeMethodLabel = selectedMethodProfile ? methodProfileLabel(selectedMethodProfile) : methodLabel(selectedGroup);
  const focusMethodKey = selectedMethodProfile?.methodKey || selectedMethodKey || null;
  const focusExpression = focusExplicit ? clean(activeExpression) : "";
  const focusTrace = trace?.input === focusExpression && trace?.method_key === focusMethodKey ? trace : null;
  const focusProfile = methodProfileState.expression === focusExpression ? selectedMethodProfile : null;
  const focusResult = focusTrace?.result ?? focusProfile?.computedValue ?? null;
  const originTopicSlug = clean(research.context?.dimensions?.topicSlug);
  const currentNumberHref = (ROYAL_SHELL_PREVIEW && focusExpression ? numberExpressionFocusHref(root, { expression: focusExpression, method: focusMethodKey, crossingPartner: focusedCrossingPartner }) : numberReadingReturnHref(location)) || numberExpressionFocusHref(root, {
    expression: focusExpression || null,
    method: focusExplicit ? focusMethodKey : null,
    crossingPartner: focusExplicit ? focusedCrossingPartner : null,
  }) || `${NUMBER_PAGE_BASE}/${root}`;
  // The chosen letters belong to the address too (12.3): a refresh, a saved item and a path step open the same cut.
  // The router keeps its own entry, so choosing letters reads nothing again; the in-page share links stay without the cut.
  const [stageCut, setStageCut] = useState(null);
  const entryHref = location.pathname + location.search;
  const pickedCut = stageCut?.code && stageCut.entry === returnKey ? stageCut : null;
  const entryIsPicked = pickedCut?.expression === clean(urlFocus.expression) && pickedCut?.method === clean(urlFocus.method)
    && focusedCrossingPartner === clean(urlFocus.crossingPartner);
  const cutHref = pickedCut ? withNumberCut(entryIsPicked ? entryHref
    : numberExpressionFocusHref(root, { ...pickedCut, crossingPartner: focusedCrossingPartner }), pickedCut.code) : null;
  const readingHref = cutHref || currentNumberHref;
  const writtenCut = useRef(null);
  useEffect(() => {
    if (!cutHref && writtenCut.current !== returnKey) return;
    writtenCut.current = cutHref ? returnKey : null;
    // Never touch another entry's address while a navigation is on its way.
    if ((window.history.state?.key || "default") !== location.key) return;
    const next = (cutHref || withNumberCut(entryHref, null)) + window.location.hash;
    if (next === window.location.pathname + window.location.search + window.location.hash) return;
    try { window.history.replaceState(window.history.state, "", next); } catch { /* The choice itself stays on the page. */ }
  }, [cutHref, entryHref, returnKey, location.key]);
  // Navigation provenance only. The number profile still owns the active result.
  const target = research.context?.returnTo;
  const labReturn = ROYAL_SHELL_PREVIEW && target?.lens === "heichal" && target?.selection?.sourceRef === "heichal-v14";
  const labPoint = labReturn && research.viewReturn?.read("heichal",target.dimensions?.viewEntry);
  const labSelection = labPoint?.selection;
  const labFocus = Boolean(labSelection && labSelection.locator === target.selection.locator
    && labSelection.resultValue === root && labSelection.expression === focusExpression
    && labSelection.method === focusMethodKey && !focusedCrossingPartner);
  const labDims = labFocus && labPoint.point?.context?.dimensions;
  const labOrigin = labPoint?.origin?.subject;
  const labWord = labDims && typeof labDims.word8 === "string" && labDims.word8;
  const labCut = labWord && Array.isArray(labDims.ids8) && labDims.ids8.length
    ? (typeof labDims.title8 === "string" && labDims.title8 || "בחירה ידנית") : null;
  const sourceLabel = labWord ? [
    labOrigin?.type === "number" ? "עוגן " + labOrigin.id : null, labWord,
    typeof labDims.entryMethod === "string" ? labDims.entryMethod : null,
    Number.isSafeInteger(labDims.entryValue) ? labDims.entryValue.toLocaleString("he-IL") : null,
  ].filter(Boolean).join(" · ") : null;
  const cutLabel = labCut ? "חתך " + labCut + " · " + labDims.ids8.length + " תאים" : null;
  const focusSource = [sourceLabel, cutLabel].filter(Boolean).join(" · ") || null;
  const focusSelection = (entityId = root) => ({
    ...(research.context?.selection?.entityId === String(entityId)
      && (research.context.selection.expression || "") === focusExpression
      && (research.context.selection.sourceRef !== "heichal-v14" || labFocus) ? {
        sourceRef: research.context.selection.sourceRef,
        locator: research.context.selection.locator,
        versionRef: research.context.selection.versionRef,
      } : {}),
    ...(labFocus && Number(entityId) === root ? {sourceRef:labSelection.sourceRef, locator:labSelection.locator} : {}),
    entityId: String(entityId),
    entityType: "number",
    expression: focusExpression || null,
    method: focusExplicit ? focusMethodKey : null,
    methodVersion: focusExplicit ? focusTrace?.method_version ?? focusProfile?.definitionVersion ?? null : null,
    findingId: focusTrace ? traceState.finding?.id || null : null,
    resultValue: focusExplicit && (traceNumber(activeResult) != null) ? Number(activeResult) : null,
    focusKind: focusExplicit ? (focusedCrossingPartner ? "crossing" : "expression") : null,
    crossingPartner: focusExplicit ? focusedCrossingPartner || null : null,
  });

  const clearExpressionFocus = () => {
    setFocusExplicit(false);
    setFocusedCrossingPartner("");
    setActiveExpression("");
    setSelectedMethodKey("");
    research.updateResearchContext?.({
      selection: { entityId: String(root), entityType: "number" },
      lens: "number",
      dimensions: { ...(research.context?.dimensions || {}), expressionFocusExplicit: false },
    });
    // Public addresses stay /number/<root>; the compatibility prefix is only used outside the public release.
    navigate(numberExpressionFocusHref(root) || `${NUMBER_PAGE_BASE}/${root}`, {
      replace: true, ...(ROYAL_SHELL_PREVIEW && target?.href ? {state:{sodEntryArrival:"internal"}} : {}),
    });
  };

  const returnToOriginTopic = () => {
    if (!originTopicSlug) return;
    const href = `/topic/${encodeURIComponent(originTopicSlug)}`;
    research.setResearchContext?.({
      subject: { id: originTopicSlug, type: "topic", label: originTopicSlug, href },
      selection: { entityId: originTopicSlug, entityType: "topic" },
      lens: "topic",
      locale: research.context?.locale || "he",
      dimensions: {},
      journey: research.context?.journey || null,
      returnTo: null,
    });
    navigate(href);
  };

  const navigateExpression = async (expression, preferredMethod = null, { returnLocator = null } = {}) => {
    const expr = clean(expression);
    if (!expr) return;
    const request = ++navigationRequest.current;
    setNavigationError(null);
    try {
      const focus = await resolveExpressionFocus(expr, {
        preferredMethod,
        profileReader: phrase => methodProfileState.expression === phrase && methodProfileState.rows.length
          ? Promise.resolve(methodProfileState.rows) : fetchNumberMethodProfile(phrase),
      });
      if (request !== navigationRequest.current) return;
      if (!focus?.href) { setNavigationError("לא התקבלה תוצאה בשיטה שנבחרה. הדף והבחירה הקודמים נשמרו."); return; }
      if (focus.href === currentNumberHref) return;
      const returnHref = /^#number-connection-[a-f0-9-]+$/.test(returnLocator || "")
        ? numberReadingReturnHref({ ...location, hash: returnLocator }) || currentNumberHref : currentNumberHref;
      if (returnHref !== currentNumberHref) {
        try { window.history.replaceState(window.history.state, "", returnHref); } catch { /* Typed return retains the locator. */ }
      }
      setMethodProfileState({ readerIdentity, loading: false, expression: focus.expression, rows: focus.rows, error: null });
      const current = research.context || {};
      research.setResearchContext?.({
        subject: { id: String(focus.root), type: "number", label: String(focus.root), href: focus.href },
        selection: { entityId: String(focus.root), entityType: "number", expression: focus.expression,
          method: focus.method, methodVersion: focus.rows.find(row => row.methodKey === focus.method)?.definitionVersion ?? null,
          resultValue: focus.resultValue, focusKind: "expression" },
        lens: "number", journey: current.journey || null, locale: current.locale || "he",
        dimensions: { ...(current.dimensions || {}), expressionFocusExplicit: true, focusOrigin: "number-page-selection" },
        returnTo: { href: returnHref, label: focusExpression ? `${focusExpression} · ${root}` : `דף ${root}`,
          subject: { id: String(root), type: "number", label: String(root), href: returnHref },
          selection: focusSelection(root), lens: "number", dimensions: current.dimensions || {}, journey: current.journey || null },
      });
      setNavigationError(null);
      // Push a real full-page destination. Opening a method never opens Search
      // or the Number drawer and never overwrites the previous reading address.
      navigate(focus.href, { state: { sodResearchIntent: "continue" } });
    } catch {
      if (request === navigationRequest.current) setNavigationError("לא הצלחנו לפתוח את הביטוי. הדף והבחירה הקודמים נשמרו; אפשר לנסות שוב.");
    }
  };

  const activateExpressionFocus = (expression, preferredMethod = null, options = {}) => {
    const row = regularPhraseState.rows.find(x => x.phrase === expression);
    recordSiteActivity('select', { wordId: row?.id });
    return navigateExpression(expression, preferredMethod, options);
  };

  const activateMethodFocus = (methodKey) => {
    const key = clean(methodKey);
    if (!key) return;
    if (!clean(activeExpression) || /^\d+$/.test(clean(activeExpression))) return;
    if (ROYAL_SHELL_PREVIEW) {
      if (!currentMethodRows.some(row => row.methodKey === key)) return;
      navigationRequest.current++;
      setSelectedMethodKey(key);
      setFocusExplicit(true);
      setFocusedCrossingPartner("");
      return;
    }
    return navigateExpression(activeExpression, key);
  };

  useEffect(() => {
    if (!Number.isInteger(root) || authLoading || state.root !== root || state.readerIdentity !== readerIdentity) return;
    const subject = {
      id: String(root),
      type: "number",
      label: String(root),
      href: readingHref,
    };
    const selection = focusSelection(root);
    // Merge against the provider's current snapshot: the route effect may have
    // captured the selected Topic source after this render was scheduled.
    research.updateResearchContext?.({ subject, selection, lens: "number",
      dimensions: { expressionFocusExplicit: Boolean(focusExplicit), ...(ROYAL_SHELL_PREVIEW ? {viewEntry, numberFocusSource:focusSource,
        surfaceContextHref:location.pathname + location.search,
        surfaceMapLabel:sourceLabel ? "מההיכל לדף המספר" : "בדף המספר",
        surfaceFocus:null, surfaceSections:[
        ...(sourceLabel ? [{id:"rf-arrival",label:sourceLabel + (cutLabel ? " · " + cutLabel : "")}] : []),
        {id:"rf-parts",label:"מבנים וחתכים"},{id:"rf-cross",label:"הצלבות נסתרות"},{id:"rf-thread",label:"החוט המחבר"}
      ]} : {}) } });
  }, [root, focusExplicit, activeExpression, focusMethodKey, activeResult, focusResult, focusTrace?.method_version, focusProfile?.definitionVersion, focusedCrossingPartner, readingHref, focusSource, viewEntry, authLoading, state.root, state.readerIdentity, readerIdentity]); // eslint-disable-line react-hooks/exhaustive-deps

  const [pathError, setPathError] = useState(null);
  const sourceReturnRequest = useRef(0);
  useEffect(() => () => { sourceReturnRequest.current += 1; }, [location.pathname, location.search, research.setResearchContext]);
  const sourceReturn = selectedTopicSourceReturn(research.context?.returnTo);
  // One calculator action only: "back" (exact state) when the reader came from the calculator, "open" when they arrived on their own.
  const arrivedFromCalculator = isCalculatorReturnTarget(research.context?.returnTo);
  const returnToSelectedSource = async () => {
    const request = ++sourceReturnRequest.current;
    const result = await resolveJourneySourceReturn(sourceReturn, fetchTopicSourceContext);
    if (request !== sourceReturnRequest.current) return;
    if (!result.ok) { setPathError("המקור אינו זמין כעת. הבחירה והמסע נשמרו; אפשר לנסות שוב."); return; }
    // Destination Topic re-reads the envelope; no saved content/access is rendered.
    const applied = research.setResearchContext?.({ ...result.source, journey: research.context?.journey,
      returnTo: { ...research.context, href: currentNumberHref, label: String(root) } });
    if (applied) navigate(result.href);
  };
  const continueJourney = () => {
    const current = research.context || {};
    const result = research.continueResearchPath?.({
      context: { ...current,
        subject: { id: String(root), type: "number", label: String(root), href: readingHref },
        selection: focusSelection(root), lens: "number" },
      href: readingHref, surface: "number", kind: "number_expression",
      reason: focusExplicit ? (focusedCrossingPartner ? "selected_crossing" : "selected_method") : "selected_number",
    });
    setPathError(result?.ok ? null : "הבחירה לא נוספה. אפשר לשמור את המסע ולנסות שוב.");
    if (!result?.ok) return;
    // Keep the existing 878 teaching route as a semantic preset of this Path.
    if (GOLDEN_878_JOURNEY_OPEN && root === GOLDEN_WORLD_JOURNEY_878.rootValue && !focusExplicit) {
      research.updateResearchContext?.({
        lens: "world",
        dimensions: { ...result.context.dimensions, journeySource: "number-2029-preview",
          journeySemanticId: GOLDEN_878_JOURNEY_ID, journeyRoot: 878,
          journeyVisitedValues: [878], journeyMeetingSlugs: [] },
        returnTo: { ...result.context, href: currentNumberHref, label: `דף ${root}` },
      });
      navigate("/world?focus=context");
    }
  };

  const openWorld = ({ meetingSlug = null } = {}) => {
    if (!Number.isInteger(root)) return;
    const current = research.context || {};
    const subject = {
      id: String(root),
      type: "number",
      label: String(root),
      href: currentNumberHref,
    };
    const selection = focusSelection(root);
    shell.rememberDeparture?.(currentNumberHref);
    const returnTo = {
      href: currentNumberHref,
      label: `דף ${root}`,
      subject,
      selection,
      lens: "number",
      dimensions: current.dimensions || {},
      journey: current.journey || null,
    };

      research.setResearchContext?.({
        subject,
        selection,
        lens: "world",
        journey: current.journey || null,
        dimensions: {
          ...(current.dimensions || {}),
          ...(ROYAL_SHELL_PREVIEW ? {expressionFocusExplicit:Boolean(focusExplicit),viewEntry} : {}),
          numberHome: currentNumberHref,
          ...(meetingSlug ? { meetingSlug } : {}),
        },
        returnTo,
      });
    navigate("/world?focus=context", ROYAL_SHELL_PREVIEW ? {state:{sodResearchIntent:"continue"}} : undefined);
  };

  const openMethodLesson = (method) => {
    const key = clean(method?.methodKey);
    if (!key) return;
    const href = `/beit-midrash/${encodeURIComponent(key)}`;
    const current = research.context || {};
    const subject = {
      id: String(root),
      type: "number",
      label: String(root),
      href: currentNumberHref,
    };
    const selection = {
      ...focusSelection(root),
      method: key,
      resultValue: method?.computedValue == null ? null : Number(method.computedValue),
    };
    research.setResearchContext?.({
      subject,
      selection,
      lens: "beit-midrash",
      locale: current.locale || "he",
      dimensions: current.dimensions || {},
      journey: current.journey || null,
      returnTo: {
        href: currentNumberHref,
        label: `דף המספר · ${root}`,
        subject,
        selection,
        lens: "number",
        dimensions: current.dimensions || {},
        journey: current.journey || null,
      },
    });
    shell.go(href, { preserve: false });
  };

  const focusSurfaceContext = (focus) => {
    if (!focus || !Number.isSafeInteger(root)) return;
    const current = research.context || {};
    const targetId = clean(focus.locator).replace(/^#/, "") || null;
    research.updateResearchContext?.({
      selection: {
        ...focusSelection(root),
        sourceRef: clean(focus.sourceRef) || null,
        locator: clean(focus.locator) || null,
      },
      lens: "number",
      dimensions: {
        ...(current.dimensions || {}),
        surfaceFocus: focus,
        bottomTrail: [
          { id: "number", label: String(root), number: root },
          { id: "focus", label: clean(focus.label || focus.primary) || "הקשר", ...(targetId ? { targetId } : {}), active: true },
        ],
      },
    });
    shell.openInspect(focus);
  };

  const askRaziel = (intent = "number_context", focus = {}) => {
    if (shell.razielLocked) {
      shell.openRaziel();
      return;
    }
    const focusPatch = focus && typeof focus === "object" ? focus : {};
    const forcedExpression = clean(focusPatch.expression) || (intent === "explain_crossing" ? clean(activeExpression) : focusExpression);
    const forcedCrossing = clean(focusPatch.partner || focusPatch.crossingPartner) || focusedCrossingPartner;
    const numberCoreFocus = {
      root,
      expression: forcedExpression || activeExpression || null,
      method: focusMethodKey,
      resultValue: (traceNumber(activeResult) != null) ? Number(activeResult) : null,
      crossingPartner: forcedCrossing || coreProjection?.crossing?.partner || null,
      zeroScaleNext: coreProjection?.zeroScale?.next ?? null,
      ...focusPatch,
    };
    const selection = {
      ...focusSelection(root),
      expression: forcedExpression || focusSelection(root).expression,
      method: forcedExpression ? focusMethodKey : focusSelection(root).method,
      focusKind: forcedCrossing ? "crossing" : forcedExpression ? "expression" : focusSelection(root).focusKind,
      crossingPartner: forcedCrossing || null,
    };
    research.updateResearchContext?.({
      selection,
      lens: "number",
      dimensions: {
        ...(research.context?.dimensions || {}),
        expressionFocusExplicit: Boolean(forcedExpression || forcedCrossing || focusExplicit),
        razielMicroIntent: intent,
        numberCoreFocus,
      },
    });
    shell.openRaziel({ razielMicroIntent: intent, numberCoreFocus });
  };

  // «המשך עם רזיאל»: with an analysis on screen it continues from that same answer (no new model request); without one it
  // opens Raziel on the current number focus.
  const continueWithRaziel = (answer) => {
    if (shell.razielLocked || !answer?.text) { askRaziel("number_context"); return; }
    openRazielWithAnalysis(shell, research, { root, expression: focusExpression || activeExpression, method: focusMethodKey,
      value: activeResult, partner: focusedCrossingPartner, cut: cutLabel, answer });
  };

  const resolveNumberQuery = async (rawValue) => {
    const raw = clean(rawValue);
    if (!raw) return;
    recordSiteActivity('search');
    logSearch(raw, /^\d+$/.test(raw) ? Number(raw) : null, "gematria");
    if (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) {
      openNumberRoot(Number(raw));
      return;
    }
    return navigateExpression(raw);
  };

  const openNumberRoot = (nextValue, { preserveFocus = false } = {}) => {
    const next = Number(nextValue);
    if (!Number.isSafeInteger(next) || next < 0) return;
    // Back can restore the operand before its matching canonical profile.
    // An unknown result must never silently turn this action into clear-focus.
    if (preserveFocus && next === root && focusExplicit && focusExpression && focusResult == null) {
      setNavigationError(methodProfileState.error
        ? "תוצאת השיטה אינה זמינה כרגע. הביטוי והכתובת נשמרו."
        : "תוצאת השיטה עדיין נטענת. הביטוי והכתובת נשמרו.");
      return;
    }
    navigationRequest.current += 1;
    setNavigationError(null);
    const keepFocus = Boolean(preserveFocus && focusExplicit && focusExpression && focusResult != null && Number(focusResult) === next);
    const selection = focusSelection(root);
    const nextHref = keepFocus
      ? numberExpressionFocusHref(next, { expression: focusExpression, method: focusMethodKey })
      : numberExpressionFocusHref(next);
    const nextSelection = keepFocus
      ? { ...focusSelection(next), resultValue: next }
      : { entityId: String(next), entityType: "number" };
    if (nextHref === currentNumberHref) return;
    research.setResearchContext?.({
      subject: { id: String(next), type: "number", label: String(next), href: nextHref },
      selection: nextSelection,
      lens: "number",
      journey: research.context?.journey || null,
      locale: research.context?.locale || "he",
      dimensions: {
        ...(research.context?.dimensions || {}),
        expressionFocusExplicit: keepFocus,
      },
      returnTo: {
        href: currentNumberHref,
        label: focusExpression ? `${focusExpression} · ${root}` : `דף ${root}`,
        subject: { id: String(root), type: "number", label: String(root), href: currentNumberHref },
        selection,
        lens: "number",
        dimensions: research.context?.dimensions || {},
        journey: research.context?.journey || null,
      },
    });
    navigate(nextHref);
  };

  useEffect(() => {
    if (!data || location.hash !== "#number-deep-view") return;
    document.getElementById("number-deep-view")?.scrollIntoView({ block: "start" });
    setDeepRequested(true);
  }, [data, location.hash]);

  if (!Number.isInteger(root) || root < 0) {
    return <FrameState kind="error" title="המספר לא תקין">הדוגמה הזאת מקבלת כרגע מספר שלם בלבד.</FrameState>;
  }
  if (authLoading || appliedFocusScope !== focusScope) {
    return <FrameState kind="loading" title={`פותח את ${root}`}>טוען את דף המספר.</FrameState>;
  }
  const materialStatus = state.root !== root || state.readerIdentity !== readerIdentity || state.loading
    ? "loading" : state.error || !data ? "failed" : "ready";
  const numberStats = <SectionPulseSlot2029 inline section="number" value={root} />;
  const numberGauge = <RoyalGaugeSlot2029 inline screen="number" value={root} />;
  const focused = focusExplicit && focusExpression;
  const sourceOnly = ROYAL_SHELL_PREVIEW && !focused && target?.href && !arrivedFromCalculator
    && target.href !== location.pathname + location.search && location.state?.sodEntryArrival === "internal";
  const focusRibbon = focused || sourceOnly ? <section id={ROYAL_SHELL_PREVIEW ? "rf-arrival" : undefined} className="sod29-number-focus-ribbon" aria-label={focused ? "מיקוד ביטוי פעיל" : "מקור ההגעה"} data-expression-focus={Boolean(focused)}>
      {focused && <div>
        {(!ROYAL_SHELL_PREVIEW || sourceLabel) && <span>{sourceLabel || "מיקוד פעיל"}</span>}
        {(!ROYAL_SHELL_PREVIEW || focusedCrossingPartner) &&
          <strong>{focusedCrossingPartner ? `${focusExpression} ↔ ${focusedCrossingPartner}` : focusExpression}</strong>}
        <small>{cutLabel ? cutLabel + " · " : ""}{activeMethodLabel || focusMethodKey || "שיטה"}
          {activeResult != null && <> = <bdi>{activeResult}</bdi></>}
          {(!ROYAL_SHELL_PREVIEW || activeResult !== root) && <> · הבית המספרי {root}</>}
        </small>
      </div>}
      <div className="sod29-actions">
        {research.context?.returnTo?.href && !arrivedFromCalculator
          ? <button className="sod29-action" type="button" onClick={sourceReturn ? returnToSelectedSource : () => shell.returnExact()}>{ROYAL_SHELL_PREVIEW ? <NavigationIcon2029 name="back" size={16}/> : "↩ "}{labReturn ? "חזרה להיכל" : research.context.returnTo.label || "חזרה מדויקת"}</button>
          : originTopicSlug
            ? <button className="sod29-action" type="button" onClick={returnToOriginTopic}><NavigationIcon2029 name="back" size={16}/> חזרה להתכנסות</button>
            : null}
        {focused && <><button className="sod29-action" type="button" onClick={clearExpressionFocus}
          aria-label={`הצג את ${root} בלי מיקוד`}>{ROYAL_SHELL_PREVIEW ? "ללא מיקוד" : <>הצג את {root} בלי מיקוד</>}</button>
        {/* The focused finding as a link that opens THIS finding (expression, method, crossing) — not a second identity: the page stays /number/N. */}
        {!ROYAL_SHELL_PREVIEW && <FindingShare2029 kind="number" label="שתף את הממצא" number={root} expression={focusedCrossingPartner ? `${focusExpression} ↔ ${focusedCrossingPartner}` : focusExpression}
            value={traceNumber(activeResult)} method={activeMethodLabel || focusMethodKey || ""}
            url={`https://sod1820.co.il${numberExpressionFocusHref(root, { expression: focusExpression, method: focusMethodKey || null, crossingPartner: focusedCrossingPartner || null }) || `/number/${root}`}`}
            sourceSurface="number-finding-2029" />}</>}
      </div>
    </section> : null;
  // Save · research · pin · share · calculator: one element, shown in the hero or at the top of the journey view.
  return <div data-fusion-page={ROYAL_SHELL_PREVIEW || undefined} className="sod29-number-page" data-experience-surface="number" data-experience-question="מה זה?" data-number-root={root} data-material-state={materialStatus} data-number-view={view} data-truth-safe="true">
    {navigationError ? <p role="alert">{navigationError}</p> : null}
    {regularPhraseState.error ? <p role="alert">סדר הביטויים השמור לא נטען כרגע. <button type="button" className="sod29-action" onClick={() => regularPhraseState.rows.length ? loadMoreRegularPhrases() : setRegularReadAttempt(n => n + 1)}>נסה שוב את הסדר השמור</button></p> : null}
    {!ROYAL_SHELL_PREVIEW && focusRibbon}
    {ROYAL_SHELL_PREVIEW && <NumberModeBar2029 view={view} onView={chooseView}/>}
    {ROYAL_SHELL_PREVIEW && view === "number" && experienceMode === "royal" && <KingdomSwitch2029 choice={kingdomChoice} onChoose={chooseKingdom}/>}
    {ROYAL_SHELL_PREVIEW && view === "journey" ? <React.Suspense fallback={<p role="status">פותח את המסע…</p>}><NumberJourneyView2029
      key={root}
      root={root}
      expression={focusExpression || (clean(activeExpression) !== String(root) ? clean(activeExpression) : "")}
      methodKey={focusMethodKey} value={activeResult}
      methodRows={currentMethodRows}
      crossings={hiddenCrossState.key === hiddenCrossSourceKey ? hiddenCrossState.rows : EMPTY_METHOD_PROFILE_ROWS}
      crossingsLoading={hiddenCrossState.key !== hiddenCrossSourceKey || hiddenCrossState.loading}
      verses={verseGematriaRows} verseCount={verseGematriaCount} versesLoading={expandedVerseState.loading}
      topics={topics} findings={researchFindings} worlds={worlds}
      related={coreProjection?.relatedNumbers || []}
      loading={materialStatus === "loading"}
      journeyActive={research.context?.dimensions?.journey2029Active === true}
      onOpenSection={openNumberSection}
      onSelectMethod={(row) => activateMethodFocus(row.methodKey)}
      onOpenNumber={(next) => openNumberRoot(next, { preserveFocus: false })}
      onOpenWorld={() => openWorld()}
      onOpenCipher={() => shell.go(cipherAnchor == null ? "/codes" : `/codes?anchor=${cipherAnchor}`)}
      onContinue={continueJourney}
      shell={shell} research={research}
    /></React.Suspense> : null}
    <section className="sod29-number-hero" id="number-now">
      {/* ZURIEL 5.11.2026: the Legacy Number page always offered the way back to the gematria calculator; so does this one. */}
      {/* ZURIEL 5.11.2026 (mobile first screen): the way back and the save action share one row on a phone, so the number rises; on wider screens this wrapper is display:contents and nothing moves. */}
      <div className="sod29-number-hero-bar">
        <WorldExactReturn2029 href={location.state?.structuredFindingReturn} />
        {(!ROYAL_SHELL_PREVIEW || arrivedFromCalculator) && <nav className="sod29-action-row sod29-number-calculator-return" aria-label="חזרה למחשבון" data-legacy-calculator-method={urlFocus.legacyMethod || undefined}>
          <ContextReturnAction2029
            returnTo={research.context?.returnTo}
            matches={isCalculatorReturnTarget}
            onReturn={() => shell.returnExact()}
            returnLabel="חזרה למחשבון"
            to="/gematria"
            openLabel="למחשבון גימטריה"
            icon="calculator"
            returnProps={{ "data-number-action": "back-to-calculator", "aria-label":"חזרה למחשבון" }}
            openProps={{ "data-number-action": "open-calculator", "aria-label":"למחשבון גימטריה" }}
          />
        </nav>}
        {!ROYAL_SHELL_PREVIEW && <div className="sod29-actions"><FindingShare2029 kind="number" label="שתף את הדף" prominent number={root}
          url={Number.isSafeInteger(root) ? `https://sod1820.co.il/number/${root}` : null} sourceSurface="number-page-2029" /><PersonalSaveButton2029 entity={{...(activeExpression&&!/^\d+$/.test(activeExpression)?entityFromPhrase(activeExpression,traceNumber(selectedMethodProfile?.computedValue)??root):entityFromNumber(root)),link:location.pathname+location.search+location.hash,metadata:{method:selectedMethodKey||"רגיל",value:traceNumber(selectedMethodProfile?.computedValue)??root}}}/></div>}
        {!ROYAL_SHELL_PREVIEW && <>{numberGauge}{numberStats}</>}
      </div>
      {ROYAL_SHELL_PREVIEW && <ResearchActions2029
        key={currentNumberHref} root={root} expression={focusExpression}
        method={focused ? focusMethodKey : null} label={activeMethodLabel}
        result={focused ? focusResult : root} link={readingHref}
        partial={Boolean(labCut || (research.context?.dimensions?.cutCells?.length && !cutHref))} partner={focusedCrossingPartner}/>}
      <NumberCore2029 key={ROYAL_SHELL_PREVIEW ? returnKey : undefined}
        fusion={ROYAL_SHELL_PREVIEW ? {
          expression: activeExpression, timeline, stageFamilies, families, methodKeyOf: methodKey, phraseOf,
          kingdom, discovery: { value: stageRoot, ready: !!stageData && !methodResultState.loading, topics: stageTopics, worlds: stageWorlds,
            relations: stageRelations, findings: stageFindings, sources: stageSources, surface: stageSurface, askRaziel, onJourneyView: () => chooseView("journey") },
          statistics: numberStats, gauge: numberGauge,
          profile: {
            anchor: anchorRow, catalog: curationState.catalog,
            signatures: Array.isArray(data?.signatures) ? data.signatures : [],
            onWorld: openWorld, nodeId: data?.identity?.nodeId,
          },
          following: tracked.readerIdentity === readerIdentity ? tracked.numbers[root] || [] : [],
          toggleFollow: toggleNumberFacet,
          meetingProfile: currentMethodRows,
          onCutNumber: next => openNumberRoot(next, { preserveFocus: false }),
          entry: restoreView, startPartner: focusedCrossingPartner,
          syncPair: partner => {
            setFocusedCrossingPartner(partner);
            if (partner) setFocusExplicit(true);
          },
          remember: snapshot => research.viewReturn?.remember("number",viewEntry,snapshot),
          startCut: { code: readNumberCut(location.search), expression: clean(urlFocus.expression), method: clean(urlFocus.method) },
          onCutChange: (dimensions, picked) => {
            setStageCut(current => current?.code || picked.code ? { ...picked, entry: returnKey } : current);
            research.updateResearchContext?.({dimensions});
          },
          onLab: OWNER_HALL || openHeichal ? (point, dimensions) => {
            const href = location.pathname + location.search + location.hash;
            shell.rememberDeparture?.(href);
            research.viewReturn?.remember("number",viewEntry,point);
            const selection = {...focusSelection(root),expression:point.text,method:point.key,resultValue:dimensions.sourceResult};
            research.updateResearchContext?.(current => ({
              selection, lens:"heichal",
              dimensions: {...dimensions,viewEntry,labSourceRoot:root},
              returnTo:{href,label:point.text+" · "+root,subject:{type:"number",id:String(root),label:String(root),href},
                selection,lens:"number",dimensions:{...current?.dimensions,...dimensions,viewEntry},journey:current?.journey}
            }));
            // The hall owns its addresses and its room map; both load on this click and not with the page.
            const request = ++navigationRequest.current;
            import("../components/heichal/royal20/destinations.js").then(({labHref}) => {
              if (request === navigationRequest.current) shell.go(labHref("gematria"),{preserve:false,state:{sodResearchIntent:"continue",labFrom:viewEntry}});
            }, () => { if (request === navigationRequest.current) setNavigationError("המעבדה לא נפתחה. הבחירה נשמרה; אפשר לנסות שוב."); });
          } : undefined,
          loadMore: loadMoreRegularPhrases, total: regularPhraseState.count,
          anchorVerses: verseGematriaRows, anchorLoading: expandedVerseState.loading,
          anchorError: expandedVerseState.error, verseCount: verseGematriaCount, loadVerses: loadMoreVerseGematria,
          focusRibbon, focusSource, cutLabel, labFocus, focusExplicit,
          onContinueRaziel: continueWithRaziel, razielLocked: shell.razielLocked, aiRequest, onAiRequestDone: () => setAiRequest(0),
          onSelect: (text, method, explicit = true) => {
            navigationRequest.current++;
            setLocalSelection({ entry: returnKey, expression: clean(text) });
            setActiveExpression(text);
            setSelectedMethodKey(method || "רגיל");
            setFocusedCrossingPartner("");
            setFocusExplicit(explicit);
          },
        } : null}
        projection={coreProjection}
        mode="page"
        curation={numberCuration}
        curationCatalog={curationState.catalog}
        traceState={traceState}
        traceDetail={trace}
        stageProjection={stageProjection}
        materialStatus={materialStatus}
        stageLoading={materialStatus === "loading" || methodResultState.loading}
        methodsLoading={methodProfileState.loading}
        methodsError={Boolean(methodProfileState.error)}
        onRetryMethods={() => { NUMBER_METHOD_PROFILE_REUSE.forReader(readerIdentity).invalidate(clean(activeExpression)); setMethodReadAttempt(n => n + 1); }}
        languageBridges={languageBridgeState.rows}
        regularExpressions={regularExpressions}
        regularExpressionsLoading={regularPhraseState.loading}
        onExpressionSelect={(phrase, method = null, options = {}) => activateExpressionFocus(phrase, method || regularMethodProfile?.methodKey || null, options)}
        onResolveQuery={resolveNumberQuery}
        onMethodSelect={activateMethodFocus}
        hiddenCrossings={hiddenCrossState.key === hiddenCrossSourceKey ? hiddenCrossState.rows : EMPTY_METHOD_PROFILE_ROWS}
        hiddenCrossingsLoading={hiddenCrossState.key !== hiddenCrossSourceKey || hiddenCrossState.loading}
        hiddenCrossingsError={hiddenCrossState.key === hiddenCrossSourceKey ? hiddenCrossState.error : null}
        systemMethods={systemMethodsState.key === stageRoot ? systemMethodsState.cards : []}
        systemMethodsLoading={systemMethodsState.key === stageRoot && systemMethodsState.loading}
        onOpenCrossing={(crossing) => {
          const partner = clean(crossing?.partner);
          if (partner && clean(activeExpression)) {
            setFocusExplicit(true);
            setFocusedCrossingPartner(partner);
            const href = numberExpressionFocusHref(root, {
              expression: activeExpression,
              method: focusMethodKey,
              crossingPartner: partner,
            });
            research.updateResearchContext?.({
              selection: {
                ...focusSelection(root),
                focusKind: "crossing",
                crossingPartner: partner,
              },
              dimensions: {
                ...(research.context?.dimensions || {}),
                expressionFocusExplicit: true,
              },
            });
            if (href) navigate(href, { replace: true });
          }
          askRaziel("explain_crossing", { kind: "crossing", partner: partner || null, methods: crossing?.methods || [] });
        }}
        onOpenZero={(next) => openNumberRoot(next, { preserveFocus: false })}
        onOpenResult={(next) => openNumberRoot(next, { preserveFocus: true })}
        rootOpeningState={focusExplicit && focusExpression && focusResult == null
          ? methodProfileState.error ? "failed" : "pending" : "ready"}
        onOpenWorld={() => openWorld()}
        onOpenHeichal={openHeichal}
        onOpenMethodLesson={openMethodLesson}
        onOpenJourney={continueJourney}
        journeyLabel={research.context?.dimensions?.journey2029Active ? "המשך במסע" : GOLDEN_878_JOURNEY_OPEN && root === GOLDEN_WORLD_JOURNEY_878.rootValue ? "צא למסע 878" : "צא למסע"}
        onOpenLife={() => { revealNumberSection("number-essential"); document.getElementById("number-essential")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
        onRazielAction={askRaziel}
        onExpandRaziel={() => askRaziel("expand_panel")}
      />

    </section>

    <NumberPathContinuation2029
      active={research.context?.dimensions?.journey2029Active === true}
      selectionLabel={focusExpression ? `${focusExpression} · ${activeMethodLabel}${focusedCrossingPartner ? ` · ${focusedCrossingPartner}` : ""}` : `המספר ${root}`}
      steps={research.researchPathSteps || []}
      onContinue={continueJourney}
      onWorkspace={() => shell.openWorkspace()}
      onSourceReturn={sourceReturn ? returnToSelectedSource : null}
      onOpenStep={async (index) => {
        const request = ++sourceReturnRequest.current;
        const step = research.researchPathSteps?.[index];
        if (selectedTopicSourceReturn(step?.context)) {
          const source = await resolveJourneySourceReturn(step.context, fetchTopicSourceContext);
          if (request !== sourceReturnRequest.current) return;
          if (!source.ok) { setPathError("המקור אינו זמין כעת. הבחירה והמסע נשמרו."); return; }
        }
        const result = research.openResearchPathStep?.(index);
        if (result?.ok) { setPathError(null); navigate(result.href); }
        else setPathError("המקור אינו זמין לפתיחה. הבחירה והמסע נשמרו.");
      }}
      error={pathError}
    />

    {materialStatus !== "ready" ? <section className="sod29-section sod29-number-material-pending" aria-busy={materialStatus === "loading"}>
      <FrameState kind={materialStatus === "failed" ? "error" : "loading"} title={materialStatus === "failed" ? "המקורות והחיבורים לא נטענו" : "טוען מקורות וחיבורים"}>
        החישוב זמין למעלה. המקורות, המדיה והקשרים יופיעו כאן כשקריאתם תושלם.
        {materialStatus === "failed" ? <button type="button" className="sod29-action" onClick={() => { NUMBER_PAGE_PROJECTION_CACHE.delete(`${readerIdentity}:${root}`); setProjectionAttempt(n => n + 1); }}>ניסיון נוסף</button> : null}
      </FrameState>
    </section> : <React.Suspense fallback={<section className="sod29-section"><p role="status">פותח את המקורות והחיבורים…</p></section>}><NumberLivingWorld2029
      root={root}
      focusSection={urlFocus.legacySection || null}
      data={data}
      activeExpression={activeExpression}
      activeMethodLabel={activeMethodLabel}
      families={families}
      regularExpressions={regularExpressions}
      regularExpressionCount={regularPhraseState.count}
      regularExpressionsLoading={regularPhraseState.loading}
      regularExpressionsError={regularPhraseState.error}
      onLoadMoreExpressions={loadMoreRegularPhrases}
      onExpressionSelect={activateExpressionFocus}
      languageBridges={languageBridgeState.rows}
      topics={topics}
      relations={relations}
      projectionRelatedNumbers={coreProjection?.relatedNumbers || []}
      sources={sources}
      verseRows={ROYAL_SHELL_PREVIEW ? [] : verseGematriaRows}
      verseCount={verseGematriaCount}
      versesLoading={!ROYAL_SHELL_PREVIEW && expandedVerseState.loading}
      onLoadMoreVerses={loadMoreVerseGematria}
      worlds={worlds}
      researchFindings={researchFindings}
      timeline={timeline}
      zeroScale={zeroScale}
      mediaItems={mediaItems}
      math={math}
      activityCount={activityCount}
      researchState={researchState}
      onOpenWorld={openWorld}
      onOpenCipher={kind => shell.go(kind === "els_saved_from_number"
        ? (cipherAnchor == null ? "/codes" : `/codes?anchor=${cipherAnchor}`) : "/code")}
      onOpenHeichal={openHeichal}
      onRazielAction={askRaziel}
      onOpenNumber={(next) => openNumberRoot(next, { preserveFocus: false })}
      onOpenPublicSource={(source) => {
        if (!source.href?.startsWith("/")) return;
        const current = research.context || {};
        const returnHref = numberReadingReturnHref({ ...location, hash: "#number-content-live" });
        // The source section is a stable existing reading locator, including
        // when the selected item came from a later public-source page.
        try { window.history.replaceState(window.history.state, "", returnHref); } catch { /* Context still retains the exact reading target. */ }
        research.updateResearchContext?.({ returnTo: {
          href: returnHref,
          label: focusExpression ? `${focusExpression} · ${root}` : `דף ${root}`,
          subject: { id: String(root), type: "number", label: String(root), href: currentNumberHref },
          selection: focusSelection(root), lens: "number", dimensions: current.dimensions || {}, journey: current.journey || null,
        } });
        navigate(source.href, { state: { sodResearchIntent: "continue" } });
      }}
      onFocusContext={focusSurfaceContext}
      onPersonalJourney={() => askRaziel("personal_journey_from_number", {
        kind: "personal_journey",
        root,
        expression: activeExpression || null,
        method: selectedMethodProfile?.methodKey || selectedMethodKey || null,
      })}
    /></React.Suspense>}

    <div ref={deepSentinelRef} id="number-deep-view" style={{ scrollMarginTop: 100 }}>
      {deepRequested ? <React.Suspense fallback={<p role="status">פותח את מפת המחקר…</p>}>
        <NumberDeepView2029 key={root} value={root} enabled model={deepViewModel} relations={relations}
          nodeId={data?.identity?.nodeId} isAdmin={isAdmin} onRazielAction={askRaziel} />
      </React.Suspense> : null}
    </div>

    {ROYAL_SHELL_PREVIEW && <React.Suspense fallback={null}><NumberCommunityRoom2029 key={root} root={root} /></React.Suspense>}

  </div>;
}

export default function Number2029Page({ resolvedAddress = null } = {}) {
  const { value } = useParams();
  const [admitted, setAdmitted] = useState(false);
  const address = resolvedAddress?.address || value || "";
  useEffect(() => {
    let live = true;
    setAdmitted(false);
    if (resolvedAddress?.publicAddress) {
      const numeric = /^\d+$/.test(address);
      const request = numeric ? supabase.rpc("is_number_indexable", { p_value: resolvedAddress.root })
        : supabase.rpc("is_phrase_indexable", { p_phrase: address });
      request.then(({ data, error }) => { if (live && !error) setAdmitted(data === true); }).catch(() => {});
    }
    return () => { live = false; };
  }, [address, resolvedAddress?.publicAddress, resolvedAddress?.root]);

  useEffect(() => {
    applySeo({
      title: `${address || "מספר"} · דף המספר`,
      description: "דף המספר — עולמות, קשרים, מתמטיקה, מקורות ומסע סביב המספר.",
      path: resolvedAddress?.publicAddress ? `/number/${encodeURIComponent(address)}` : `${NUMBER_PAGE_BASE}/${value || ""}`,
      noindex: !admitted,
      // A public address that is not admitted stays "noindex, follow" like the server tag; a non-public alias stays nofollow.
      follow: Boolean(resolvedAddress?.publicAddress),
    });
  }, [value, address, admitted, resolvedAddress?.publicAddress]);

  return <Sod2029Shell
    surface="number"
    pageOwnsEmblem
    symbol={<NavigationIcon2029 name="number" />}
    status="דף המספר והביטוי"
  >
    <NumberPageBody resolvedAddress={resolvedAddress} />
  </Sod2029Shell>;
}
