import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, Navigate, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import RoyalPulseSlot2029 from "../components/pulse2029/RoyalPulseSlot2029.jsx";
import ShareActions from "../components/ShareActions.jsx";
import { FINDING_NOT_SENT, findingCardUrl, findingShareMessage } from "../lib/share.js";
import MethodLens2029 from "../components/gematria2029/MethodLens2029.jsx";
import CalculatorEqualsPreview2029 from "../components/gematria2029/CalculatorEqualsPreview2029.jsx";
import CalculatorWordsBar2029 from "../components/gematria2029/CalculatorWordsBar2029.jsx";
import CalculatorOpening2029 from "../components/gematria2029/CalculatorOpening2029.jsx";
import CalculatorDuo2029 from "../components/gematria2029/CalculatorDuo2029.jsx";
import CalculatorLedgerCard2029 from "../components/gematria2029/CalculatorLedgerCard2029.jsx";
import CalculationButton2029, { useGridColumns2029, useOneOpenCalculation2029 } from "../components/gematria2029/CalculationButton2029.jsx";
import ElsOperationMeter2029 from "../components/experience2029/ElsOperationMeter2029.jsx";
import { lastIndexOfGridRow, tileHasCalculation } from "../lib/research/calculationStageModel2029.js";
import { emit } from "../lib/events.js";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { useCalculatorRow, useMethodLedger } from "../lib/research/useCalculatorRow.js";
import { buildGematriaPresentationModel } from "../lib/presentation/gematriaPresentation.js";
import { numberExpressionFocusHref } from "../lib/research/numberExpressionFocus.js";
import { CALCULATOR_INPUT_KIND, isEnglishMethodKey, isReportableValue } from "../lib/research/calculator2029Input.js";
import {
  buildCalculationSelection,
  buildCalculatorResearchContext,
  buildCalculatorNumberNavigation,
  calculationAvailabilityLabel,
} from "../lib/research/calculator2029Model.js";
import { buildCalculatorShareUrl, makeCalculatorShareId, calculatorEntryParams } from "../lib/research/calculator2029Viral.js";
import { publicLaunchActionsLocked } from "../lib/publicLaunch2029.js";
import { GADOL_BASE, hasSofiot } from "../lib/research/gematriaCalculationContract.js";
import { buildCalculator2029FastPreview } from "../lib/research/calculator2029FastPreview.js";
import { emptyTrail, bottomTrailOf, decodingSubjectNote, recordContinuation, recordExpression, recordMethodOpened, recordProduct, restoreStep, returnToPrevious, trailDimensions } from "../lib/research/calculatorResearchTrail2029.js";
import { clearTrailRequest, getTrailRequest, getTrailSnapshot, resetTrailStore, setTrailSnapshot, subscribeTrail } from "../lib/research/calculatorTrailStore2029.js";
import { applySeo } from "../lib/seo.js";
import { CALCULATOR_PRO_SEO } from "../lib/research/calculatorProSeo2029.js";
import "../components/experience2029/royal2029.css";
import "./calculatorPro2029.css";
import "./calculatorRevelation2029.css";
// Name analysis (character & destiny) is a capability of the Pro calculator, loaded on demand (Speed Law): never a static import.
const CalculatorNameAnalysis2029 = React.lazy(() => import("../components/gematria2029/CalculatorNameAnalysis2029.jsx"));
// The calculation stage (ZURIEL 8.12.2026, task 337) is a host around the one canonical SpatialMethodStage2029 and is requested only when a "חישוב" button is pressed (Speed Law): never a static import.
const CalculationStageHost2029 = React.lazy(() => import("../components/gematria2029/CalculationStageHost2029.jsx"));
// Direct decoding: one panel, loaded only where it is shown (the stage's research tab, or the single card under the inspector when no stage is open).
const DirectDecoding2029 = React.lazy(() => import("../components/gematria2029/DirectDecoding2029.jsx"));

const clean = (value) => value == null ? "" : String(value).trim();
const fmt = (value) => Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-US") : "—";
const EXAMPLES = Object.freeze(["אהבה", "משיח", "David"]);
const CORE_FAMILY_KEY = "base";
const CALC_STAGE_ID = "calcpro-calculation-stage";
// Methods this calculator does not show (ZURIEL 21.11.2026: "סידורי"). The engine and the registry keep them; a link that names one opens on
// the default method instead (the existing fallback when a method is not among the rows).
const HIDDEN_METHOD_KEYS = new Set(["סידורי"]);
// Reuse the existing idle preview. These zeros are display placeholders, never
// a canonical selection, an empty-expression calculation or a Number0 link.
const EMPTY_METHOD_ROWS = Object.freeze(buildCalculator2029FastPreview("").methods.map(method => ({
  ...method, label: method.displayLabel, category: "base",
})));
const EXCEPTIONAL_STATE_HE = Object.freeze({
  composite: "מורכב",
  derived: "נגזר",
  equivalent: "שקול",
  contextual: "הקשרי",
  candidate: "מועמד",
  unverified: "לא נבדק",
  mismatch: "אי־התאמה",
  unavailable: "לא זמין",
});

// Presentation copy only: the calculator reuses the "number" entry surface for dock/feature/telemetry
// behaviour, but must not tell the visitor they are looking at a Number page.
const CALCULATOR_ORIENTATION_COPY = Object.freeze({
  label: "מה אני רואה במחשבון?",
  body: "הקלידו שם, מילה או ביטוי: כל שיטה מציגה ערך משלה. בחרו שיטה כדי לראות את הצעדים שלה; בלשונית למד תמצאו הדרכה עם הביטוי שהקלדתם.",
});

const MethodTile = React.memo(function MethodTile({ method, active, sameCount, onChoose, equivalentTo = null, href = null, onOpen = null, idle = false, calculation = null }) {
  const unavailable = calculationAvailabilityLabel(method);
  const note = idle ? null : equivalentTo ? `≡ זהה ל${equivalentTo}` : method.previewOnly
    ? (method.pendingNote || "מיידי")
    : (EXCEPTIONAL_STATE_HE[method.exceptionalState] || unavailable || null);
  // The tile's third line is reserved for material states only (derived / equivalent / composite / contextual /
  // unavailable …) and the locked "≡ identical to base" note. "Same value in other methods" is no longer
  // spelled out per tile (it carried no information a reader could act on).
  const tileClass = `sod29-calcpro-tile${active ? " is-active" : ""}${sameCount > 0 ? " is-same" : ""}${method.previewOnly ? " is-preview" : ""}${equivalentTo ? " is-equivalent" : ""}${idle ? " is-idle" : ""}`;
  const inner = (
    <>
      <span>{method.publicLabel || method.label}</span>
      <strong>{method.computedValue == null ? "—" : fmt(method.computedValue)}{href && !idle ? <i className="sod29-calcpro-linkarrow" aria-hidden="true">↗</i> : null}</strong>
      <small>{note || " "}</small>
    </>
  );
  if (href && !idle) {
    const link = (
      <Link to={href} className={tileClass} state={{ sodResearchIntent: "continue" }} aria-current={active ? "true" : undefined} data-method={method.methodKey} data-preview-state="verified" onClick={(event) => onOpen?.(method, event)}>
        {inner}
      </Link>
    );
    // "חישוב" is a SIBLING of the link, never inside it: pressing the tile still opens the Number page with the exact expression and method; pressing the button opens the stage below the row.
    return calculation ? (
      <div className="sod29-calcpro-tilewrap has-calc" data-calculation-open={calculation.open ? "true" : undefined}>
        {link}
        <CalculationButton2029 methodKey={method.methodKey} methodLabel={method.publicLabel || method.label} open={calculation.open} controlsId={calculation.controlsId} onToggle={calculation.onToggle} />
      </div>
    ) : link;
  }
  return (
    <button
      type="button"
      className={tileClass}
      onClick={() => onChoose(method)}
      aria-pressed={active}
      disabled={idle || method.previewOnly && method.language !== "en"}
      data-method={method.methodKey}
      data-preview-state={idle ? "empty" : method.previewOnly ? "preview" : "verified"}
    >
      {inner}
    </button>
  );
});

function LetterStrip({ ledgerState }) {
  const steps = ledgerState?.ledger?.steps || [];
  return (
    <div className="sod29-calcpro-letters" aria-label="ערכי האותיות מהמנוע" data-loading={ledgerState?.loading ? "true" : "false"}>
      {steps.map((step, index) => (
        <div className="sod29-calcpro-letter" key={step.token + ":" + index}>
          <b>{step.token}</b>
          <i>{step.value}</i>
        </div>
      ))}
    </div>
  );
}

function MethodBars({ groups, selectedKey, activeValue, onChoose }) {
  const rows = groups.flatMap((group) => group.methods.map((method) => ({ ...method, family: group.label })));
  const max = rows.reduce((top, method) => Math.max(top, Number(method.computedValue) || 0), 1);
  const scale = (value) => Math.max(4, (Math.log10(Math.max(1, Number(value))) / Math.log10(Math.max(10, max))) * 100);
  let lastFamily = "";
  return (
    <div className="sod29-calcpro-bars" aria-label="כל השיטות בסולם לוגריתמי">
      <header><b>כל השיטות · סולם לוגריתמי</b><small>אותו ערך מודגש</small></header>
      {rows.map((method) => {
        const heading = method.family !== lastFamily ? method.family : null;
        lastFamily = method.family;
        const same = Number(method.computedValue) === Number(activeValue) && method.methodKey !== selectedKey;
        return (
          <React.Fragment key={method.methodKey}>
            {heading ? <h4>{heading}</h4> : null}
            <button
              type="button"
              className={`sod29-calcpro-bar${method.methodKey === selectedKey ? " is-active" : ""}${same ? " is-same" : ""}`}
              onClick={() => onChoose(method)}
              disabled={method.previewOnly}
            >
              <span>{method.publicLabel || method.label}</span>
              <i aria-hidden="true"><u style={{ width: scale(method.computedValue) + "%" }} /></i>
              <b>{method.computedValue == null ? "—" : fmt(method.computedValue)}</b>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function MethodRail({ groups, englishRows, selectedKey, activeValue, onChoose }) {
  return (
    <aside className="sod29-calcpro-rail" aria-label="רשימת השיטות">
      {groups.map((group) => (
        <div key={group.key}>
          <h4>{group.label} · {group.methods.length}</h4>
          {group.methods.map((method) => {
            const same = Number(method.computedValue) === Number(activeValue) && method.methodKey !== selectedKey;
            return (
              <button
                type="button"
                key={method.methodKey}
                className={`sod29-calcpro-li${method.methodKey === selectedKey ? " is-active" : ""}${same ? " is-same" : ""}`}
                onClick={() => onChoose(method)}
                disabled={method.previewOnly}
              >
                <span>{method.publicLabel || method.label}</span>
                <b>{method.computedValue == null ? "—" : fmt(method.computedValue)}</b>
              </button>
            );
          })}
        </div>
      ))}
      {englishRows.length ? (
        <div>
          <h4>אנגלית · תצוגה מיידית</h4>
          {englishRows.map((method) => (
            <button
              type="button"
              key={method.methodKey}
              className={`sod29-calcpro-li is-preview${method.methodKey === selectedKey ? " is-active" : ""}`}
              onClick={() => onChoose(method)}
            >
              <span>{method.label}</span>
              <b>{fmt(method.computedValue)}</b>
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}

function useIsDesktop(minWidth = 1100) {
  const query = `(min-width: ${minWidth}px)`;
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const handler = (event) => setMatches(event.matches);
    setMatches(media.matches);
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [query]);
  return matches;
}

function ProExperience() {
  const actionsLocked = publicLaunchActionsLocked(useAuth().isAdmin);
  const navigate = useNavigate();
  const research = useResearch();
  const shell = use2029Shell();
  const [params] = useSearchParams();
  const location = useLocation();
  const seedExpression = clean(calculatorEntryParams(params.toString()).get("q"));
  const seedMethod = clean(params.get("m"));
  const inputRef = useRef(null);
  const row = useCalculatorRow(seedExpression);
  const { info } = row;
  const emptyInput = !info.expression;
  const displayHebrewRows = useMemo(() => (emptyInput ? EMPTY_METHOD_ROWS : row.hebrewRows).filter((method) => !HIDDEN_METHOD_KEYS.has(method.methodKey)), [emptyInput, row.hebrewRows]);

  const [selectedKey, setSelectedKey] = useState(seedMethod || null);
  // Default view is "classic" (Human-Gate decision): every method in one flat grid right after the input.
  // "tiles" = grouped by family (previous default, D4); "ledger" = letter ledger. Old ?tab=ledger links keep working.
  const [view, setView] = useState(() => {
    const tab = params.get("tab");
    return tab === "ledger" ? "ledger" : tab === "tiles" ? "tiles" : "classic";
  });
  const [showAllFamilies, setShowAllFamilies] = useState(false);
  const desktop = useIsDesktop();
  const [wideRequested, setWide] = useState(params.get("view") === "wide");
  const wide = wideRequested && desktop && !emptyInput;
  const [showOpening, setShowOpening] = useState(false);
  const [shareId, setShareId] = useState(() => makeCalculatorShareId());
  const [shareDiscovery, setShareDiscovery] = useState(null);
  // One calculation stage open at a time; typing a new expression closes it. The grid element is held in state so its column count is measured once the results mount.
  const calc = useOneOpenCalculation2029(info.expression);
  const [gridEl, setGridEl] = useState(null);
  const gridColumns = useGridColumns2029(gridEl);
  // The research path of this session (ZURIEL 10.12.2026): the pure model in calculatorResearchTrail2029.js, held by one tiny store so the canonical "כאן" panel can read it.
  // `continuingRef` marks an expression the reader CONTINUED to from a product, so the path keeps growing instead of starting over; `reopenRef` re-opens a method after a return.
  const trail = useSyncExternalStore(subscribeTrail, getTrailSnapshot, getTrailSnapshot);
  const continuingRef = useRef("");
  const reopenRef = useRef(null);
  useEffect(() => { resetTrailStore(); return () => resetTrailStore(); }, []);

  useEffect(() => {
    emit("calculator_2029", "calculator_view", { props: { surface: "professional", entry: seedExpression ? "handoff" : "direct" } });
  }, []);

  const allMethods = useMemo(() => [...displayHebrewRows, ...row.englishRows], [displayHebrewRows, row.englishRows]);
  const methodByKey = useMemo(() => new Map(allMethods.map((method) => [method.methodKey, method])), [allMethods]);
  const reportableRows = useMemo(
    () => allMethods.filter((method) => !method.previewOnly && isReportableValue(method.computedValue)),
    [allMethods],
  );

  // Method choice survives typing a new expression; otherwise default to רגיל once the engine settles.
  useEffect(() => {
    if (!row.canonicalSettled && !row.englishRows.length) return;
    if (selectedKey && methodByKey.has(selectedKey)) return;
    const fallback = methodByKey.get("רגיל") || reportableRows[0] || row.englishRows[0] || null;
    setSelectedKey(fallback ? fallback.methodKey : null);
  }, [row.canonicalSettled, row.englishRows, methodByKey, reportableRows, selectedKey]);

  const selectedMethod = !emptyInput && selectedKey ? methodByKey.get(selectedKey) || null : null;
  const canonicalSelection = selectedMethod && !selectedMethod.previewOnly && row.canonicalSettled
    ? buildCalculationSelection(row.profile.expression, selectedMethod)
    : null;
  const ledgerState = useMethodLedger(canonicalSelection);

  const presentation = useMemo(() => buildGematriaPresentationModel({
    expression: info.expression,
    methodProfile: displayHebrewRows,
    activeMethodKey: selectedMethod && !isEnglishMethodKey(selectedMethod.methodKey) ? selectedMethod.methodKey : null,
  }), [info.expression, displayHebrewRows, selectedMethod]);

  const activeValue = selectedMethod?.computedValue ?? null;
  const activeNumber = Number(activeValue);

  const valueCounts = useMemo(() => {
    const counts = new Map();
    for (const method of allMethods) {
      if (method.previewOnly || !isReportableValue(method.computedValue)) continue;
      const key = Number(method.computedValue);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [allMethods]);

  const familyGroups = useMemo(() => presentation.familyGroups.map((group) => ({
    key: group.key,
    label: group.label,
    methods: group.methods.map((modelMethod) => {
      const source = methodByKey.get(modelMethod.methodKey) || {};
      return {
        ...source,
        methodKey: modelMethod.methodKey,
        publicLabel: modelMethod.publicLabel,
        exceptionalState: modelMethod.exceptionalState,
        computedValue: modelMethod.value ?? source.computedValue ?? null,
      };
    }),
  })), [presentation, methodByKey]);

  const compositeRows = useMemo(
    () => row.hebrewRows.filter((method) => method.category === "composite" && isReportableValue(method.computedValue)),
    [row.hebrewRows],
  );

  const sameValueMethods = useMemo(() => {
    if (!isReportableValue(activeNumber)) return [];
    return allMethods.filter((method) => (
      method.methodKey !== selectedKey && !method.previewOnly && Number(method.computedValue) === activeNumber
    ));
  }, [allMethods, selectedKey, activeNumber]);

  useEffect(() => {
    setShareId(makeCalculatorShareId());
    setShareDiscovery(null);
    setShowOpening(false);
    if (canonicalSelection) {
      const continuing = Boolean(continuingRef.current) && clean(canonicalSelection.expression) === continuingRef.current;
      if (continuing) continuingRef.current = "";
      setTrailSnapshot((current) => recordExpression(current, { expression: canonicalSelection.expression, value: canonicalSelection.resultValue, methodKey: canonicalSelection.methodKey, methodLabel: canonicalSelection.methodLabel, continuing }));
      research.updateResearchContext?.(buildCalculatorResearchContext(canonicalSelection, { surface: "calculator-pro-2029" }));
      emit("calculator_2029", "result_selected", {
        props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey, value: canonicalSelection.resultValue },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canonicalSelection?.expression, canonicalSelection?.methodKey, canonicalSelection?.resultValue]);

  // Deep link: expression + method + mode survive reload without serializing the UI tree.
  // Only the settled expression is written, so typing never churns the router.
  const urlExpression = clean(row.profile.expression) || (info.expression === seedExpression ? seedExpression : "");
  useEffect(() => {
    const next = calculatorEntryParams(params.toString());
    for (const key of ["q", "m", "tab", "mode", "view", "w", "calc", "n"]) next.delete(key);
    if (urlExpression) next.set("q", urlExpression);
    if (canonicalSelection?.methodKey) next.set("m", canonicalSelection.methodKey);
    else if (selectedKey && isEnglishMethodKey(selectedKey)) next.set("m", selectedKey);
    if (view !== "classic") next.set("tab", view);
    if (wideRequested) next.set("view", "wide");
    if (next.toString() !== params.toString()) navigate({ pathname: location.pathname, search: next.toString() ? `?${next}` : "", hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlExpression, canonicalSelection?.methodKey, selectedKey, view, wideRequested]);

  const chooseMethod = useCallback((method) => setSelectedKey(method.methodKey), []);
  const fillExample = (text) => {
    row.setDraft(text);
    requestAnimationFrame(() => inputRef.current?.focus?.());
  };

  const shareUrl = useMemo(() => {
    if (!canonicalSelection) return null;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://sod1820.co.il";
    return buildCalculatorShareUrl(canonicalSelection, { discovery: shareDiscovery, shareId, baseUrl: origin + (import.meta.env?.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101" ? "/gematria" : "/2029/gematria/viral") });
  }, [canonicalSelection, shareDiscovery, shareId]);

  const openNumber = (expression = canonicalSelection?.expression) => {
    const destination = buildCalculatorNumberNavigation({ ...canonicalSelection, expression }, location, research.context);
    if (!destination) return;
    research.setResearchContext?.(destination.context);
    navigate(destination.href, { state: { sodResearchIntent: "continue" } });
  };

  const openHeichal = () => {
    if (PUBLIC_READING_RELEASE) return;
    if (!canonicalSelection) return;
    research.updateResearchContext?.(buildCalculatorResearchContext(canonicalSelection, { focusOrigin: "calculator-pro-2029" }));
    research.updateResearchContext?.({ lens: "heichal" });
    navigate("/heichal");
  };

  const openRaziel = () => {
    if (!canonicalSelection || canonicalSelection.resultValue == null) return;
    const numberCoreFocus = {
      kind: "method",
      root: canonicalSelection.resultValue,
      expression: canonicalSelection.expression,
      method: canonicalSelection.methodKey,
      methodLabel: canonicalSelection.methodLabel,
      resultValue: canonicalSelection.resultValue,
    };
    // Raziel continues the SAME research: the original expression, the methods opened, the products and the path travel as primitives in the research context.
    research.updateResearchContext?.(buildCalculatorResearchContext(canonicalSelection, { numberCoreFocus, razielMicroIntent: "explain_method", ...trailDimensions(getTrailSnapshot()) }));
    emit("calculator_2029", "raziel_opened", { props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey } });
    shell.openRaziel?.({ numberCoreFocus, razielMicroIntent: "explain_method" });
  };

  const openExpression = (item) => {
    if (item?.phrase) openNumber(item.phrase);
  };

  // ONE way to carry a calculation to the Number page by a link (the tile and the end of a calculation stage): the exact expression and method travel, the way back is saved.
  const rememberNumberDestination = useCallback((method, kind = null) => {
    const destination = buildCalculatorNumberNavigation(buildCalculationSelection(info.expression, method), location, research.context);
    if (destination) research.setResearchContext?.(destination.context);
    emit("calculator_2029", "classic_tile_opened", { props: { surface: "professional", method: method.methodKey, ...(kind ? { kind } : null) } });
  }, [info.expression, location, research]);

  const isPlainClick = (event) => !(event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

  // The five capabilities are separate and each keeps its owner; the stage only HANDS OVER to them through the same handlers the inspector uses (no second implementation).
  const focusSection = useCallback((id) => {
    requestAnimationFrame(() => {
      const el = typeof document !== "undefined" ? document.getElementById(id) : null;
      if (!el) return;
      el.scrollIntoView?.({ block: "center" });
      el.focus?.({ preventScroll: true });
    });
  }, []);
  const toggleOpening = () => setShowOpening((value) => !value);
  const [moreOpen, setMoreOpen] = useState(false);
  const researchActions = {
    opening: { onClick: () => { setShowOpening(true); focusSection("calcpro-inspector"); } },
    lens: { onClick: () => { setMoreOpen(true); focusSection("calcpro-lens"); } },
    direct: { onClick: () => focusSection("calcpro-direct"), disabled: actionsLocked },
    raziel: { onClick: openRaziel, disabled: actionsLocked },
  };
  const researchExtras = canonicalSelection ? [
    { key: "heichal", title: "היכל המחקר", hint: "המשך המחקר בהיכל עם אותה בחירה.", label: PUBLIC_READING_RELEASE ? "בעתיד" : "חקור בהיכל", onClick: openHeichal, disabled: actionsLocked || PUBLIC_READING_RELEASE },
  ] : [];

  const toggleCalculation = useCallback((methodKey, event) => {
    const opening = calc.openKey !== methodKey;
    calc.toggle(methodKey, event);
    // The stage and the inspector speak about the same method: opening a stage selects it (the other views choose a method the same way).
    if (opening) setSelectedKey(methodKey);
  }, [calc]);

  // ---- The actions of an opened method detail (ZURIEL 10.12.2026, binding acceptance clause) ----
  // Move a product to the input line and continue; return to the previous calculation; go back to any step of the path; continue with the other methods. Every one uses the page's
  // own handlers (the input draft, the method selection, the stage toggle): no second calculation, no second navigation.
  const openStage = useCallback((methodKey) => {
    if (!methodKey || calc.openKey === methodKey) return;
    toggleCalculation(methodKey);
  }, [calc.openKey, toggleCalculation]);
  const restoreSelection = useCallback((selection) => {
    const expression = clean(selection?.expression);
    if (!expression) return;
    const methodKey = clean(selection?.methodKey);
    if (expression !== clean(info.expression)) {
      reopenRef.current = methodKey ? { expression, methodKey } : null;
      row.setDraft(expression);
    } else if (methodKey && methodByKey.has(methodKey)) {
      setSelectedKey(methodKey);
      if (tileHasCalculation(methodByKey.get(methodKey))) openStage(methodKey);
    }
    requestAnimationFrame(() => { inputRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" }); });
  }, [info.expression, methodByKey, row, openStage]);
  useEffect(() => {
    const want = reopenRef.current;
    if (!want || !row.canonicalSettled || clean(row.profile.expression) !== want.expression) return;
    reopenRef.current = null;
    if (!methodByKey.has(want.methodKey)) return;
    setSelectedKey(want.methodKey);
    if (tileHasCalculation(methodByKey.get(want.methodKey))) openStage(want.methodKey);
  }, [row.canonicalSettled, row.profile.expression, methodByKey, openStage]);
  const transferToInput = useCallback((move) => {
    const text = clean(move?.text);
    if (!text) return;
    continuingRef.current = text;
    setTrailSnapshot((current) => recordContinuation(current, {
      fromExpression: move.fromExpression, fromMethodKey: move.fromMethodKey, fromMethodLabel: move.fromMethodLabel, fromValue: move.fromValue,
      text, methodKey: move.methodKey, methodLabel: move.fromMethodLabel, sourceValue: move.sourceValue,
    }));
    row.setDraft(text);
    emit("calculator_2029", "product_transferred", { props: { surface: "professional", method: move.methodKey || "", kind: move.sourceKind || "text" } });
    requestAnimationFrame(() => { inputRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" }); inputRef.current?.focus?.({ preventScroll: true }); });
  }, [row]);
  const returnToPreviousCalculation = useCallback(() => {
    const back = returnToPrevious(getTrailSnapshot());
    if (!back) return;
    setTrailSnapshot(back.trail);
    emit("calculator_2029", "product_return", { props: { surface: "professional", method: back.restore.methodKey || "" } });
    restoreSelection(back.restore);
  }, [restoreSelection]);
  const continueWithOtherMethods = useCallback(() => {
    requestAnimationFrame(() => {
      const next = typeof document !== "undefined" ? document.querySelector(".sod29-calcpro-grid.is-classic .sod29-calc-btn:not(.is-open), .sod29-calcpro-grid .sod29-calcpro-tile") : null;
      next?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      next?.focus?.({ preventScroll: true });
    });
  }, []);
  const previousCalculation = trail.returnStack.length ? trail.returnStack[trail.returnStack.length - 1] : null;
  const productActions = useMemo(() => ({
    previous: previousCalculation ? { label: [previousCalculation.expression, previousCalculation.methodLabel, previousCalculation.value != null ? fmt(previousCalculation.value) : ""].filter(Boolean).join(" · ") } : null,
    onTransfer: transferToInput,
    onReturn: returnToPreviousCalculation,
    onContinueOthers: continueWithOtherMethods,
    onProduct: (product) => setTrailSnapshot((current) => recordProduct(current, product)),
  }), [previousCalculation, transferToInput, returnToPreviousCalculation, continueWithOtherMethods]);
  const subjectNote = useMemo(() => decodingSubjectNote({ expression: canonicalSelection?.expression, trail }), [canonicalSelection?.expression, trail]);
  // The canonical "כאן" panel asks THIS page to restore a step, return, or hand the path to Raziel.
  const trailRequest = useSyncExternalStore(subscribeTrail, getTrailRequest, getTrailRequest);
  useEffect(() => {
    if (!trailRequest) return;
    const { action, stepId, nonce } = trailRequest;
    clearTrailRequest(nonce);
    if (action === "return") { returnToPreviousCalculation(); return; }
    if (action === "raziel") { openRaziel(); return; }
    if (action === "restore") {
      const restored = restoreStep(getTrailSnapshot(), stepId);
      if (restored) { setTrailSnapshot(restored.trail); restoreSelection(restored.selection); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trailRequest]);
  // The path is carried in the research context (primitives) and as the frame's own bottom trail; a reader that continues the research reads the same path.
  useEffect(() => {
    if (!trail.steps.length) return;
    research.updateResearchContext?.({ dimensions: { source: "calculator-2029", bottomTrail: bottomTrailOf(trail), ...trailDimensions(trail) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trail]);

  const handleLensProjection = useCallback((data) => {
    if (!canonicalSelection) return;
    const items = Array.isArray(data?.items) ? data.items : [];
    const exact = items.find((item) => (
      item?.phrase
      && clean(item.phrase) !== clean(canonicalSelection.expression)
      && Number(item?.value) === Number(canonicalSelection.resultValue)
      && item?.relation?.status !== "dependent"
    ));
    setShareDiscovery(exact ? { phrase: clean(exact.phrase), value: Number(exact.value) } : null);
  }, [canonicalSelection]);

  const englishPending = row.englishRows.some((method) => method.previewOnly);
  const englishOnlyPending = englishPending && !info.hebrewApplicable;
  const status = emptyInput ? "instant" : row.profile.error
    ? "error"
    : row.profile.loading ? "verifying" : row.canonicalSettled && !englishOnlyPending ? "verified" : "instant";
  const statusText = status === "error"
    ? "לא ניתן לקבל כרגע את פרופיל השיטות מהמנוע."
    : status === "verifying" ? "מאמת מול המנוע הקנוני…"
      : status === "verified" ? "מאומת"
        : englishOnlyPending ? "מיידי · האנגלית ממתינה להפעלה קנונית במנוע"
          : info.expression ? "מיידי" : "הקלידו מילה או ביטוי כדי להתחיל";

  // With no input yet the chosen view stays highlighted; only a non-Hebrew expression falls back to families.
  const effectiveView = !info.expression || info.hebrewApplicable ? view : "tiles";
  const visibleFamilies = showAllFamilies || wide
    ? familyGroups
    : familyGroups.filter((group) => group.key === CORE_FAMILY_KEY);
  const hiddenMethodCount = familyGroups
    .filter((group) => group.key !== CORE_FAMILY_KEY)
    .reduce((sum, group) => sum + group.methods.length, 0);
  const isNumeric = info.kind === CALCULATOR_INPUT_KIND.NUMERIC;
  const hasAnyResults = allMethods.length > 0;
  const showDuo = Boolean(canonicalSelection) && wide;
  const isEnglishSelected = selectedMethod?.language === "en";

  // D3: a count of matching methods is NOT a count of independent evidence axes. This page does not
  // receive governed equivalence/evidence classification, so "independent" is never claimed here;
  // only roles the Registry itself marks (derived / composite / equivalent) are called out, and the
  // sentence always says it is a method count.
  const sameValueReadout = useMemo(() => {
    if (!selectedMethod || !sameValueMethods.length) return null;
    const roleByKey = new Map((presentation.methods || []).map((method) => [method.methodKey, method.primaryRole]));
    const keys = [selectedMethod.methodKey, ...sameValueMethods.map((method) => method.methodKey)];
    const flagged = keys.filter((key) => ["derived", "composite", "equivalent"].includes(roleByKey.get(key))).length;
    const parts = [`אותו ערך מופיע ב־${keys.length} שיטות`];
    if (flagged > 0) parts.push(flagged === 1 ? "אחת מהן נגזרת, שקולה או מורכבת" : `${flagged} מהן נגזרות, שקולות או מורכבות`);
    parts.push("ספירת שיטות, לא ראיות עצמאיות");
    return parts.join(" · ");
  }, [selectedMethod, sameValueMethods, presentation]);

  const hero = selectedMethod && activeValue != null ? (
    <section className="sod29-calcpro-hero" aria-label="התוצאה הפעילה">
      <strong className="sod29-calcpro-hero-value"><GemValue2029 value={activeValue} phrase={info.expression} method={selectedMethod.methodKey}>{fmt(activeValue)}</GemValue2029></strong>
      <div>
        <b>{selectedMethod.publicLabel || selectedMethod.label}</b>
        <span><GemExpression2029 phrase={info.expression} value={activeValue} method={selectedMethod.methodKey} /></span>
        {sameValueReadout ? <small className="sod29-calcpro-readout">{sameValueReadout}</small> : null}
        {sameValueMethods.length ? (
          <p>
            {sameValueMethods.slice(0, 3).map((method) => (
              <em key={method.methodKey}>{method.publicLabel || method.label} = <GemValue2029 value={method.computedValue} phrase={info.expression} method={method.methodKey}>{fmt(method.computedValue)}</GemValue2029></em>
            ))}
            {sameValueMethods.length > 3 ? <em>+{sameValueMethods.length - 3}</em> : null}
          </p>
        ) : null}
        {selectedMethod.previewOnly && isEnglishSelected ? (
          <small>תצוגה מיידית · {selectedMethod.pendingNote}. לא ניתנת לשיתוף עד אישור.</small>
        ) : null}
      </div>
    </section>
  ) : null;

  // Classic: flat, registry-ordered grid of ALL methods directly under the input (legacy-style).
  // Clicking a number opens that number's page (focus = the typed expression, method = the tile's method),
  // exactly like the legacy calculator; tiles without a reportable value stay local buttons.
  // Gadol-family methods with no final letters are shown as "≡ identical to base" (locked law), not as a separate finding.
  const classicMethods = useMemo(() => familyGroups.flatMap((group) => group.methods), [familyGroups]);
  // The stage opens directly after the LAST tile of the row that holds the pressed tile (the grid's real column count, measured), spanning the whole row.
  const stageMethod = !emptyInput && calc.openKey ? classicMethods.find((method) => method.methodKey === calc.openKey && tileHasCalculation(method)) || null : null;
  const stageAfterIndex = stageMethod ? lastIndexOfGridRow(classicMethods.indexOf(stageMethod), gridColumns, classicMethods.length) : -1;
  useEffect(() => {
    if (!stageMethod) return;
    setTrailSnapshot((current) => recordMethodOpened(current, { expression: info.expression, methodKey: stageMethod.methodKey, methodLabel: stageMethod.publicLabel || stageMethod.label, value: Number(stageMethod.computedValue) }));
  }, [stageMethod?.methodKey, info.expression]); // eslint-disable-line react-hooks/exhaustive-deps
  const classicView = hasAnyResults ? (
    <section className="sod29-calcpro-classic" aria-label="כל השיטות">
      <div className={`sod29-calcpro-grid is-classic${emptyInput ? " is-idle-grid" : ""}`} ref={setGridEl}>
        {classicMethods.map((method, index) => (
          <React.Fragment key={method.methodKey}>
            <MethodTile
              method={method}
              active={!emptyInput && method.methodKey === selectedKey}
              idle={emptyInput}
              sameCount={method.previewOnly ? 0 : Math.max(0, (valueCounts.get(Number(method.computedValue)) || 1) - 1)}
              equivalentTo={info.hebrewApplicable && GADOL_BASE[method.methodKey] && !hasSofiot(info.expression) ? GADOL_BASE[method.methodKey] : null}
              href={method.previewOnly || !isReportableValue(method.computedValue)
                ? null
                : numberExpressionFocusHref(method.computedValue, { expression: info.expression, method: method.methodKey })}
              onOpen={(opened, event) => { if (isPlainClick(event)) rememberNumberDestination(opened); }}
              onChoose={chooseMethod}
              calculation={!emptyInput && tileHasCalculation(method)
                ? { open: calc.openKey === method.methodKey, controlsId: CALC_STAGE_ID, onToggle: toggleCalculation }
                : null}
            />
            {index === stageAfterIndex && stageMethod ? (
              <React.Suspense fallback={<div className="sod29-calcstage" role="status" aria-busy="true"><ElsOperationMeter2029 phase="טוען את במת ההמחשה" /><span>טוען את ההמחשה…</span></div>}>
                <CalculationStageHost2029
                  key={stageMethod.methodKey + "::" + info.expression}
                  id={CALC_STAGE_ID}
                  expression={info.expression}
                  methodKey={stageMethod.methodKey}
                  methodLabel={stageMethod.publicLabel || stageMethod.label}
                  resultValue={Number(stageMethod.computedValue)}
                  method={stageMethod}
                  rows={classicMethods}
                  actions={canonicalSelection?.methodKey === stageMethod.methodKey ? researchActions : null}
                  extraActions={canonicalSelection?.methodKey === stageMethod.methodKey ? researchExtras : null}
                  decoding={{ enabled: !actionsLocked, onRaziel: canonicalSelection?.methodKey === stageMethod.methodKey ? openRaziel : null }}
                  productActions={productActions}
                  subjectNote={subjectNote}
                  onNumberOpen={(event) => { if (isPlainClick(event)) rememberNumberDestination(stageMethod, "calculation_stage"); }}
                  onClose={calc.close}
                />
              </React.Suspense>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    </section>
  ) : null;

  const tilesView = hasAnyResults ? (
    <>
      {canonicalSelection ? <LetterStrip ledgerState={ledgerState} /> : null}
      <section className="sod29-calcpro-families" aria-label="כל השיטות">
        {visibleFamilies.map((group) => (
          <div className="sod29-calcpro-family" key={group.key}>
            <h3>{group.label}<span>{group.methods.length}</span></h3>
            <div className="sod29-calcpro-grid">
              {group.methods.map((method) => (
                <MethodTile
                  key={method.methodKey}
                  method={method}
                  active={method.methodKey === selectedKey}
                  sameCount={method.previewOnly ? 0 : Math.max(0, (valueCounts.get(Number(method.computedValue)) || 1) - 1)}
                  onChoose={chooseMethod}
                />
              ))}
            </div>
          </div>
        ))}
        {!wide && hiddenMethodCount > 0 ? (
          <button type="button" className="sod29-calcpro-more" onClick={() => setShowAllFamilies((value) => !value)} aria-expanded={showAllFamilies}>
            {showAllFamilies ? "צמצם" : `שיטות עומק ומורכבות · עוד ${hiddenMethodCount}`}
          </button>
        ) : null}
      </section>
    </>
  ) : null;

  const ledgerView = canonicalSelection ? (
    <div className="sod29-calcpro-ledgerview">
      <CalculatorLedgerCard2029
        tag="הפירוק מגיע מהמנוע"
        expression={canonicalSelection.expression}
        methodLabel={canonicalSelection.methodLabel}
        methodKey={canonicalSelection.methodKey ?? null}
        value={fmt(canonicalSelection.resultValue)}
        ledgerState={ledgerState}
      />
      <MethodBars
        groups={visibleFamilies}
        selectedKey={selectedKey}
        activeValue={activeValue}
        onChoose={chooseMethod}
      />
    </div>
  ) : (
    <div className="sod29-calcpro-ledger-state">הפנקס נפתח כשהמנוע מאמת את התוצאה.</div>
  );

  const englishBlock = row.englishRows.length ? (
    <section className="sod29-calcpro-family is-english" aria-label="אנגלית">
      <h3>אנגלית · תצוגה מיידית<span>ממתינה להפעלה קנונית</span></h3>
      <div className="sod29-calcpro-grid">
        {row.englishRows.map((method) => (
          <MethodTile key={method.methodKey} method={method} active={method.methodKey === selectedKey} sameCount={0} onChoose={chooseMethod} />
        ))}
      </div>
      {isEnglishSelected && selectedMethod.explain ? (
        <p className="sod29-calcpro-explain">{selectedMethod.note ? selectedMethod.note + " · " : ""}{selectedMethod.explain}</p>
      ) : null}
    </section>
  ) : null;

  return (
    <section className={`sod29-calcpro r29${wide ? " is-wide" : ""}${!wide && effectiveView === "classic" ? " is-classic" : ""}`} data-experience-surface="calculator-pro-2029" data-calculator-view={wide ? "wide" : effectiveView} data-input-state={emptyInput ? "empty" : "active"}>
      {/* Design C (ZURIEL 10.12.2026): the front is a royal-blue hall (data-r29-surface="front", royal2029.css) over the words rail, the Pulse and the input; the engine and the data are unchanged. */}
      <div className="sod29-calcpro-hall r29-hall" data-r29-surface="front">
      <CalculatorWordsBar2029
        trailing={<RoyalPulseSlot2029 section="calculator" />}
        currentExpression={info.expression}
        onPick={(word, kind) => {
          emit("calculator_2029", "words_bar_pick", { props: { surface: "professional", kind } });
          fillExample(word);
        }}
      />
      <form className="sod29-calcpro-command" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="calculator-pro-input" className="sod29-calcpro-sr">שם, מילה או ביטוי</label>
        <input
          ref={inputRef}
          id="calculator-pro-input"
          value={row.draft}
          onChange={(event) => row.setDraft(event.target.value)}
          placeholder={"שם, מילה או ביטוי · עברית או \u2066English\u2069"}
          dir={row.draft ? "auto" : "rtl"}
          autoComplete="off"
          spellCheck="false"
          aria-describedby="calculator-pro-status"
        />
        <div className="sod29-calcpro-bar">
          <span id="calculator-pro-status" className={`sod29-calcpro-status is-${status}`} aria-live="polite" role={status === "error" ? "alert" : undefined}>
            {statusText}
          </span>
          <div className="sod29-calcpro-modes">
            {!wide ? (
              <div className="sod29-calcpro-tabs" role="tablist" aria-label="תצוגה">
                <button type="button" role="tab" aria-selected={effectiveView === "classic"} onClick={() => setView("classic")} disabled={!info.hebrewApplicable}>קלאסי</button>
                <button type="button" role="tab" aria-selected={effectiveView === "tiles"} onClick={() => setView("tiles")}>משפחות</button>
                <button type="button" role="tab" aria-selected={effectiveView === "ledger"} onClick={() => setView("ledger")} disabled={!info.hebrewApplicable}>פנקס</button>
              </div>
            ) : null}
            {desktop ? (
              <button type="button" aria-pressed={wide} onClick={() => setWide((value) => !value)}>
                {wide ? "מצב רגיל" : "מורחב"}
              </button>
            ) : null}
          </div>
        </div>
        {info.notice ? <p className="sod29-calcpro-notice" role="status">{info.notice}</p> : null}
        {!info.expression ? (
          <div className="sod29-calcpro-examples" aria-label="דוגמאות">
            {EXAMPLES.map((text) => (
              <button type="button" key={text} onClick={() => fillExample(text)} dir="auto">{text}</button>
            ))}
          </div>
        ) : null}
      </form>
      </div>

      {isNumeric ? (
        <div className="sod29-calcpro-empty">
          <Link to={numberExpressionFocusHref(info.expression.replace(/\D/g, ""))}>פתח את המספר {info.expression}</Link>
        </div>
      ) : null}

      <div className="sod29-calcpro-layout">
        {wide && hasAnyResults ? (
          <MethodRail
            groups={familyGroups}
            englishRows={row.englishRows}
            selectedKey={selectedKey}
            activeValue={activeValue}
            onChoose={chooseMethod}
          />
        ) : null}

        <div className="sod29-calcpro-main">
          {!wide && (emptyInput || effectiveView === "classic") ? classicView : null}
          {hero}
          {canonicalSelection ? (
            <CalculatorEqualsPreview2029
              selection={canonicalSelection}
              onOpenExpression={(item) => {
                emit("calculator_2029", "equals_preview_phrase_opened", { props: { surface: "professional", method: canonicalSelection.methodKey } });
                openExpression(item);
              }}
              onOpenAll={() => {
                import("../lib/calculatorOutcome2029.js").then(m => m.recordEqualsPreview("all_opened", { method: canonicalSelection.methodKey }), () => {});
                openNumber();
              }}
              onShown={(total) => { import("../lib/calculatorOutcome2029.js").then(m => m.recordEqualsPreview("shown", { method: canonicalSelection.methodKey, count: total }), () => {}); }}
            />
          ) : null}
          {!emptyInput && (wide || effectiveView === "classic" ? null : (effectiveView === "ledger" ? ledgerView : tilesView))}
          {!wide ? englishBlock : null}
          {showDuo ? (
            <CalculatorDuo2029
              expressionA={canonicalSelection.expression}
              selectionA={canonicalSelection}
              ledgerA={ledgerState}
              compositeRows={compositeRows}
            />
          ) : null}
          {wide && !canonicalSelection && hasAnyResults ? <div className="sod29-calcpro-ledger-state">בחרו שיטה ברשימה כדי לפתוח שתי שורות.</div> : null}
        </div>

        <aside className="sod29-calcpro-side">
          {canonicalSelection ? (
            <section className="sod29-calcpro-inspector" id="calcpro-inspector" tabIndex={-1} data-calculation-selection={canonicalSelection.methodKey}>
              <h4>הבחירה שלך · {canonicalSelection.expression} · {canonicalSelection.methodLabel}</h4>
              <div className="sod29-calcpro-actions">
                <button type="button" className="is-primary" onClick={() => openNumber()}>גלה הכל על {fmt(canonicalSelection.resultValue)} ←</button>
                <button type="button" onClick={toggleOpening} aria-expanded={showOpening}>
                  {showOpening ? "סגור פתיחה" : "ראה פתיחה"}
                </button>
                <Link to={"/beit-midrash/" + encodeURIComponent(canonicalSelection.methodKey)}>למד את השיטה</Link>
                <button type="button" onClick={openHeichal} disabled={actionsLocked || PUBLIC_READING_RELEASE}>{PUBLIC_READING_RELEASE ? "מחקר בהיכל · בעתיד" : "חקור בהיכל"}</button>
                <button type="button" className="is-raziel" onClick={openRaziel} disabled={actionsLocked}>✦ שאל את רזיאל</button>
              </div>
              <CalculatorOpening2029 selection={canonicalSelection} open={showOpening} onClose={() => setShowOpening(false)} />
            </section>
          ) : null}

          {/* ONE direct-decoding card. While a calculation stage is open the same panel lives inside the stage (research tab), so it is never shown twice. */}
          {canonicalSelection && !actionsLocked && !stageMethod ? (
            <div id="calcpro-direct" tabIndex={-1}>
              <React.Suspense fallback={<p role="status" className="sod29-calcpro-ai-note">טוען את הפענוח הישיר…</p>}>
                <DirectDecoding2029
                  expression={canonicalSelection.expression}
                  methodKey={canonicalSelection.methodKey}
                  methodLabel={canonicalSelection.methodLabel}
                  resultValue={canonicalSelection.resultValue}
                  rows={allMethods}
                  method={selectedMethod}
                  onRaziel={openRaziel}
                  subjectNote={subjectNote}
                />
              </React.Suspense>
            </div>
          ) : null}

          {/* Secondary tools (design C, ZURIEL 10.12.2026): name analysis, the method lens and sharing sit in one accordion; the central research actions above stay open. */}
          {canonicalSelection ? (
            <details className="sod29-calcpro-more" data-secondary-tools open={moreOpen} onToggle={(event) => setMoreOpen(event.currentTarget.open)}>
              <summary><span>כלים נוספים</span><small>ניתוח שם · עדשת השיטה · שיתוף</small></summary>
            {canonicalSelection && !actionsLocked && info.hebrewApplicable && !isNumeric ? (
              <React.Suspense fallback={<p role="status" className="sod29-calcpro-ai-note">טוען ניתוח שם…</p>}>
                <CalculatorNameAnalysis2029 expression={canonicalSelection.expression} selection={canonicalSelection} methods={displayHebrewRows} />
              </React.Suspense>
            ) : null}

            {canonicalSelection ? (
              <div id="calcpro-lens" tabIndex={-1}>
                <MethodLens2029
                  selection={canonicalSelection}
                  compact
                  onOpened={() => emit("calculator_2029", "method_opened", { props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey } })}
                  onProjection={handleLensProjection}
                  onOpenExpression={openExpression}
                />
              </div>
            ) : null}

            {shareUrl ? (
              <section className="sod29-calcpro-share" aria-label="שיתוף התוצאה" data-share-url={shareUrl}>
                <div>
                  <span>שתף כגילוי</span>
                  <strong><GemExpression2029 phrase={canonicalSelection.expression} value={canonicalSelection.resultValue} method={canonicalSelection.methodKey ?? null} /> = <GemValue2029 value={canonicalSelection.resultValue} phrase={canonicalSelection.expression} method={canonicalSelection.methodKey ?? null}>{fmt(canonicalSelection.resultValue)}</GemValue2029></strong>
                  <small>הקישור נפתח במחשבון הקהילתי ומשחזר את אותה תוצאה מהמנוע.</small>
                </div>
                <ShareActions
                  type="gematria_result"
                  url={shareUrl}
                  title={findingShareMessage({ kind: "calc", expression: canonicalSelection.expression, value: canonicalSelection.resultValue, method: canonicalSelection.methodLabel })}
                  image={findingCardUrl({ kind: "calc", expression: canonicalSelection.expression, value: canonicalSelection.resultValue, method: canonicalSelection.methodLabel })}
                  channels={["native", "whatsapp", "telegram", "copy"]}
                  force
                  onShare={(channel) => emit("calculator_2029", "share_created", {
                    props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey, share_id: shareId, channel },
                  })}
                />
                {/* What goes out (ZURIEL 18.11.2026): exactly the expression, the method and the result shown here, with a link that opens them. */}
                <p className="sod29-calc-share-sent" data-share-disclosure="calculator">יישלח: הביטוי, השיטה והתוצאה שמוצגים כאן, וקישור שפותח אותם. {FINDING_NOT_SENT}</p>
              </section>
            ) : null}
            </details>
          ) : null}
        </aside>
      </div>
      <Link className="sod29-action" to="/community/calculator">מחשבון הקהילה לשמות ולהשוואה</Link>
    </section>
  );
}

// An ELS finding link saved before it opened the cipher (/research?finding=uf1:els:…) opens there now, in Research, by the same id.
export default function CalculatorPro2029Page() {
  const { search } = useLocation();
  const finding = new URLSearchParams(search).get("finding") || "";
  if (finding.startsWith("uf1:els:")) return <Navigate replace to={`/code?mode=research&finding=${encodeURIComponent(finding)}`} />;
  return <CalculatorPro2029Content />;
}

function CalculatorPro2029Content() {
  const location = useLocation();
  useEffect(() => {
    applySeo({
      // applySeo appends the site name itself; one wording with the server (src/lib/research/calculatorProSeo2029.js).
      title: CALCULATOR_PRO_SEO.title,
      description: CALCULATOR_PRO_SEO.description,
      path: import.meta.env?.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101" ? "/gematria" : location.pathname,
      noindex: import.meta.env?.VITE_PUBLIC_READING_RELEASE !== "public-reading-20261101" || Boolean(location.search),
    });
  }, [location.pathname, location.search]);

  return (
    <Sod2029Shell
      wide
      surface="number"
      orientationCopy={CALCULATOR_ORIENTATION_COPY}
      calmBottomChrome
      introVariant="compact"
      symbol={<NavigationIcon2029 name="calculator" />}
      title={CALCULATOR_PRO_SEO.heading}
    >
      <ProExperience />
    </Sod2029Shell>
  );
}
