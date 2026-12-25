import { traceNumber, isVerifiedMethodTrace } from "../../lib/research/gematriaTracePresentation.js";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { numberResearchStep } from "../../lib/measurementNav2029.js";
import { useLocation } from "react-router-dom";
import NumberCore2029 from "./NumberCore2029.jsx";
import EnglishGematriaLane2029 from "../gematria2029/EnglishGematriaLane2029.jsx";
import { CALCULATOR_INPUT_KIND, classifyCalculatorInput, filterProfileRowsForInput } from "../../lib/research/calculator2029Input.js";
import { fetchEntityHubProjection } from "../../lib/research/entityHubProjection.js";
import { fetchGematriaMethodTrace } from "../../lib/research/gematriaTrace.js";
import {
  buildNumberCoreProjection,
  documentedNumberAnchorExpression,
  fetchNumberMethodProfile,
  fetchNumberHiddenCrossings,
  methodProfileEntry,
  methodKey as familyMethodKey,
  phraseOf,
} from "../../lib/research/numberCoreProjection.js";
import { getAllValuePhrases, langLinksList } from "../../lib/supabaseApi2029.js";
import { numberExpressionFocusHref, numberReadingReturnHref, parseNumberExpressionFocus } from "../../lib/research/numberExpressionFocus.js";
import { defaultNumberReadingExpression } from "../../lib/research/numberReadingOrder.js";
import "./numberDrawer2029.css";
import { NUMBER_PAGE_BASE, isNumberPagePath } from "../../lib/research/numberPageAddress.js";
import { shownByTime2029 } from "../../lib/research/gematriaTime2029.js";

const ResearchActions2029 = React.lazy(() => import("../experience2029/ResearchActions2029.jsx"));
const NumberWays2029 = React.lazy(() => import("../topic2029/NumberWays2029.jsx"));
const GematriaYears2029 = React.lazy(() => import("../topic2029/GematriaYears2029.jsx"));
const EMPTY_METHOD_PROFILE = Object.freeze([]);
const clean = (value) => value == null ? "" : String(value).trim();
const normalizedMethodName = (value) => clean(value).replace(/[\s"'״׳’‘\-_/]/g, "");
const isRegularMethodIdentity = (value) => normalizedMethodName(value) === "רגיל";
const numberContextSignature = (root, expression, methodKey) => `${root ?? ""}|${clean(expression)}|${clean(methodKey)}`;

function fallbackExpression(data, root) {
  const families = Array.isArray(data?.gematria?.families) ? data.gematria.families : [];
  const anchor = documentedNumberAnchorExpression(data?.anchorProfile?.row?.fact, root, families);
  if (anchor) return anchor;
  for (const group of families) {
    const phrase = phraseOf(group?.phrases?.[0]);
    if (phrase) return phrase;
  }
  return "";
}

export default function NumberDrawer2029(props) {
  const { user, profile, verified, loading, isAdmin, isMember } = useAuth();
  const waiting = loading || Boolean(user && (!verified || !profile || profile.id !== user.id));
  // A drawer outlives S0 reader remounts. Never attribute an old drawer to
  // another account or count an effect replay as another visit.
  const { pathname } = useLocation();
  const startedOnNumber = useRef(isNumberPagePath(pathname));
  const visit = useRef(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      queueMicrotask(() => {
        if (!mounted.current) visit.current?.send("close");
      });
    };
  }, []);
  useEffect(() => {
    if (waiting || !startedOnNumber.current) return;
    const account = user?.id ?? null;
    if (isAdmin || (visit.current && visit.current.account !== account)) {
      visit.current = { account, send: () => {} };
    } else if (!visit.current && numberResearchStep("open", account)) {
      visit.current = { account, send: step => numberResearchStep(step, account) };
    }
  }, [waiting, user?.id, isAdmin]);

  if (waiting) {
    return <div role="status" className="sod29-number-drawer-status">ממתין לאימות החשבון…</div>;
  }
  // Discard all local projections before rendering a new reader, even on a
  // same-account role change. Admission and filtering remain server-owned.
  const reader = JSON.stringify([user?.id ?? null, isAdmin, isMember]);
  return <ReaderDrawer key={reader} {...props} onStep={step => visit.current?.send(step)} />;
}

function ReaderDrawer({
  target,
  context,
  research,
  go,
  rememberDeparture,
  openRaziel,
  onStep,
} = {}) {
  const location = useLocation();
  const targetNumber = target?.type === "number" ? traceNumber(target?.id) : null;
  const sameNumberPage = targetNumber != null && isNumberPagePath(location.pathname)
    && traceNumber(location.pathname.replace(/\/$/, "").split("/").at(-1)) === targetNumber;
  const pageFocus = sameNumberPage ? parseNumberExpressionFocus(location.search) : null;
  // A contextual Learn/Inspect handoff may carry an already-selected phrase + method + result.
  // These values seed selection/navigation only; NumberDrawer still fetches the canonical
  // method profile and trace before rendering calculation truth.
  const targetResultRoot = traceNumber(target?.resultValue ?? target?.number);
  const targetMethodKey = clean(target?.method || target?.methodKey || pageFocus?.method);
  const contextRoot = context?.subject?.type === "number" ? traceNumber(context.subject.id) : null;
  const contextExpression = clean(context?.selection?.expression);
  const requestedExpression = clean(target?.expression) || (target?.type === "phrase" ? clean(target.label || target.id) : clean(pageFocus?.expression));
  const initialExpression = requestedExpression || (targetNumber == null ? contextExpression : "");
  const initialMethodKey = targetMethodKey || clean(context?.selection?.method);
  const initialRoot = targetNumber ?? targetResultRoot ?? contextRoot;

  const [root, setRoot] = useState(initialRoot);
  const [input, setInput] = useState(initialExpression || (targetNumber != null ? String(targetNumber) : ""));
  const [expression, setExpression] = useState(initialExpression);
  const [surfaceMode, setSurfaceMode] = useState(initialExpression ? "focus" : "number");
  const [originFocus, setOriginFocus] = useState(() => initialExpression ? {
    expression: initialExpression,
    methodKey: initialMethodKey || null,
    root: traceNumber(initialRoot),
  } : null);
  const [dataState, setDataState] = useState({ loading: false, data: null, error: null, key: null });
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [profileState, setProfileState] = useState({ loading: false, rows: [], error: null, expression: "" });
  const inputInfo = useMemo(() => classifyCalculatorInput(expression), [expression]);
  const profileRows = profileState.expression === clean(expression) ? profileState.rows : EMPTY_METHOD_PROFILE;
  const [selectedMethodKey, setSelectedMethodKey] = useState(initialMethodKey);
  // The profile fetch resolves later than the render that started it; read the latest requested method
  // from a ref so a method selected meanwhile (e.g. a Golden "מסתתר" entry) is never replaced by profile[0].
  const selectedMethodKeyRef = useRef(initialMethodKey);
  selectedMethodKeyRef.current = selectedMethodKey;
  const [traceState, setTraceState] = useState({ loading: false, finding: null, error: null });
  const [methodResultState, setMethodResultState] = useState({ loading: false, data: null, error: null, key: null });
  const [languageBridgeState, setLanguageBridgeState] = useState({ loading: false, rows: [] });
  const [regularPhraseState, setRegularPhraseState] = useState({ root: null, loading: false, rows: [] });
  const [hiddenCrossState, setHiddenCrossState] = useState({ loading: false, rows: [] });
  const internalContextSignatureRef = useRef(null);
  const modeRef = useRef(null);
  const previousSurfaceModeRef = useRef(surfaceMode);

  useEffect(() => {
    const incomingSignature = numberContextSignature(contextRoot, context?.selection?.expression, context?.selection?.method);
    if (internalContextSignatureRef.current && internalContextSignatureRef.current === incomingSignature) {
      internalContextSignatureRef.current = null;
      return;
    }
    const nextRoot = targetNumber ?? targetResultRoot ?? contextRoot;
    setRoot(nextRoot);
    const nextExpression = requestedExpression || (targetNumber == null ? contextExpression : "");
    const nextMethodKey = targetMethodKey || clean(context?.selection?.method);
    setExpression(nextExpression);
    setInput(nextExpression || (nextRoot != null ? String(nextRoot) : ""));
    setSelectedMethodKey(nextMethodKey);
    setSurfaceMode(nextExpression ? "focus" : "number");
    setOriginFocus(nextExpression ? {
      expression: nextExpression,
      methodKey: nextMethodKey || null,
      root: traceNumber(nextRoot),
    } : null);
  }, [
    target?.type,
    target?.id,
    target?.label,
    target?.expression,
    target?.method,
    target?.methodKey,
    target?.resultValue,
    target?.number,
    targetNumber,
    targetResultRoot,
    targetMethodKey,
    requestedExpression,
    contextRoot,
    contextExpression,
    context?.selection?.method,
  ]);

  useEffect(() => {
    if (!Number.isSafeInteger(root)) {
      setDataState({ key: null, loading: false, data: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    const { signal } = controller;
    setDataState({ key: root, loading: true, data: null, error: null });
    fetchEntityHubProjection({
      signal,
      type: "number",
      key: String(root),
      relationLimit: 80,
      researchLimit: 40,
      topicLimit: 12,
    }).then((data) => {
      if (signal.aborted) return;
      setDataState({ key: root, loading: false, data, error: null });
    }).catch((error) => {
      if (!signal.aborted) setDataState({ key: root, loading: false, data: null, error });
    });
    return () => controller.abort();
  }, [root]);

  useEffect(() => {
    if (!Number.isSafeInteger(root) || root < 1) {
      setRegularPhraseState({ root, loading: false, rows: [] });
      return undefined;
    }
    const controller = new AbortController();
    const { signal } = controller;
    setRegularPhraseState({ root, loading: true, rows: [] });
    getAllValuePhrases(root, 500, { signal })
      .then((rows) => { if (!signal.aborted) setRegularPhraseState({ root, loading: false, rows: Array.isArray(rows) ? rows : [] }); })
      .catch(() => { if (!signal.aborted) setRegularPhraseState({ root, loading: false, rows: [] }); });
    return () => controller.abort();
  }, [root]);

  useEffect(() => {
    if (expression || !Number.isSafeInteger(root) || regularPhraseState.root !== root) return;
    // Exact, public expressions can arrive before the deeper graph projection.
    // Opening the core methods must not depend on that projection succeeding.
    const next = (contextRoot === root && contextExpression) || defaultNumberReadingExpression({
      rows: regularPhraseState.rows,
      loading: regularPhraseState.loading,
      fallback: dataState.key === root ? fallbackExpression(dataState.data, root) : "",
    });
    if (next) {
      setExpression(next);
      setInput((draft) => !draft || draft === String(root) ? next : draft);
    }
  }, [root, expression, contextRoot, contextExpression, regularPhraseState, dataState.key, dataState.data]);

  useEffect(() => {
    const expr = clean(expression);
    if (!expr || /^\d+$/.test(expr) || (!inputInfo.hebrewApplicable && !inputInfo.englishApplicable)) {
      setProfileState({ loading: false, rows: [], error: null, expression: expr });
      return undefined;
    }
    let alive = true;
    setProfileState({ loading: true, rows: [], error: null, expression: expr });
    fetchNumberMethodProfile(expr)
      .then((rows) => {
        if (!alive) return;
        const applicable = filterProfileRowsForInput(rows, classifyCalculatorInput(expr));
        setProfileState({ loading: false, rows: applicable, error: null, expression: expr });
        const requested = clean(selectedMethodKeyRef.current);
        const regular = !Number.isSafeInteger(root) && inputInfo.hebrewApplicable
          ? applicable.find(row => isRegularMethodIdentity(row.methodKey) || isRegularMethodIdentity(row.displayLabel))
          : null;
        const selected = applicable.find((row) => row.methodKey === requested) || regular || applicable[0] || null;
        if (selected && selected.methodKey !== requested) setSelectedMethodKey(selected.methodKey);
        if (!Number.isSafeInteger(root) && selected?.computedValue != null) setRoot(Number(selected.computedValue));
      })
      .catch((error) => {
        if (alive) setProfileState({ loading: false, rows: [], error, expression: expr });
      });
    return () => { alive = false; };
  }, [expression, profileAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const expr = clean(expression);
    if (!expr || /^\d+$/.test(expr) || !profileRows.length) {
      setHiddenCrossState({ loading: false, rows: [] });
      return undefined;
    }
    let alive = true;
    setHiddenCrossState({ loading: true, rows: [] });
    const controller = new AbortController();
    fetchNumberHiddenCrossings(expr, profileRows, { limit: 13, signal: controller.signal })
      .then((rows) => { if (alive) setHiddenCrossState({ loading: false, rows: Array.isArray(rows) ? rows : [] }); })
      .catch(() => { if (alive) setHiddenCrossState({ loading: false, rows: [] }); });
    return () => { alive = false; controller.abort(); };
  }, [expression, profileRows]);

  useEffect(() => {
    const expr = clean(expression);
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
  }, [expression]);

  const selectedProfile = useMemo(
    () => methodProfileEntry(profileRows, selectedMethodKey),
    [profileRows, selectedMethodKey],
  );

  useEffect(() => {
    const expr = clean(expression);
    if (surfaceMode !== "focus" || !expr) return;
    const computed = traceNumber(selectedProfile?.computedValue);
    const focusRoot = traceNumber(root) ?? computed;
    setOriginFocus({
      expression: expr,
      methodKey: selectedProfile?.methodKey || clean(selectedMethodKey) || null,
      root: focusRoot,
    });
  }, [surfaceMode, expression, selectedProfile?.methodKey, selectedProfile?.computedValue, selectedMethodKey, root]);

  useEffect(() => {
    if (previousSurfaceModeRef.current === surfaceMode) return;
    previousSurfaceModeRef.current = surfaceMode;
    requestAnimationFrame(() => modeRef.current?.focus?.());
  }, [surfaceMode]);
  const regularProfile = useMemo(
    () => profileRows.find((row) => (
      isRegularMethodIdentity(row?.methodKey) || isRegularMethodIdentity(row?.displayLabel)
    )) || null,
    [profileRows],
  );

  useEffect(() => {
    const expr = clean(expression);
    const key = selectedProfile?.methodKey || clean(selectedMethodKey);
    if (!expr || !key || inputInfo.englishApplicable && !inputInfo.hebrewApplicable && !selectedProfile) {
      setTraceState({ loading: false, finding: null, error: null });
      return undefined;
    }
    let alive = true;
    setTraceState({ loading: true, finding: null, error: null });
    fetchGematriaMethodTrace(key, expr)
      .then((finding) => {
        if (alive) setTraceState({ loading: false, finding: finding || null, error: null });
      })
      .catch((error) => {
        if (alive) setTraceState({ loading: false, finding: null, error });
      });
    return () => { alive = false; };
  }, [expression, selectedProfile?.methodKey, selectedMethodKey]);

  const data = dataState.key === root ? dataState.data : null;
  const families = Array.isArray(data?.gematria?.families) ? data.gematria.families : [];
  const regularGroup = useMemo(
    () => families.find((group) => {
      const key = familyMethodKey(group);
      const label = clean(group?.registry?.display_label || group?.display_label || group?.method || group?.method_key);
      return isRegularMethodIdentity(key) || isRegularMethodIdentity(label);
    }) || null,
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
    for (const row of regularPhraseState.root === root ? regularPhraseState.rows : []) {
      add(row?.phrase, "lead_rank", {
        leadRank: row?.lead_rank ?? null,
        verified: row?.is_verified === true,
      });
    }
    if (!rows.length && regularPhraseState.loading) {
      for (const raw of Array.isArray(regularGroup?.phrases) ? regularGroup.phrases : []) add(phraseOf(raw), "family");
    }
    if (
      expression
      && regularProfile
      && Number(regularProfile.computedValue) === root
      && !seen.has(clean(expression))
    ) rows.unshift({ phrase: clean(expression), value: root, source: "active_unstored", leadRank: null, verified: null });
    return rows;
  }, [expression, regularProfile, regularGroup, regularPhraseState, root]);
  // נצחי והעת הזאת תחילה, ושנים אחרות לפי בחירה (gematriaTime2029, מנגנון אחד לכל האתר). הביטוי שפתחו בו את החלונית נשאר תמיד, גם אם הוא של שנה אחרת.
  const [openYear, setOpenYear] = useState(null);
  const regularByTime = useMemo(() => shownByTime2029(regularExpressions), [regularExpressions]);
  const yearRows = regularByTime.years.find((one) => one.key === openYear)?.items;
  const shownExpressions = useMemo(() => yearRows || regularExpressions.filter((row) => row.phrase === clean(expression) || regularByTime.main.some((one) => one.phrase === row.phrase)), [yearRows, regularExpressions, regularByTime, expression]);
  const topics = Array.isArray(data?.topics?.rows) ? data.topics.rows : [];
  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const relations = Array.isArray(data?.graph?.relations) ? data.graph.relations : [];
  const worlds = Array.isArray(data?.numberWorlds) ? data.numberWorlds : [];
  const findings = Array.isArray(data?.research?.findings) ? data.research.findings : [];
  const timeline = Array.isArray(data?.timeline) ? data.timeline : [];
  const media = Array.isArray(data?.media?.items) ? data.media.items : [];
  const zeroScale = data?.zeroScale || null;
  const surface = data?.surface || {};
  const activityCount = [
    Number(surface.postsCount ?? surface.posts?.length ?? 0),
    Number(surface.galleriesCount ?? surface.galleries?.length ?? 0),
    Number(surface.insightsCount ?? surface.insights?.length ?? 0),
    Number(surface.commentsCount ?? 0),
    Number(surface.eventsCount ?? 0),
  ].reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);

  const projection = useMemo(() => {
    if (!Number.isSafeInteger(root)) return null;
    return buildNumberCoreProjection({
      root,
      expression,
      selectedMethodKey,
      methodProfile: profileRows,
      families,
      topics,
      relations,
      sources,
      worlds,
      findings,
      timeline,
      media,
      surface,
      zeroScale,
      activityCount,
      journeyAvailable: Number(root) === 878,
      heroMedia: media[0] || null,
    });
  }, [root, expression, selectedMethodKey, profileRows, families, topics, relations, sources, worlds, findings, timeline, media, surface, zeroScale, activityCount]);

  const rawTrace = traceState.finding?.projection?.dimensions?.trace || null;
  const trace = isVerifiedMethodTrace(rawTrace, { expression: expression, methodKey: selectedProfile?.methodKey || selectedMethodKey }) ? rawTrace : null;
  const activeResult = traceNumber(trace?.result ?? selectedProfile?.computedValue);
  const named = surfaceMode === "focus" && Boolean(clean(expression));

  useEffect(() => {
    const next = traceNumber(activeResult);
    if (!Number.isSafeInteger(next) || next === root) {
      setMethodResultState({ loading: false, data: null, error: null, key: null });
      return undefined;
    }

    // Keep only the current selection. Never publish settled or pending
    // reader-dependent data to a later drawer instance.
    const controller = new AbortController();
    const { signal } = controller;
    setMethodResultState({ loading: true, data: null, error: null, key: next });
    fetchEntityHubProjection({
      signal,
      type: "number",
      key: String(next),
      relationLimit: 50,
      researchLimit: 28,
      topicLimit: 10,
    }).then((data) => {
      if (!signal.aborted) setMethodResultState({ loading: false, data, error: null, key: next });
    }).catch((error) => {
      if (!signal.aborted) setMethodResultState({ loading: false, data: null, error, key: next });
    });
    return () => controller.abort();
  }, [activeResult, root]);

  const stageData = (traceNumber(activeResult) != null) && Number(activeResult) !== root
    ? (methodResultState.key === Number(activeResult) ? methodResultState.data : null)
    : data;
  const stageRoot = (traceNumber(activeResult) != null) ? Number(activeResult) : root;
  const stageFamilies = Array.isArray(stageData?.gematria?.families) ? stageData.gematria.families : [];
  const stageTopics = Array.isArray(stageData?.topics?.rows) ? stageData.topics.rows : [];
  const stageSources = Array.isArray(stageData?.sources) ? stageData.sources : [];
  const stageRelations = Array.isArray(stageData?.graph?.relations) ? stageData.graph.relations : [];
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
    expression,
    selectedMethodKey,
    methodProfile: profileRows,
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
    journeyAvailable: stageRoot === 878,
    heroMedia: stageMedia[0] || null,
  }), [stageRoot, expression, selectedMethodKey, profileRows, stageFamilies, stageTopics, stageRelations, stageSources, stageWorlds, stageFindings, stageTimeline, stageMedia, stageSurface, stageZeroScale, stageActivityCount]);

  const updateContext = (patch = {}, selectionOverride = null) => {
    if (!Number.isSafeInteger(root)) return;
    const hasOverride = selectionOverride && typeof selectionOverride === "object";
    const activeExpression = hasOverride && Object.prototype.hasOwnProperty.call(selectionOverride, "expression")
      ? clean(selectionOverride.expression) || null
      : clean(expression) || null;
    const activeMethodKey = hasOverride && Object.prototype.hasOwnProperty.call(selectionOverride, "methodKey")
      ? clean(selectionOverride.methodKey) || null
      : selectedProfile?.methodKey || clean(selectedMethodKey) || null;
    const activeResultValue = hasOverride && Object.prototype.hasOwnProperty.call(selectionOverride, "resultValue")
      ? selectionOverride.resultValue ?? null
      : selectedProfile?.computedValue ?? null;
    const selection = {
      entityId: String(root),
      entityType: "number",
      expression: activeExpression,
      method: activeMethodKey,
      resultValue: activeResultValue,
    };
    const subject = { id: String(root), type: "number", label: String(root), href: `${NUMBER_PAGE_BASE}/${root}` };
    internalContextSignatureRef.current = numberContextSignature(root, selection.expression, activeMethodKey);
    if (context?.subject?.type === "number" && String(context.subject.id) === String(root)) {
      research?.updateResearchContext?.({ selection, lens: "number", ...patch });
    } else {
      research?.setResearchContext?.({ subject, selection, lens: "number", locale: context?.locale || "he", ...patch });
    }
  };

  const resolveInputValue = (rawValue) => {
    const raw = clean(rawValue);
    if (!raw) return;
    setInput(raw);
    if (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) {
      if (Number.isSafeInteger(root) && Number(raw) !== root) onStep("root_change");
      setRoot(Number(raw));
      setExpression("");
      setSelectedMethodKey("");
      setSurfaceMode("number");
      return;
    }
    setExpression(raw);
    setSurfaceMode("focus");
    setSelectedMethodKey("");
    // The profile effect owns the request and its cleanup, including
    // resubmission of the same text. No second await can restore an old root.
    setRoot(null);
    setOriginFocus({ expression: raw, methodKey: null, root: null });
    setProfileAttempt(attempt => attempt + 1);
  };

  const commitInput = (event) => {
    event?.preventDefault?.();
    resolveInputValue(input);
  };

  const selectMethod = (key) => {
    const nextProfile = methodProfileEntry(profileRows, key);
    setSelectedMethodKey(key);
    setSurfaceMode("focus");
    updateContext({}, {
      expression: clean(expression) || null,
      methodKey: nextProfile?.methodKey || clean(key) || null,
      resultValue: nextProfile?.computedValue ?? null,
    });
  };

  const openExplicitRoot = (value) => {
    const next = traceNumber(value);
    if (next == null) return;
    if (surfaceMode === "focus" && clean(expression)) {
      setOriginFocus({
        expression: clean(expression),
        methodKey: selectedProfile?.methodKey || clean(selectedMethodKey) || null,
        root: traceNumber(root),
      });
    }
    const sameRoot = root === next;
    setRoot(next);
    setInput(String(next));
    if (!sameRoot) {
      if (Number.isSafeInteger(root)) onStep("root_change");
      setExpression("");
      setSelectedMethodKey("");
    }
    setSurfaceMode("number");
  };

  const restoreOriginFocus = () => {
    if (!originFocus?.expression) return;
    onStep("return_focus");
    setSurfaceMode("focus");
    setExpression(originFocus.expression);
    setInput(originFocus.expression);
    setSelectedMethodKey(originFocus.methodKey || "");
    const restoredRoot = traceNumber(originFocus.root);
    if (restoredRoot != null) setRoot(restoredRoot);
  };

  const razielIntent = (intent, focus = {}) => {
    const numberCoreFocus = {
      root,
      expression: clean(expression) || null,
      method: selectedProfile?.methodKey || null,
      resultValue: selectedProfile?.computedValue ?? null,
      crossingPartner: projection?.crossing?.partner || null,
      zeroScaleNext: projection?.zeroScale?.next ?? null,
      ...(focus && typeof focus === "object" ? focus : {}),
    };
    updateContext({
      dimensions: {
        ...(context?.dimensions || {}),
        razielMicroIntent: intent,
        numberCoreFocus,
      },
    });
    openRaziel?.({ razielMicroIntent: intent, numberCoreFocus });
  };

  // The calculator this window opened from comes back with Back (the frame reopens it for its own history entry), so closing it returns to the exact place.
  const rememberCalculator = (entry) => {
    if (entry && named) research?.viewReturn?.remember("calculator-drawer", entry, { quick: true, t: clean(expression), m: selectedProfile?.methodKey || clean(selectedMethodKey) });
    return entry;
  };
  const openPage = () => {
    if (!Number.isSafeInteger(root)) return;
    updateContext();
    rememberCalculator(rememberDeparture?.());
    const href = numberExpressionFocusHref(root, surfaceMode === "focus"
      ? {expression,method:selectedProfile?.methodKey || selectedMethodKey} : {});
    if (go) onStep("full_page_intent");
    go?.(href);
  };

  // The same departure as the full page: the way back returns to this window's record.
  const openWay = (href) => {
    updateContext();
    rememberCalculator(rememberDeparture?.());
    go?.(href);
  };
  const openWorld = () => {
    const focused = surfaceMode === "focus" && Boolean(clean(expression));
    const value = (focused ? traceNumber(selectedProfile?.computedValue) : null) ?? traceNumber(root);
    if (value == null) return;
    const current = research?.context || context || {};
    const method = focused ? selectedProfile?.methodKey || clean(selectedMethodKey) || null : null;
    const selection = {
      entityId: String(value),
      entityType: "number",
      expression: focused ? clean(expression) : null,
      method,
      resultValue: focused ? traceNumber(selectedProfile?.computedValue) : null,
    };
    if (selection.expression && selection.expression === current.selection?.expression) {
      selection.locator = current.selection.locator;
      selection.sourceRef = current.selection.sourceRef;
    }
    const subjectHref = numberExpressionFocusHref(value, selection);
    const parentHref = numberReadingReturnHref(location) || current.subject?.href || subjectHref;
    const viewEntry = rememberCalculator(rememberDeparture?.(parentHref));
    research?.setResearchContext?.({
      subject: { id: String(value), type: "number", label: String(value), href: subjectHref },
      selection,
      lens: "world",
      journey: current.journey || null,
      dimensions: { ...(current.dimensions || {}), numberHome: subjectHref, expressionFocusExplicit: focused },
      returnTo: {
        href: parentHref,
        label: "חזרה למקום הקריאה",
        subject: current?.subject || null,
        selection: current?.selection || null,
        lens: current?.lens || null,
        dimensions: viewEntry ? {...current?.dimensions,viewEntry} : current?.dimensions || {},
        journey: current?.journey || null,
      },
    });
    go?.("/world?focus=context", { preserve: false, state: { sodResearchIntent: "continue" } });
    // Opened inside the World: the address path stays, so the frame keeps the old scroll. Back still restores that place.
    if (location.pathname === "/world") window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };

  // A plain page has no selected subject. Its deliberate local calculation is
  // still usable without first turning the page into saved research context.
  if (!target && !context?.subject && root == null && !clean(expression)) {
    return <div className="sod29-number-drawer-empty">
      <strong>מספר / ביטוי</strong>
      <p>בחר מספר או ביטוי בעמוד, או הקלד כאן.</p>
      <form onSubmit={commitInput}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="התגלות · 1237" /><button type="submit">פתח</button></form>
    </div>;
  }

  return <div
    className="sod29-number-drawer2029"
    data-contextual-number-surface="v1"
    data-contextual-number-mode={surfaceMode}
  >
    <div className="sod29-number-drawer-mode" role="region" aria-label="מצב חלונית המספר" tabIndex={-1} ref={modeRef}>
      <div>
        <span>{surfaceMode === "focus" ? "FOCUS · איך זה מחושב" : "NUMBER PREVIEW · מה חי סביב המספר"}</span>
        <strong>{surfaceMode === "focus" ? (clean(expression) || "ביטוי") : (Number.isSafeInteger(root) ? String(root) : "מספר")}</strong>
        <small>{surfaceMode === "focus"
          ? `${selectedProfile?.displayLabel || selectedProfile?.methodKey || clean(selectedMethodKey) || "בחר שיטה"} · אותה חלונית, אותו הקשר`
          : "תצוגת המספר באותה חלונית · בלי לפתוח Drawer נוסף"}</small>
      </div>
      <button type="button" className="sod29-number-drawer-back" data-experience-action="contextual-number-calculator"
        onClick={() => window.dispatchEvent(new CustomEvent("sod29:calculator", { detail: surfaceMode === "focus" && clean(expression)
          ? { type: "phrase", id: clean(expression), label: clean(expression), expression: clean(expression), method: clean(selectedMethodKey) || null }
          : { type: "number", id: String(root ?? ""), label: String(root ?? ""), resultValue: Number.isSafeInteger(root) ? root : null } }))}
      ><NavigationIcon2029 name="calculator" size={16}/> למחשבון</button>
      {surfaceMode === "number" && originFocus?.expression ? <button
        type="button"
        className="sod29-number-drawer-back"
        data-experience-action="contextual-number-back"
        onClick={restoreOriginFocus}
      ><NavigationIcon2029 name="back" size={16}/> חזרה ל־{originFocus.expression}</button> : null}
    </div>

    <form className="sod29-number-drawer-search" onSubmit={commitInput}>
      <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="שם · ביטוי · מספר" aria-label="שם ביטוי או מספר" dir="auto" />
      <button type="submit">פתח</button>
    </form>
    {root ? <React.Suspense fallback={null}><NumberWays2029 value={(named ? traceNumber(activeResult) : null) ?? root} go={openWay} page={openPage}/>{regularByTime.years.length ? <GematriaYears2029 years={regularByTime.years} year={yearRows ? openYear : null} onYear={setOpenYear} name="ביטויים משנים אחרות"/> : null}</React.Suspense> : null}

    {dataState.loading || profileState.loading ? <div className="sod29-number-drawer-status">מחבר את ליבת המספר…</div> : null}
    {dataState.error ? <div className="sod29-number-drawer-status error">ה־Root לא נטען כרגע. לא נעשה fallback ל־Legacy.</div> : null}
    {profileState.error ? <div className="sod29-number-drawer-status error">השיטות לא נטענו כרגע מהמנוע הקנוני.</div> : null}

    {surfaceMode === "focus" && clean(expression) && (traceNumber(activeResult) != null) ? <div role="group" aria-label="מיקוד הביטוי הנבחר" className="sod29-surface-context-expression sod29-number-drawer-identity"><span>{clean(expression)}</span><small>{selectedProfile?.displayLabel || selectedProfile?.methodKey || clean(selectedMethodKey)}</small><b>{Number(activeResult)}</b></div> : null}

    <EnglishGematriaLane2029 expression={expression} canonicalRows={profileRows} />
    {[CALCULATOR_INPUT_KIND.MIXED, CALCULATOR_INPUT_KIND.UNSUPPORTED].includes(inputInfo.kind) ? <p className="sod29-number-drawer-status">{inputInfo.notice}</p> : null}
    {projection && (inputInfo.hebrewApplicable || !inputInfo.englishApplicable || profileRows.length > 0) ? <NumberCore2029
      projection={projection}
      stageProjection={stageProjection}
      stageLoading={methodResultState.loading}
      methodsLoading={profileState.loading}
      languageBridges={languageBridgeState.rows}
      regularExpressions={shownExpressions}
      hiddenCrossings={hiddenCrossState.rows}
      hiddenCrossingsLoading={hiddenCrossState.loading}
      mode="drawer"
      traceState={traceState}
      traceDetail={trace}
      onExpressionSelect={(phrase) => {
        setExpression(phrase);
        setInput(phrase);
        setSurfaceMode("focus");
        if (regularProfile?.methodKey) setSelectedMethodKey(regularProfile.methodKey);
      }}
      onResolveQuery={resolveInputValue}
      onMethodSelect={selectMethod}
      onOpenCrossing={(crossing) => razielIntent("explain_crossing", { kind: "crossing", partner: crossing?.partner || null, methods: crossing?.methods || [] })}
      onOpenZero={openExplicitRoot}
      onOpenResult={openExplicitRoot}
      onOpenPage={openPage}
      onOpenWorld={openWorld}
      personalActions={<React.Suspense fallback={<div style={{ minHeight: 44 }}/>}>{named
        ? (activeResult != null ? <ResearchActions2029 key={`${expression}|${selectedMethodKey}`} personalOnly root={root} expression={clean(expression)} method={selectedProfile?.methodKey || clean(selectedMethodKey)} label={selectedProfile?.displayLabel} result={activeResult}/> : null)
        : root ? <ResearchActions2029 key={root} personalOnly root={root} result={root}/> : null}</React.Suspense>}
      onRazielAction={razielIntent}
      onExpandRaziel={() => razielIntent("expand_panel")}
    /> : !dataState.loading ? <div className="sod29-number-drawer-status">הקלד ביטוי כדי לקבל שיטות, או מספר כדי לפתוח את ה־Root.</div> : null}
  </div>;
}
