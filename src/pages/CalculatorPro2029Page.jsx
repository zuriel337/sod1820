import { openBarShare } from "../lib/share/barShare2029.js";
import { buildCalculatorSavedEntity, matchingSavedCalculatorPhrase } from "../lib/research/calculatorSavedEntity2029.js";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { useExperienceMode } from "../lib/experiencePreset2029.js";
import { GemExpression2029, GemValue2029 } from "../components/experience2029/GemOperand2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import React, { useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect } from "react";
import { Link, Navigate, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import RoyalGaugeSlot2029, { gaugeDrawing } from "../components/gauges2029/RoyalGaugeSlot2029.jsx";
import PublicResearchNote337 from "../components/gematria2029/PublicResearchNote337.jsx";
import StepArrow2029 from "../components/experience2029/StepArrow2029.jsx";
import { useLeave337 } from "../components/gematria2029/calculatorLeave337.js";
import ShareActions from "../components/ShareActions.jsx";
import { FINDING_NOT_SENT, findingCardUrl, findingShareMessage } from "../lib/share.js";
import MethodLens2029 from "../components/gematria2029/MethodLens2029.jsx";
import CalculatorEqualsPreview2029 from "../components/gematria2029/CalculatorEqualsPreview2029.jsx";
import CalculatorWordsBar2029 from "../components/gematria2029/CalculatorWordsBar2029.jsx";
import CalculatorHall337 from "../components/gematria2029/CalculatorHall337.jsx";
import CalculatorRoyalFront2029 from "../components/gematria2029/CalculatorRoyalFront2029.jsx";
import CalculatorOpening2029 from "../components/gematria2029/CalculatorOpening2029.jsx";
import CalculatorDuo2029 from "../components/gematria2029/CalculatorDuo2029.jsx";
import CalculatorLedgerCard2029 from "../components/gematria2029/CalculatorLedgerCard2029.jsx";
import CalculatorAiAnalysis2029 from "../components/gematria2029/CalculatorAiAnalysis2029.jsx";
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
import { actionAccess2029 } from "../lib/actionAccess2029.js";
import { GADOL_BASE, hasSofiot } from "../lib/research/gematriaCalculationContract.js";
import { buildCalculator2029FastPreview } from "../lib/research/calculator2029FastPreview.js";
import { applySeo } from "../lib/seo.js";
import { CALCULATOR_PRO_SEO } from "../lib/research/calculatorProSeo2029.js";
import "../components/experience2029/royal2029.css";
import "./calculatorPro2029.css";
import { MethodProduct, MethodStrip, MethodSymbol, MethodTabs } from "../components/gematria2029/RoyalMethods2029.jsx";
import WaitingLine from "../components/WaitingLine.jsx";
// Static on purpose (337, 17.12.2026): the module already travels in the shell graph; a dynamic edge splits it into its own request on every number page.
import MethodTraceExplanation2029 from "../components/gematria2029/MethodTraceExplanation2029.jsx";
import { matchingPanel, panelAt, panelLocation, royalView } from "../lib/research/royalSelection2029.js";
import { isVerifiedMethodTrace } from "../lib/research/gematriaTracePresentation.js";

// Speed Law: the calculator's save control is a secondary tool. It loads only when a saved entity exists, never in the opening graph of the page (337, 17.12.2026).
const PersonalSaveButton2029 = React.lazy(() => import("../components/userCenter/PersonalSaveButton2029.jsx"));
const SpatialMethodStage2029 = React.lazy(() => import("../components/gematria2029/SpatialMethodStage2029.jsx"));
// Name analysis (character & destiny) is a capability of the Pro calculator, loaded on demand (Speed Law): never a static import.
const CalculatorNameAnalysis2029 = React.lazy(() => import("../components/gematria2029/CalculatorNameAnalysis2029.jsx"));

const clean = (value) => value == null ? "" : String(value).trim();
const fmt = (value) => Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-US") : "—";
const EXAMPLES = Object.freeze(["אהבה", "משיח", "David"]);
const CORE_FAMILY_KEY = "base";
// Methods this calculator does not show (ZURIEL 21.11.2026: "סידורי"). The engine and the registry keep them; a link that names one opens on
// the default method instead (the existing fallback when a method is not among the rows).
const WallLine337 = gaugeDrawing(() => import("../components/gauges2029/SearchWall337.jsx"));
const DIAMOND = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true";
const SharePanel = React.lazy(()=>import("../components/experience2029/MorePanel2029.jsx"));
const DiamondCalculator = DIAMOND ? React.lazy(()=>import("../components/gematria2029/CalculatorDiamond2029.jsx")) : null;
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

const MethodTile = React.memo(function MethodTile({ method, active, sameCount, onChoose, equivalentTo = null, href = null, onOpen = null, idle = false }) {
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
      <MethodSymbol methodKey={method.methodKey} />
      <span>{method.publicLabel || method.label}</span>
      <strong>{method.computedValue == null ? "—" : fmt(method.computedValue)}</strong>
      {note ? <small>{note}</small> : null}
    </>
  );
  if (href && !idle) {
    return (
      <Link to={href} className={tileClass} state={{ sodResearchIntent: "continue" }} aria-current={active ? "true" : undefined} data-method={method.methodKey} data-preview-state="verified" onClick={(event) => onOpen?.(method, event)}>
        {inner}
      </Link>
    );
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

// The registry answers some of the English methods; the rest stay an instant preview, each with its own note.
const englishPreviews = (rows) => rows.filter((method) => method.previewOnly).length;
const englishHeading = (rows) => englishPreviews(rows) === rows.length ? "אנגלית · תצוגה מיידית" : "אנגלית";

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
          <h4>{englishHeading(englishRows)}</h4>
          {englishRows.map((method) => (
            <button
              type="button"
              key={method.methodKey}
              className={`sod29-calcpro-li${method.previewOnly ? " is-preview" : ""}${method.methodKey === selectedKey ? " is-active" : ""}`}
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

export function ProExperience({quick = false, initialExpression = "", initialMethod = "", initialPoint = null, arrival = null}) {
  // The site-wide experience mode (experiencePreset2029.js), the same preference the number page reads: presentation only.
  const experienceLook = useExperienceMode() === "observatory" ? "observatory" : "sapphire";
  const auth = useAuth(), actionsLocked = !actionAccess2029("calculator.save", auth).allowed, assistLocked = !actionAccess2029("calculator.assist", auth).allowed;
  const navigate = useNavigate();
  const research = useResearch();
  const shell = use2029Shell();
  const [params] = useSearchParams();
  const location = useLocation();
  const register = useRef(null);
  // Every link out of the calculator leaves through the frame and keeps the place to come back to.
  const leave337 = useLeave337(() => register.current?.(), quick);
  const [restore] = useState(()=>DIAMOND && (quick ? initialPoint :
    research.viewReturn?.read("calculator",location.state?.sodViewEntry || location.key) || research.viewReturn?.read("calculator-full",location.state?.calculatorEntry)));
  const seedExpression = restore?.t ?? (quick ? initialExpression : clean(calculatorEntryParams(params.toString()).get("q")));
  const seedMethod = restore?.m || (quick ? initialMethod : clean(params.get("m") || location.state?.calculatorMethod));
  const inputRef = useRef(null);
  // 337 (17.12.2026): the writing row stays reachable. When it scrolls out of view a slim dock shows the expression and the active value, and one press returns to writing.
  const [inputOut, setInputOut] = useState(false);
  useEffect(() => {
    const node = inputRef.current;
    if (!node || typeof IntersectionObserver !== "function") return undefined;
    const observer = new IntersectionObserver(([entry]) => setInputOut(!entry.isIntersecting && entry.boundingClientRect.top < 0), { threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The frame opens its context column when the page has a subject. A page opened with a word names it before the first paint,
  // so the column is there from the start and the board does not move when the calculation settles (ZURIEL 26.12.2026).
  useLayoutEffect(() => {
    if (quick || !DIAMOND || !seedExpression) return;
    const href = location.pathname + location.search;
    if (research.context?.dimensions?.surfaceContextHref === href) return;
    research.updateResearchContext?.({ subject: { type: "phrase", id: seedExpression, label: seedExpression, href: "/2029/gematria" },
      selection: null, lens: "gematria", dimensions: { surfaceContextHref: href, calculationSelection: false, source: "calculator-2029" } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const row = useCalculatorRow(seedExpression);
  const { info } = row;
  const emptyInput = !info.expression;
  const displayHebrewRows = useMemo(() => {
    const rows = emptyInput ? EMPTY_METHOD_ROWS : row.hebrewRows;
    // Only the source A owner preview includes the ordinal profile entry.
    return DIAMOND ? rows : rows.filter((method) => !HIDDEN_METHOD_KEYS.has(method.methodKey));
  }, [emptyInput, row.hebrewRows]);

  const [selectedKey, setSelectedKey] = useState(seedMethod || null);
  // Default view is "classic" (Human-Gate decision): every method in one flat grid right after the input.
  // "tiles" = grouped by family (previous default, D4); "ledger" = letter ledger. Old ?tab=ledger links keep working.
  const [view, setView] = useState(() => {
    const tab = quick ? "classic" : params.get("tab");
    return royalView(tab);
  });
  const [panel, setPanel] = useState(null);
  const panelId = React.useId();
  const triggerRef = useRef(null);
  const restoreTab = useRef(quick ? null : panelAt(location.hash));
  const [showAllFamilies, setShowAllFamilies] = useState(false);
  const desktop = useIsDesktop() && !quick;
  const [wideRequested, setWide] = useState(params.get("view") === "wide");
  const wide = wideRequested && desktop && !emptyInput;
  const [showOpening, setShowOpening] = useState(false);
  const [quickShare,setQuickShare]=useState(null);
  const [shareId, setShareId] = useState(() => makeCalculatorShareId());
  const [shareDiscovery, setShareDiscovery] = useState(null);

  useEffect(() => {
    if (quick) return;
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
  const canonicalSelection = useMemo(() => selectedMethod && !selectedMethod.previewOnly && row.canonicalSettled
    ? buildCalculationSelection(row.profile.expression, selectedMethod)
    : null, [selectedMethod, row.canonicalSettled, row.profile.expression]);
  const ledgerState = useMethodLedger(canonicalSelection);

  const panelOpen = view === "classic" && !wide && matchingPanel(canonicalSelection, panel);
  const panelTab = panelOpen ? panel.tab : null;
  const trace = isVerifiedMethodTrace(ledgerState.trace, {
    expression: canonicalSelection?.expression, methodKey: selectedKey, expectedValue: canonicalSelection?.resultValue,
  }) ? ledgerState.trace : null;
  useEffect(() => {
    if (!canonicalSelection || !restoreTab.current || view !== "classic" || !seedMethod) return;
    const tab = restoreTab.current;
    restoreTab.current = null;
    if (seedMethod === canonicalSelection.methodKey && seedExpression === canonicalSelection.expression && canonicalSelection.resultValue != null) {
      setPanel({ ...canonicalSelection, tab });
    }
  }, [canonicalSelection, view, seedMethod, seedExpression]);
  useEffect(() => {
    if (!panelOpen) return;
    const el = document.getElementById(panelId);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start" });
  }, [panelOpen, panelId, selectedKey]);
  const closePanel = () => {
    setPanel(null);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const presentation = useMemo(() => buildGematriaPresentationModel({
    expression: info.expression,
    methodProfile: displayHebrewRows,
    ...(DIAMOND ? {contextualMethodKeys:displayHebrewRows.filter(r=>r.executionKind==="context_activated").map(r=>r.methodKey)} : {}),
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
    if (quick) return;
    setShareId(makeCalculatorShareId());
    setShareDiscovery(null);
    setShowOpening(false);
    if (canonicalSelection) {
      research.updateResearchContext?.(buildCalculatorResearchContext(canonicalSelection, { surface: "calculator-pro-2029",
        ...(DIAMOND ? {surfaceContextHref:location.pathname+location.search,
          surfaceFocus:null, surfaceSections:[], numberFocusSource:null, cutLabel:null} : {}) }));
      emit("calculator_2029", "result_selected", {
        props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey, value: canonicalSelection.resultValue },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canonicalSelection?.expression, canonicalSelection?.methodKey, canonicalSelection?.resultValue]);

  // Binding a settled address must not emit a second result_selected event.
  // Before paint: when the address is rewritten (m= is added), a painted frame with the old bound
  // address drops the context column and the board jumps out and back.
  useLayoutEffect(() => {
    if (quick || !DIAMOND) return;
    const href = location.pathname + location.search;
    if (canonicalSelection && research.context?.dimensions?.surfaceContextHref !== href) {
      research.updateResearchContext?.({dimensions:{surfaceContextHref:href}});
    }
  }, [quick,location.pathname,location.search]);

  // Deep link: expression + method + mode survive reload without serializing the UI tree.
  // Only the settled expression is written, so typing never churns the router.
  const urlExpression = clean(row.profile.expression) || (info.expression === seedExpression ? seedExpression : "");
  useEffect(() => {
    if (quick) return;
    const next = calculatorEntryParams(params.toString());
    for (const key of ["q", "m", "tab", "mode", "view", "w", "calc", "n"]) next.delete(key);
    if (urlExpression) next.set("q", urlExpression);
    if (canonicalSelection?.methodKey) next.set("m", canonicalSelection.methodKey);
    else if (selectedKey && isEnglishMethodKey(selectedKey)) next.set("m", selectedKey);
    else if (import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true" && !row.canonicalSettled &&
      seedMethod && selectedKey === seedMethod && urlExpression === seedExpression) {
      // Do not erase a returned deep link while its profile is still loading.
      next.set("m", seedMethod);
    }
    if (view !== "classic") next.set("tab", view);
    if (wideRequested) next.set("view", "wide");
    const hash = panelAt(location.hash) && !restoreTab.current && !panelTab ? "" : location.hash;
    if (next.toString() !== params.toString() || hash !== location.hash) navigate({ pathname: location.pathname, search: next.toString() ? `?${next}` : "", hash }, { replace: true, ...(DIAMOND && location.state?.calculatorEntry ? {state:location.state} : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlExpression, canonicalSelection?.methodKey, selectedKey, view, wideRequested, panelTab]);

  const chooseMethod = useCallback((method) => { setPanel(null); setSelectedKey(method.methodKey); }, []);
  const fillExample = (text) => {
    setPanel(null);
    row.setDraft(text);
    requestAnimationFrame(() => inputRef.current?.focus?.());
  };

  const shareUrl = useMemo(() => {
    if (!canonicalSelection) return null;
    const origin = "https://sod1820.co.il";
    return buildCalculatorShareUrl(canonicalSelection, { discovery: shareDiscovery, shareId, baseUrl: origin + (import.meta.env?.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101" ? "/gematria" : "/2029/gematria/viral") });
  }, [canonicalSelection, shareDiscovery, shareId]);

  const setNumberDestination = (destination) => {
    if (!destination) return;
    const target = destination.context.returnTo;
    // The quick tool is an overlay. Its return address belongs to the parent.
    if (quick && target && DIAMOND) {
      target.href=location.pathname+location.search+location.hash;
      target.lens=research.context?.lens || null;
      target.label=research.context?.subject?.label || "עמוד המקור";
    }
    if (DIAMOND && target) {
      const viewEntry = shell.rememberDeparture?.(target.href);
      target.dimensions = {...target.dimensions,viewEntry};
      const point = register.current?.();
      if (point) research.viewReturn?.remember(quick ? "calculator-drawer" : "calculator",viewEntry,point);
    }
    research.setResearchContext?.(destination.context);
  };
  const openNumber = (expression = canonicalSelection?.expression) => {
    const destination = buildCalculatorNumberNavigation({ ...canonicalSelection, expression }, panelLocation(location, panelTab), research.context);
    if (!destination) return;
    setNumberDestination(destination);
    navigate(destination.href, { state: { sodResearchIntent: "continue" } });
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
    research.updateResearchContext?.(buildCalculatorResearchContext(canonicalSelection, { numberCoreFocus, razielMicroIntent: "explain_method" }));
    emit("calculator_2029", "raziel_opened", { props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey } });
    shell.openRaziel?.({ numberCoreFocus, razielMicroIntent: "explain_method" });
  };

  const openExpression = (item) => {
    if (item?.phrase) openNumber(item.phrase);
  };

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

  const englishPreviewCount = englishPreviews(row.englishRows);
  const englishOnlyPending = englishPreviewCount > 0 && englishPreviewCount === row.englishRows.length && !info.hebrewApplicable;
  const status = emptyInput ? "instant" : row.profile.error
    ? "error"
    : row.profile.loading ? "verifying" : row.canonicalSettled && !englishOnlyPending ? "verified" : "instant";
  const statusText = status === "error"
    ? "לא ניתן לקבל כרגע את פרופיל השיטות מהמנוע."
    : status === "verifying" ? "מאמת מול המנוע הקנוני…"
      : status === "verified" ? (!info.hebrewApplicable && englishPreviewCount ? `מאומת · ${englishPreviewCount} בתצוגה מקדימה` : "מאומת")
        : englishOnlyPending ? "מיידי · האנגלית בתצוגה מקדימה"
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
  const inSpace = !wide && effectiveView === "space";
  const inspecting = !wide && effectiveView === "classic" && panelOpen;
  const lens = canonicalSelection ? (
    <MethodLens2029 selection={canonicalSelection} compact
      onOpened={() => emit("calculator_2029", "method_opened", { props: { surface: "professional", expression: canonicalSelection.expression, method: canonicalSelection.methodKey } })}
      onProjection={handleLensProjection} onOpenExpression={openExpression} />
  ) : null;
  const savedEntity = useMemo(() => canonicalSelection && !actionsLocked
    ? buildCalculatorSavedEntity(canonicalSelection, matchingSavedCalculatorPhrase(canonicalSelection, research.saved))
    : null, [canonicalSelection, actionsLocked, research.saved]);
  const stageFor = (projection,onProjection,onTransfer,onNumber) => canonicalSelection ? <>
    <MethodProduct selection={canonicalSelection} trace={trace} projection={projection} onProjection={onProjection} onNumber={onNumber} onTransfer={onTransfer || ((text, basis) => {
      setSelectedKey(basis);
      setView("classic");
      fillExample(text);
    })} />
    <React.Suspense fallback={<WaitingLine>פותח המחשה…</WaitingLine>}>
    <SpatialMethodStage2029 key={ledgerState.key} expression={canonicalSelection.expression} methodKey={selectedKey}
      expectedValue={activeValue} trace={trace} loading={ledgerState.loading} depth="S2"
      contextRequired={selectedMethod.executionKind === "context_activated"} />
    </React.Suspense>
  </> : null;
  const stage = stageFor();
  const inlineDetails = inspecting ? (
    <section id={panelId} className="rf-panel" tabIndex={-1} aria-label="פירוט השיטה"
      onKeyDown={event => { if (event.key === "Escape") closePanel(); }}>
      <header><strong>{canonicalSelection.methodLabel} · {fmt(activeValue)}</strong>
        <button className="r29-btn is-icon" type="button" aria-label="סגור פירוט שיטה" onClick={closePanel}>×</button></header>
      <MethodTabs id={panelId} tab={panelTab} setTab={tab => setPanel({ ...canonicalSelection, tab })} />
      <div role="tabpanel" id={`${panelId}-panel`} aria-labelledby={`${panelId}-${panelTab}`}>
        {panelTab === "calc" ? stage : panelTab === "learn" ?
          <React.Suspense fallback={<WaitingLine>פותח הסבר…</WaitingLine>}>
            <MethodTraceExplanation2029 method={selectedMethod} methods={allMethods}
              expression={canonicalSelection.expression} trace={trace} loading={ledgerState.loading} showStage={false} />
            <Link to={"/beit-midrash/" + encodeURIComponent(selectedKey)} onClick={event => leave337(event, "/beit-midrash/" + encodeURIComponent(selectedKey))}>בית המדרש <StepArrow2029 to="next"/></Link>
          </React.Suspense> : lens}
      </div>
      <footer>
        <button className="r29-btn" type="button" onClick={() => { setView("space"); setPanel(null); }}>פתח במרחב</button>
        <button className="r29-btn" type="button" onClick={() => openNumber()}>דף המספר {fmt(activeValue)} <StepArrow2029 to="next"/></button>
      </footer>
    </section>
  ) : null;
  const classicView = hasAnyResults ? (
    <section className="sod29-calcpro-classic" aria-label="כל השיטות">
      <div className={`sod29-calcpro-grid is-classic${emptyInput ? " is-idle-grid" : ""}`}>
        {classicMethods.map((method) => (
          <React.Fragment key={method.methodKey}>
          <div className="rf-pair" data-rf-method={method.methodKey} data-rf-family={method.category}>
          <MethodTile
            method={method}
            active={!emptyInput && method.methodKey === selectedKey}
            idle={emptyInput}
            sameCount={method.previewOnly ? 0 : Math.max(0, (valueCounts.get(Number(method.computedValue)) || 1) - 1)}
            equivalentTo={info.hebrewApplicable && GADOL_BASE[method.methodKey] && !hasSofiot(info.expression) ? GADOL_BASE[method.methodKey] : null}
            href={method.previewOnly || !isReportableValue(method.computedValue)
              ? null
              : numberExpressionFocusHref(method.computedValue, { expression: info.expression, method: method.methodKey })}
            onOpen={(opened, event) => {
              if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              const destination = buildCalculatorNumberNavigation(buildCalculationSelection(info.expression, opened), location, research.context);
              setNumberDestination(destination);
              emit("calculator_2029", "classic_tile_opened", { props: { surface: "professional", method: opened.methodKey } });
            }}
            onChoose={chooseMethod}
          />
          {!emptyInput && !method.previewOnly && row.canonicalSettled && isReportableValue(method.computedValue) ?
            <MethodStrip label={method.publicLabel || method.label} panelId={panelId}
              expanded={inspecting && selectedKey === method.methodKey}
              onClick={event => {
                if (inspecting && selectedKey === method.methodKey) { closePanel(); return; }
                triggerRef.current = event.currentTarget;
                chooseMethod(method);
                setPanel({ ...buildCalculationSelection(info.expression, method), tab: "calc" });
              }} /> : null}
          </div>
          {selectedKey === method.methodKey ? inlineDetails : null}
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
      <h3>{englishHeading(row.englishRows)}{englishPreviewCount ? <span>{englishPreviewCount} בתצוגה מקדימה</span> : null}</h3>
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

  const equalsPreview = canonicalSelection ? (
            <CalculatorEqualsPreview2029
              selection={canonicalSelection} limit={6}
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
  ) : null;

  const words = (<>
      <CalculatorWordsBar2029
        trailing={<RoyalGaugeSlot2029 inline screen="calculator" />}
        currentExpression={info.expression}
        onPick={(word, kind) => {
          emit("calculator_2029", "words_bar_pick", { props: { surface: "professional", kind } });
          fillExample(word);
        }}
      />
      <PublicResearchNote337 /></>
  );
  function navigateNumber(expression,methodKey,resultValue){
    const method=methodByKey.get(methodKey);
    if(!method || !resultValue || !row.canonicalSettled || method.previewOnly)return;
    const choice=buildCalculationSelection(expression,{...method,computedValue:resultValue});
    const destination=buildCalculatorNumberNavigation(choice,location,research.context);
    if(!destination)return;
    setNumberDestination(destination);
    navigate(destination.href,{state:{sodResearchIntent:"continue"}});
  }
  function changeMode(point){
    if(!quick) {
      shell.openCapability?.("number",null,{quick:true,point,seed:point.t,method:point.m});
      return;
    }
    shell.closeTransient?.();
    const entry=shell.rememberDeparture?.();
    research.viewReturn?.remember("calculator-drawer",entry,point);
    research.viewReturn?.remember("calculator-full",entry,{...point,quick:false});
    const query=new URLSearchParams({q:point.t,m:point.m});
    navigate("/gematria?"+query,{state:{calculatorEntry:entry,sodResearchIntent:"continue"}});
  }
  async function shareCalculation(){
    if(!canonicalSelection || !shareUrl)return;
    const {expression,resultValue:value,methodLabel:method}=canonicalSelection;
    const {researchShareSubject}=await import("../components/experience2029/FindingShareSheet2029.jsx");
    const title=[expression,value,method==="רגיל"?"גימטריה רגילה":method].join(" · ");
    const choices=[
      {option:"השם והתוצאה",url:shareUrl,title},
      {option:"המספר בלבד",url:"https://sod1820.co.il"+numberExpressionFocusHref(value),title:String(value)},
      {option:"כולל הפירוט",url:shareUrl+"#method-panel-calc",title}
    ];
    const subject=researchShareSubject({kind:"calc",choices,expression,value,method,sourceSurface:"professional",
      onShare:channel=>emit("calculator_2029","share_created",{props:{surface:"professional",expression,method:canonicalSelection.methodKey,share_id:shareId,channel}})});
    if(quick)setQuickShare(subject);
    else openBarShare(subject);
  }
  const closeQuickShare=()=>{
    setQuickShare(null);
    requestAnimationFrame(()=>inputRef.current?.closest(".diamond337")?.querySelector("[data-share-current]")?.focus({preventScroll:true}));
  };
  return (
    <section className={`sod29-calcpro r29${wide ? " is-wide" : ""}${!wide && effectiveView === "classic" ? " is-classic" : ""}`} data-rf-quick={quick || undefined} data-rf-look={experienceLook} data-experience-surface="calculator-pro-2029" data-calculator-view={wide ? "wide" : effectiveView} data-input-state={emptyInput ? "empty" : "active"}>
      {!quick && inputOut && info.expression ? <div className="sod29-calcpro-dock" role="group" aria-label="השדה מחוץ לתצוגה">
        <button className="r29-btn" type="button" onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); requestAnimationFrame(() => inputRef.current?.focus?.({ preventScroll: true })); }}>
          <b dir="auto">{info.expression}</b>
          {canonicalSelection ? <span>{canonicalSelection.methodLabel} · {fmt(activeValue)}</span> : null}
          <i aria-hidden="true">כתיבה ↑</i>
        </button>
      </div> : null}
      {DiamondCalculator ? <React.Suspense fallback={/* the mark of the page stands from the first frame, so the head above does not move when the calculator arrives */ <div className="diamond337" id={quick ? undefined : "calculator-page337"} role="status" style={{ minHeight: quick ? "55svh" : "100svh" }}>טוען מחשבון…</div>}>
        {quickShare && <section className="quick-share337" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();closeQuickShare()}}}>
          <button autoFocus type="button" className="r29-btn" onClick={closeQuickShare}><NavigationIcon2029 name="back" size={18} /> חזרה לחישוב</button>
          <SharePanel royal shareOnly share={quickShare}/>
        </section>}
        <DiamondCalculator sharing={!!quickShare} row={row} methods={displayHebrewRows} families={familyGroups} quick={quick} arrival={arrival}
          selection={canonicalSelection} initial={restore || {
            style:view==="tiles"?"balance":view==="ledger"?"classic":view,
            ledger:view==="ledger",tools:view==="ledger",strip:!!panelAt(location.hash),tab:panelAt(location.hash)
          }} inputRef={inputRef} register={register} changeDraft={row.setDraft} choose={setSelectedKey}
          navigateNumber={navigateNumber} changeMode={changeMode}
          stage={(projection,update,transfer)=>stageFor(projection,update,transfer,navigateNumber)}
          meaning={canonicalSelection && <React.Suspense fallback={<WaitingLine>פותח הסבר…</WaitingLine>}>
            <MethodTraceExplanation2029 method={selectedMethod} methods={allMethods}
              expression={canonicalSelection.expression} trace={trace} loading={ledgerState.loading} showStage={false} />
            <Link to={"/beit-midrash/" + encodeURIComponent(selectedKey)} onClick={event => leave337(event, "/beit-midrash/" + encodeURIComponent(selectedKey))}>בית המדרש <StepArrow2029 to="next"/></Link>
          </React.Suspense>}
          equals={equalsPreview} connections={<>
          {equalsPreview}
          {lens}</>}
          words={words} ledger={ledgerView} compare={canonicalSelection && (
            <CalculatorDuo2029
              expressionA={canonicalSelection.expression}
              selectionA={canonicalSelection}
              ledgerA={ledgerState}
              compositeRows={compositeRows}
            />
          )} englishBlock={englishBlock} locked={assistLocked} onRaziel={openRaziel} look={experienceLook} onShare={shareUrl?shareCalculation:null}/>
        {quick ? null : <RoyalGaugeSlot2029 screen="calculator" drawing={WallLine337} source="calc" />}
      </React.Suspense> : <>
      {quick ? null : <>
      <CalculatorRoyalFront2029
        numberHref={Number.isFinite(Number(activeValue)) && Number(activeValue) > 0 ? numberExpressionFocusHref(String(activeValue), { expression: info.expression, method: selectedMethod?.methodKey }) : null}
        numberLabel="דף המספר"
        onNumber={canonicalSelection?.expression === info.expression && canonicalSelection?.methodKey === selectedMethod?.methodKey
          && canonicalSelection?.resultValue === Number(activeValue) ? () => openNumber() : undefined}
      />
      {words}
      </>}
      <form className="sod29-calcpro-command" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor={quick ? "quick-calculator-pro-input" : "calculator-pro-input"} className="sod29-calcpro-sr">שם, מילה או ביטוי</label>
        <div className="sod29-calcpro-field">
        <input
          ref={inputRef}
          id={quick ? "quick-calculator-pro-input" : "calculator-pro-input"}
          value={row.draft}
          onChange={(event) => { setPanel(null); row.setDraft(event.target.value); }}
          placeholder={"שם, מילה או ביטוי · עברית או \u2066English\u2069"}
          dir={row.draft ? "auto" : "rtl"}
          autoComplete="off"
          spellCheck="false"
          aria-describedby={quick ? "quick-calculator-pro-status" : "calculator-pro-status"}
        />
        {row.draft ? <button type="button" className="sod29-calcpro-clear" aria-label="ניקוי השדה" onClick={() => { setPanel(null); row.setDraft(""); inputRef.current?.focus?.(); }}>×</button> : null}
        </div>
        <div className="sod29-calcpro-bar">
          <span id={quick ? "quick-calculator-pro-status" : "calculator-pro-status"} className={`sod29-calcpro-status is-${status}`} aria-live="polite" role={status === "error" ? "alert" : undefined}>
            {statusText}
          </span>
          <div className="sod29-calcpro-modes">
            {!wide ? (
              <div className="sod29-calcpro-tabs" role="tablist" aria-label="תצוגה">
                <button type="button" role="tab" aria-selected={effectiveView === "classic"} onClick={() => { setView("classic"); setPanel(null); }} disabled={!info.hebrewApplicable}>קלאסי</button>
                <button type="button" role="tab" aria-selected={effectiveView === "tiles"} onClick={() => { setView("tiles"); setPanel(null); }}>משפחות</button>
                <button type="button" role="tab" aria-selected={effectiveView === "ledger"} onClick={() => { setView("ledger"); setPanel(null); }} disabled={!info.hebrewApplicable}>פנקס</button>
                <button type="button" role="tab" aria-selected={effectiveView === "space"} onClick={() => { setView("space"); setPanel(null); }} disabled={!emptyInput && !info.hebrewApplicable}>מרחב</button>
                <button type="button" role="tab" aria-selected={effectiveView === "revelation"} onClick={() => { setView("revelation"); setPanel(null); }} disabled={!emptyInput && !info.hebrewApplicable}>גילוי</button>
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

      </>}
      {isNumeric ? (
        <div className="sod29-calcpro-empty">
          <Link to={numberExpressionFocusHref(info.expression.replace(/\D/g, ""))}>פתח את המספר {info.expression}</Link>
        </div>
      ) : null}

      <div className="sod29-calcpro-layout">
        {!DiamondCalculator && <>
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
          {inSpace && canonicalSelection ? <section className="rf-room">
            <select aria-label="בחירת שיטה במרחב" value={selectedKey} onChange={event => chooseMethod(methodByKey.get(event.target.value))}>
              {allMethods.filter(method => !method.previewOnly).map(method => <option key={method.methodKey} value={method.methodKey}>
                {method.publicLabel || method.label} · {method.computedValue ?? "—"}
              </option>)}
            </select>
            {stage}
            {selectedKey?.startsWith("מילוי") ? <small>מעבדת המילויים בהיכל · בבנייה</small> : null}
          </section> : null}
          {hero}
          {effectiveView === "revelation" && !wide && canonicalSelection ? <MethodBars
            groups={familyGroups} selectedKey={selectedKey} activeValue={activeValue} onChoose={chooseMethod} /> : null}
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
          {!emptyInput && (wide || inSpace || effectiveView === "revelation" || effectiveView === "classic" ? null : (effectiveView === "ledger" ? ledgerView : tilesView))}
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

        </>}
        <aside className="sod29-calcpro-side">
          {canonicalSelection ? (
            <section className="sod29-calcpro-inspector" data-calculation-selection={canonicalSelection.methodKey}>
              {!DiamondCalculator && <button type="button" className="sod29-action" onClick={() => {
                setWide(false); setView(view === "ledger" ? "classic" : "ledger"); setPanel(null);
              }}>{view === "ledger" ? "חזרה לריבועים" : "פנקס שיטות הגימטריה"}</button>}
              {savedEntity ? <React.Suspense fallback={null}><PersonalSaveButton2029 key={savedEntity.id} entity={savedEntity} /></React.Suspense> : null}
              <h4>הבחירה שלך · {canonicalSelection.expression} · {canonicalSelection.methodLabel}</h4>
              <div className="sod29-calcpro-actions">
                <button type="button" className="is-primary" onClick={() => openNumber()}>גלה הכל על {fmt(canonicalSelection.resultValue)} <StepArrow2029 to="next"/></button>
                <button type="button" onClick={() => setShowOpening((value) => !value)} aria-expanded={showOpening}>
                  {showOpening ? "סגור פתיחה" : "ראה פתיחה"}
                </button>
                <Link to={"/beit-midrash/" + encodeURIComponent(canonicalSelection.methodKey)}>למד את השיטה</Link>
                <CalculatorHall337 row quick={quick && DIAMOND} point={() => register.current?.()}
                  expression={canonicalSelection.expression} methodKey={canonicalSelection.methodKey} label={canonicalSelection.methodLabel} value={canonicalSelection.resultValue} />
                <button type="button" className="is-raziel" onClick={openRaziel} disabled={assistLocked}>✦ שאל את רזיאל</button>
              </div>
              <CalculatorOpening2029 selection={canonicalSelection} open={showOpening} onClose={() => setShowOpening(false)} />
            </section>
          ) : null}

          {canonicalSelection && !assistLocked ? (
            <CalculatorAiAnalysis2029
              selection={canonicalSelection}
              ledger={ledgerState?.ledger || null}
              sameValueLabels={sameValueMethods.map((method) => `${method.publicLabel || method.label}=${method.computedValue}`)}
            />
          ) : null}

          {canonicalSelection && !assistLocked && info.hebrewApplicable && !isNumeric ? (
            <React.Suspense fallback={<WaitingLine className="sod29-calcpro-ai-note">טוען ניתוח שם…</WaitingLine>}>
              <CalculatorNameAnalysis2029 expression={canonicalSelection.expression} selection={canonicalSelection} methods={displayHebrewRows} />
            </React.Suspense>
          ) : null}

          {DiamondCalculator || (inspecting && panelTab === "worlds") ? null : lens}

          {!DiamondCalculator && shareUrl ? (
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
        </aside>
      </div>
      {/* One centred row: the community's calculator, and (ZURIEL 25.12.2026) one more door to "the Google of numbers". */}
      <nav className="sod29-calcpro-doors" aria-label="עוד מחשבונים">
        <Link className="sod29-action" to="/community/calculator">מחשבון הקהילה לשמות ולהשוואה</Link>
        <Link className="sod29-action" to="/number"><NavigationIcon2029 name="number" size={16}/> הגוגל של המספרים</Link>
      </nav>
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
      contentHeading={DIAMOND}
      symbol={<NavigationIcon2029 name="calculator" />}
      title={CALCULATOR_PRO_SEO.heading}
    >
      <ProExperience key={DIAMOND ? location.state?.calculatorEntry : undefined} />
    </Sod2029Shell>
  );
}
