import { useAuth } from "../lib/AuthContext.jsx";
import { GemEquation2029, GemExpression2029, GemValue2029, StageOperandContext, stageOperandFor2029 } from "../components/experience2029/GemOperand2029.jsx";
import { startSiteActivity, recordSiteActivity } from "../lib/siteActivity2029.js";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import SectionPulseSlot2029 from "../components/experience2029/SectionPulseSlot2029.jsx";
import ShareActions from "../components/ShareActions.jsx";
import { FINDING_NOT_SENT, findingCardUrl, findingShareMessage } from "../lib/share.js";
// the calculation of the chosen method is drawn by the one canonical stage (the plain list of steps was retired); loaded when a calculation is opened
const SpatialMethodStage2029 = lazy(() => import("../components/gematria2029/SpatialMethodStage2029.jsx"));
import MethodLens2029 from "../components/gematria2029/MethodLens2029.jsx";
import CalculatorCompare2029 from "../components/gematria2029/CalculatorCompare2029.jsx";
import CalculatorOpening2029 from "../components/gematria2029/CalculatorOpening2029.jsx";
import EnglishGematriaLane2029 from "../components/gematria2029/EnglishGematriaLane2029.jsx";
import { emit } from "../lib/events.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { fetchNumberMethodProfile } from "../lib/research/numberCoreProjection.js";
import { fetchGematriaMethodTrace } from "../lib/research/gematriaTrace.js";
import { buildCalculator2029FastPreview } from "../lib/research/calculator2029FastPreview.js";
import { numberExpressionFocusHref } from "../lib/research/numberExpressionFocus.js";
import {
  buildCalculationSelection,
  buildCalculatorResearchContext,
  buildCalculatorNumberNavigation,
  calculationAvailabilityLabel,
  splitCalculatorMethods,
} from "../lib/research/calculator2029Model.js";
import {
  CALCULATOR_INPUT_KIND,
  classifyCalculatorInput,
  filterProfileRowsForInput,
  isReportableValue,
} from "../lib/research/calculator2029Input.js";
import {
  buildCalculatorShareUrl,
  makeCalculatorShareId,
  parseCalculatorShareState,
  pickVerifiedShareDiscovery,
} from "../lib/research/calculator2029Viral.js";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { publicLaunchActionsLocked } from "../lib/publicLaunch2029.js";
import { applySeo } from "../lib/seo.js";
import { CALCULATOR_PRO_SEO } from "../lib/research/calculatorProSeo2029.js";
import "./calculator2029.css";
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
const logSearch = (...args) => void import("../lib/searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});
const regularValueOfRows = rows => { const r = rows.find(x => x?.methodKey === "רגיל"); const v = Number(r?.computedValue); return Number.isSafeInteger(v) ? v : null; };

const clean = (value) => value == null ? "" : String(value).trim();
const CALCULATOR_2029_AUTO_COMPUTE_DEBOUNCE_MS = 240;

function eventProps(selection, extra = {}) {
  return {
    expression: selection?.expression || null,
    method: selection?.methodKey || null,
    value: selection?.resultValue ?? null,
    ...extra,
  };
}

const CalculatorFastCore2029 = React.memo(function CalculatorFastCore2029({
  seedExpression = "",
  resetToken = 0,
  inputRef,
  profile,
  selectedKey,
  onTypingStart,
  onSettleExpression,
  onChooseMethod,
}) {
  const [draft, setDraft] = useState(seedExpression);
  const [showAll, setShowAll] = useState(false);
  const settleTimerRef = useRef(null);
  const typingBurstRef = useRef(false);

  useEffect(() => {
    setDraft(seedExpression || "");
    setShowAll(false);
    typingBurstRef.current = false;
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
  }, [resetToken]);

  useEffect(() => () => {
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
  }, []);

  const fastPreview = useMemo(
    () => buildCalculator2029FastPreview(draft),
    [draft]
  );
  const info = useMemo(() => classifyCalculatorInput(draft), [draft]);
  const canonicalSettled = (info.hebrewApplicable || info.englishApplicable)
    && clean(profile.expression) === clean(draft)
    && Array.isArray(profile.rows)
    && profile.rows.length > 0
    && !profile.loading;
  const displayRows = info.kind === CALCULATOR_INPUT_KIND.EMPTY
    ? (fastPreview?.methods || [])
    : canonicalSettled ? profile.rows : info.hebrewApplicable ? (fastPreview?.methods || []) : [];
  const methods = useMemo(() => splitCalculatorMethods(displayRows), [displayRows]);

  const handleDraftChange = (value) => {
    const next = String(value ?? "");
    setDraft(next);

    if (!typingBurstRef.current) {
      typingBurstRef.current = true;
      recordSiteActivity("typing", { section: "calculator" });
      onTypingStart?.();
    }

    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    const phrase = clean(next);
    if (!phrase) {
      typingBurstRef.current = false;
      onSettleExpression?.("");
      return;
    }

    settleTimerRef.current = window.setTimeout(() => {
      typingBurstRef.current = false;
      onSettleExpression?.(phrase);
    }, CALCULATOR_2029_AUTO_COMPUTE_DEBOUNCE_MS);
  };

  return (
    <>
      <form className="sod29-calc2029-command" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="calculator-2029-input">שם, מילה או ביטוי</label>
        <div className="sod29-calc2029-input-row">
          <input
            ref={inputRef}
            id="calculator-2029-input"
            value={draft}
            onChange={(event) => handleDraftChange(event.target.value)}
            placeholder="שם, מילה או ביטוי"
            dir="auto"
            autoComplete="off"
            spellCheck="false"
            aria-describedby="calculator-2029-help"
            data-fast-core-local="true"
          />
        </div>
        <div className="sod29-calc2029-command-meta" id="calculator-2029-help">
          <span>התוצאות מתעדכנות אוטומטית</span>
          <span>AI ורזיאל רק בפעולה מפורשת</span>
        </div>
      </form>

      <div
        className={`sod29-calc2029-engine-status${profile.error ? " is-error" : ""}`}
        aria-live="polite"
        role={profile.error ? "alert" : undefined}
        data-engine-status={profile.error ? "error" : !(info.hebrewApplicable || info.englishApplicable) ? "idle" : profile.loading ? "verifying" : canonicalSettled ? "verified" : "instant"}
      >
        {profile.error
          ? String(profile.error?.message || "").includes("SHARED_RESULT_CANONICAL_MISMATCH")
            ? "הקישור המשותף לא תאם לתוצאה הקנונית הנוכחית ולכן לא הוצג כעובדה."
            : "לא ניתן לקבל כרגע את פרופיל השיטות."
          : !(info.hebrewApplicable || info.englishApplicable)
            ? ""
            : profile.loading
              ? "מאמת מול המנוע הקנוני…"
              : canonicalSettled
                ? "מאומת"
                : "מיידי"}
      </div>

      {clean(draft) && !info.hebrewApplicable && !info.englishApplicable ? (
        <div className="sod29-calc2029-handoff" role="status">
          <p>{info.notice}</p>
        </div>
      ) : info.notice ? <p className="sod29-calc2029-notice">{info.notice}</p> : null}

      <EnglishGematriaLane2029 expression={draft} canonicalRows={canonicalSettled ? profile.rows : []} />

      {methods.all.length ? (
        <section className="sod29-calc2029-results" aria-label="תוצאות גימטריה">
          <header>
            <div>
              <span>תוצאות</span>
              <strong>{clean(draft) || "הקלידו שם, מילה או ביטוי"}</strong>
            </div>
            <button
              type="button"
              className={!methods.rest.length ? "is-placeholder" : ""}
              onClick={() => methods.rest.length && setShowAll((value) => !value)}
              aria-expanded={methods.rest.length ? showAll : false}
              aria-hidden={!methods.rest.length}
              tabIndex={methods.rest.length ? 0 : -1}
            >
              {showAll && methods.rest.length ? "צמצם" : "כל השיטות"}
            </button>
          </header>

          <div className="sod29-calc2029-grid">
            {methods.core.map((method) => {
              const active = !method.previewOnly && method.methodKey === selectedKey;
              const unavailable = calculationAvailabilityLabel(method);
              return (
                <button
                  type="button"
                  key={method.methodKey}
                  className={`${active ? "is-active" : ""}${method.previewOnly ? " is-preview" : ""}`}
                  onClick={() => !method.previewOnly && onChooseMethod?.(method, draft)}
                  aria-pressed={active}
                  disabled={Boolean(method.previewOnly)}
                  data-preview-state={method.previewOnly ? "preview" : "verified"}
                >
                  <span>{method.label}</span>
                  <strong>{method.computedValue ?? "—"}</strong>
                  {method.previewOnly ? <small>מיידי</small> : unavailable ? <small>{unavailable}</small> : null}
                </button>
              );
            })}
          </div>

          {showAll ? (
            <div className="sod29-calc2029-all" aria-label="כל השיטות">
              {methods.rest.map((method) => {
                const active = !method.previewOnly && method.methodKey === selectedKey;
                const unavailable = calculationAvailabilityLabel(method);
                return (
                  <button
                    type="button"
                    key={method.methodKey}
                    className={`${active ? "is-active" : ""}${method.previewOnly ? " is-preview" : ""}`}
                    onClick={() => !method.previewOnly && onChooseMethod?.(method, draft)}
                    aria-pressed={active}
                    disabled={Boolean(method.previewOnly)}
                    data-preview-state={method.previewOnly ? "preview" : "verified"}
                  >
                    <span>{method.label}</span>
                    <strong>{method.computedValue ?? "—"}</strong>
                    {method.previewOnly ? <small>מיידי</small> : unavailable ? <small>{unavailable}</small> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
});

function CalculatorExperience() {
  const actionsLocked = publicLaunchActionsLocked(useAuth().isAdmin);
  const location = useLocation();
  const navigate = useNavigate();
  const research = useResearch();
  const shell = use2029Shell();
  const inputRef = useRef(null);
  const firstComputeRef = useRef(false);
  const restoredRef = useRef("");
  const computeRequestRef = useRef(0);
  const computeRef = useRef(null);
  const sharedState = useMemo(() => parseCalculatorShareState(location.search), [location.search]);
  const arrivalShareIdRef = useRef(sharedState.shareId || null);

  const [expression, setExpression] = useState(sharedState.expression || "");
  const [profile, setProfile] = useState({ loading: false, rows: [], error: null, expression: "" });
  const [selectedKey, setSelectedKey] = useState(null);
  const [fastResetToken, setFastResetToken] = useState(0);
  const [showCompare, setShowCompare] = useState(false);
  const [showOpening, setShowOpening] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [trace, setTrace] = useState({ loading: false, finding: null, error: null, key: null });
  const [shareId, setShareId] = useState(() => makeCalculatorShareId());
  const [shareDiscovery, setShareDiscovery] = useState(null);
  const [sharedRestored, setSharedRestored] = useState(false);

  useEffect(() => {
    emit("calculator_2029", "calculator_view", {
      props: {
        entry: sharedState.isShared ? "shared_result" : "direct",
        share_id: sharedState.shareId || null,
      },
    });
  }, []);

  const updateSelectionContext = useCallback((next, extraDimensions = {}) => {
    const context = buildCalculatorResearchContext(next, extraDimensions);
    if (context) research.updateResearchContext?.(context);
  }, [research]);

  const commitMethod = useCallback((method, phrase, reason = "manual") => {
    const next = buildCalculationSelection(phrase, method);
    if (!next) return null;
    setSelectedKey(method.methodKey);
    setTrace({ loading: false, finding: null, error: null, key: null });
    setShowOpening(false);
    setShareDiscovery(null);
    setShareId(makeCalculatorShareId());
    updateSelectionContext(next);
    emit("calculator_2029", "result_selected", {
      props: eventProps(next, { reason, share_id: arrivalShareIdRef.current }),
    });
    return next;
  }, [updateSelectionContext]);

  const compute = useCallback(async (raw, { restore = false, preferredMethodKey = null, expectedValue = null } = {}) => {
    const phrase = clean(raw);
    if (!phrase) return;
    const inputInfo = classifyCalculatorInput(phrase);
    const requestId = ++computeRequestRef.current;
    if (!inputInfo.hebrewApplicable && !inputInfo.englishApplicable) {
      // Neither supported alphabet applies: never present zeros as a verified result.
      setProfile({
        loading: false,
        rows: [],
        error: restore ? new Error("SHARED_RESULT_CANONICAL_MISMATCH") : null,
        expression: phrase,
      });
      setSelectedKey(null);
      setTrace({ loading: false, finding: null, error: null, key: null });
      setShowCompare(false);
      setShowOpening(false);
      setShareDiscovery(null);
      return;
    }
    setProfile({ loading: true, rows: [], error: null, expression: phrase });
    setSelectedKey(null);
    setTrace({ loading: false, finding: null, error: null, key: null });
    setShowCompare(false);
    setShowOpening(false);
    setShareDiscovery(null);
    try {
      const recordCompute = restore ? () => {} : startSiteActivity("compute", { section: "calculator" });
      const rows = await fetchNumberMethodProfile(phrase);
      if (requestId !== computeRequestRef.current) return;
      if (rows?.length) recordCompute();
      if (rows?.length && !restore) logSearch(phrase, regularValueOfRows(rows), "gematria");
      const list = filterProfileRowsForInput(Array.isArray(rows) ? rows : [], inputInfo);
      const preferred = preferredMethodKey
        ? list.find((row) => row.methodKey === preferredMethodKey)
        : null;
      if (restore && (!preferred || !isReportableValue(preferred.computedValue) || Number(preferred.computedValue) !== Number(expectedValue))) {
        throw new Error("SHARED_RESULT_CANONICAL_MISMATCH");
      }
      const method = preferred || list[0] || null;
      setProfile({ loading: false, rows: list, error: null, expression: phrase });
      if (method) commitMethod(method, phrase, restore ? "share_restore" : "compute_default");

      if (restore) {
        setSharedRestored(true);
        emit("calculator_2029", "shared_result_opened", {
          props: {
            expression: phrase,
            method: preferredMethodKey,
            value: expectedValue,
            share_id: sharedState.shareId,
          },
        });
      } else {
        if (!firstComputeRef.current) {
          firstComputeRef.current = true;
          emit("calculator_2029", "first_compute", {
            props: { expression_length: phrase.length, from_share: Boolean(arrivalShareIdRef.current) },
          });
        }
        if (arrivalShareIdRef.current) {
          emit("calculator_2029", "new_compute_from_share", {
            props: { share_id: arrivalShareIdRef.current, expression_length: phrase.length },
          });
        }
      }
    } catch (error) {
      if (requestId !== computeRequestRef.current) return;
      setProfile({ loading: false, rows: [], error, expression: phrase });
    }
  }, [commitMethod, sharedState.shareId]);

  useEffect(() => {
    computeRef.current = compute;
  }, [compute]);

  useEffect(() => {
    if (!sharedState.isShared) return;
    const key = [sharedState.expression, sharedState.methodKey, sharedState.resultValue, sharedState.shareId].join("::");
    if (restoredRef.current === key) return;
    restoredRef.current = key;
    setExpression(sharedState.expression);
    compute(sharedState.expression, {
      restore: true,
      preferredMethodKey: sharedState.methodKey,
      expectedValue: sharedState.resultValue,
    });
  }, [sharedState, compute]);

  const canonicalMethods = useMemo(() => splitCalculatorMethods(profile.rows), [profile.rows]);
  const selectedMethod = useMemo(() => (
    canonicalMethods.all.find((row) => row.methodKey === selectedKey) || null
  ), [canonicalMethods, selectedKey]);
  const selection = useMemo(() => (
    selectedMethod ? buildCalculationSelection(profile.expression, selectedMethod) : null
  ), [profile.expression, selectedMethod]);

  const beginFastTyping = useCallback(() => {
    computeRequestRef.current += 1;
    setProfile({ loading: false, rows: [], error: null, expression: "" });
    setSelectedKey(null);
    setTrace({ loading: false, finding: null, error: null, key: null });
    setShowCompare(false);
    setShowOpening(false);
    setShareDiscovery(null);
    setSharedRestored(false);
    if (location.search) navigate({ pathname: location.pathname, search: "", hash: location.hash }, { replace: true });
  }, [location.search, navigate]);

  const settleFastExpression = useCallback((raw) => {
    const phrase = clean(raw);
    setExpression(phrase);
    if (!phrase) return;
    computeRef.current?.(phrase);
  }, []);

  const chooseMethod = useCallback((method, phrase) => {
    if (method?.previewOnly) return;
    commitMethod(method, profile.expression || phrase || expression, "manual_method");
  }, [commitMethod, expression, profile.expression]);

  const loadTrace = async () => {
    if (!selection || selection.resultValue == null) return;
    const key = selection.expression + "::" + selection.methodKey;
    if (trace.key === key && (trace.finding || trace.error)) {
      setTrace({ loading: false, finding: null, error: null, key: null });
      return;
    }
    setTrace({ loading: true, finding: null, error: null, key });
    try {
      const finding = await fetchGematriaMethodTrace(selection.methodKey, selection.expression);
      setTrace({ loading: false, finding, error: null, key });
    } catch (error) {
      setTrace({ loading: false, finding: null, error, key });
    }
  };

  const openNumber = (expression = selection?.expression) => {
    const destination = buildCalculatorNumberNavigation({ ...selection, expression }, location, research.context);
    if (!destination) return;
    research.setResearchContext?.(destination.context);
    navigate(destination.href, { state: { sodResearchIntent: "continue" } });
  };

  // The hall opens and closes by its live switch.
  const hallClosed = PUBLIC_READING_RELEASE && !(shell.hallPublic || shell.hallAdmitted);
  const openHeichal = () => {
    if (hallClosed) return;
    if (!selection) return;
    updateSelectionContext(selection, { focusOrigin: "calculator-2029" });
    research.updateResearchContext?.({ lens: "heichal" });
    navigate(PUBLIC_READING_RELEASE ? "/heichal?lab=gematria" : "/heichal");
  };

  const openRaziel = () => {
    if (!selection || selection.resultValue == null) return;
    const numberCoreFocus = {
      kind: "method",
      root: selection.resultValue,
      expression: selection.expression,
      method: selection.methodKey,
      methodLabel: selection.methodLabel,
      resultValue: selection.resultValue,
    };
    updateSelectionContext(selection, { numberCoreFocus, razielMicroIntent: "explain_method" });
    emit("calculator_2029", "raziel_opened", {
      props: eventProps(selection, { share_id: arrivalShareIdRef.current }),
    });
    shell.openRaziel?.({ numberCoreFocus, razielMicroIntent: "explain_method" });
  };

  const shareUrl = useMemo(() => {
    if (!selection || selection.resultValue == null) return null;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://sod1820.co.il";
    return buildCalculatorShareUrl(selection, {
      discovery: shareDiscovery,
      shareId,
      baseUrl: origin + (import.meta.env?.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101" ? "/gematria" : "/2029/gematria/viral"),
    });
  }, [selection, shareDiscovery, shareId]);

  const handleLensProjection = useCallback((data) => {
    if (!selection) return;
    if (sharedState.discoveryPhrase) {
      const exact = (Array.isArray(data?.items) ? data.items : []).find((item) => (
        clean(item?.phrase) === sharedState.discoveryPhrase
        && Number(item?.value) === Number(selection.resultValue)
        && item?.relation?.status !== "dependent"
      ));
      if (exact) {
        setShareDiscovery({ phrase: clean(exact.phrase), value: Number(exact.value) });
        return;
      }
    }
    setShareDiscovery(pickVerifiedShareDiscovery(data, selection));
  }, [selection, sharedState.discoveryPhrase]);

  const startOwnCompute = () => {
    computeRequestRef.current += 1;
    setExpression("");
    setFastResetToken((value) => value + 1);
    setProfile({ loading: false, rows: [], error: null, expression: "" });
    setSelectedKey(null);
    setTrace({ loading: false, finding: null, error: null, key: null });
    setShowCompare(false);
    setShowOpening(false);
    setSharedRestored(false);
    if (location.search) navigate({ pathname: location.pathname, search: "", hash: location.hash }, { replace: true });
    requestAnimationFrame(() => inputRef.current?.focus?.());
  };

  return (
    <section className="sod29-calc2029" data-experience-surface="calculator-2029">
      {sharedRestored && selection ? (
        <section className="sod29-calc2029-shared" aria-label="תוצאה משותפת">
          <span>מישהו שיתף איתך גילוי</span>
          <strong><GemEquation2029 phrase={selection.expression} value={selection.resultValue} method={selection.methodKey ?? null} /></strong>
          <small>{selection.methodLabel}</small>
          {shareDiscovery ? <p><GemEquation2029 phrase={shareDiscovery.phrase} value={shareDiscovery.value} /> · קשר מספרי מאומת, לא הוכחה למשמעות.</p> : null}
          <button type="button" onClick={startOwnCompute}>מה מסתתר בשם שלך?</button>
        </section>
      ) : null}

      <CalculatorFastCore2029
        seedExpression={expression}
        resetToken={fastResetToken}
        inputRef={inputRef}
        profile={profile}
        selectedKey={selectedKey}
        onTypingStart={beginFastTyping}
        onSettleExpression={settleFastExpression}
        onChooseMethod={chooseMethod}
      />

      {selection ? (
        <section className="sod29-calc2029-inspector" data-calculation-selection={selection.methodKey}>
          <header>
            <div>
              <span>הגילוי שלך</span>
              <strong>{selection.expression} · {selection.methodLabel}</strong>
              <small>{selection.resultValue != null ? "= " + selection.resultValue : calculationAvailabilityLabel(selectedMethod)}</small>
            </div>
            <div className="sod29-calc2029-selection-value">{selection.resultValue ?? "—"}</div>
          </header>

          <div className="sod29-calc2029-actions">
            <button type="button" onClick={loadTrace} disabled={selection.resultValue == null}>
              {trace.finding ? "סגור חישוב" : trace.loading ? "טוען…" : "איך מחשבים?"}
            </button>
            <button type="button" onClick={() => openNumber()} disabled={selection.resultValue == null}>פתח דף מספר</button>
            <button type="button" className="is-raziel" disabled={actionsLocked || selection.resultValue == null} onClick={openRaziel}>
              ✦ רזיאל · תסביר לי
            </button>
            <Link
              className="is-pro"
              to={"/2029/calculator?q=" + encodeURIComponent(selection.expression) + "&m=" + encodeURIComponent(selection.methodKey)}
            >
              המשך במחשבון המקצועי ←
            </Link>
            <button type="button" onClick={() => setShowMore((value) => !value)} aria-expanded={showMore}>
              {showMore ? "פחות כלים" : "עוד כלים"}
            </button>
          </div>

          {showMore ? (
            <div className="sod29-calc2029-actions is-more">
              <Link to={"/beit-midrash/" + encodeURIComponent(selection.methodKey)}>למד את השיטה</Link>
              <button type="button" disabled={actionsLocked || hallClosed} title={hallClosed ? "ההיכל סגור כרגע" : undefined} onClick={openHeichal}>{PUBLIC_READING_RELEASE ? "מעבדת האותיות בהיכל" : "חקור בהיכל"}</button>
              <button type="button" onClick={() => setShowCompare((value) => !value)} aria-expanded={showCompare}>
                {showCompare ? "סגור השוואה" : "השווה"}
              </button>
              <button type="button" onClick={() => setShowOpening((value) => !value)} aria-expanded={showOpening}>
                {showOpening ? "סגור פתיחה" : "ראה פתיחה"}
              </button>
            </div>
          ) : null}

          {trace.error ? <div className="sod29-calc2029-trace is-error">הסבר החישוב לא זמין כרגע לשילוב הזה.</div> : null}
          {trace.finding ? (
            <div className="sod29-calc2029-trace">
              <div>
                <span>חישוב קנוני · {selection.methodLabel}</span>
                <strong><GemExpression2029 phrase={selection.expression} value={selection.resultValue} method={selection.methodKey ?? null} /> → <GemValue2029 value={selection.resultValue} phrase={selection.expression} method={selection.methodKey ?? null} /></strong>
              </div>
              <StageOperandContext.Provider value={stageOperandFor2029(selection.expression)}><Suspense fallback={null}><SpatialMethodStage2029 expression={selection.expression} methodKey={selection.methodKey}
                trace={trace.finding?.projection?.dimensions?.trace || null} expectedValue={selection.resultValue ?? null} depth="S2" loading={trace.loading === true} /></Suspense></StageOperandContext.Provider>
            </div>
          ) : null}

          {showCompare ? <CalculatorCompare2029 selectionA={selection} onClose={() => setShowCompare(false)} /> : null}

          <CalculatorOpening2029
            selection={selection}
            open={showOpening}
            onClose={() => setShowOpening(false)}
          />

          <MethodLens2029
            selection={selection}
            autoOpen={sharedState.isShared}
            onOpened={() => emit("calculator_2029", "method_opened", { props: eventProps(selection) })}
            onProjection={handleLensProjection}
            onOpenExpression={(item) => { if (item?.phrase) openNumber(item.phrase); }}
          />

          {shareUrl ? (
            <section className="sod29-calc2029-share" aria-label="שיתוף התוצאה" data-share-url={shareUrl}>
              <div>
                <span>שתף את הגילוי</span>
                <strong><GemEquation2029 phrase={selection.expression} value={selection.resultValue} method={selection.methodKey ?? null} /></strong>
                <small>{selection.methodLabel}{shareDiscovery ? " · " + shareDiscovery.phrase + " = " + shareDiscovery.value : ""}</small>
              </div>
              <ShareActions
                type="gematria_result"
                url={shareUrl}
                title={findingShareMessage({ kind: "calc", expression: selection.expression, value: selection.resultValue, method: selection.methodLabel })}
                image={findingCardUrl({ kind: "calc", expression: selection.expression, value: selection.resultValue, method: selection.methodLabel })}
                channels={["native", "whatsapp", "telegram", "copy"]}
                force
                onShare={(channel) => emit("calculator_2029", "share_created", {
                  props: eventProps(selection, { share_id: shareId, channel, has_discovery: Boolean(shareDiscovery) }),
                })}
              />
              {/* What goes out (ZURIEL 18.11.2026): exactly the expression, the method and the result shown here, with a link that opens them. */}
              <p className="sod29-calc-share-sent" data-share-disclosure="calculator">יישלח: הביטוי, השיטה והתוצאה שמוצגים כאן, וקישור שפותח אותם. {FINDING_NOT_SENT}</p>
            </section>
          ) : null}
        </section>
      ) : null}
    </section>
  );
}

function CalculatorBody() {
  return (
    <Sod2029Shell
      wide
      surface="number"
      calmBottomChrome
      orientationCopy={{ label: "מה אני רואה במחשבון?", body: "הקלידו שם, מילה או ביטוי ובדקו את ערכו בגימטריה. בחרו שיטה כדי לראות את הצעדים שלה, ובלשונית למד תמצאו הדרכה עם הביטוי שהקלדתם." }}
      symbol={<NavigationIcon2029 name="calculator" />}
      eyebrow="גימטריה · חישוב מיידי"
      title="מה מסתתר בשם שלך?"
      description="הקלידו שם בעברית וגלו מה מסתתר בו. אפשר לשתף בקישור, ולהמשיך לעומק במחשבון המקצועי."
    >
      <SectionPulseSlot2029 weekly section="calculator" />
      <CalculatorExperience />
    </Sod2029Shell>
  );
}

export default function Calculator2029Page() {
  useEffect(() => {
    applySeo({
      title: CALCULATOR_PRO_SEO.title,
      description: CALCULATOR_PRO_SEO.description,
      path: PUBLIC_READING_RELEASE ? "/gematria" : "/2029/gematria/viral",
      noindex: true,
    });
  }, []);

  return <CalculatorBody />;
}
