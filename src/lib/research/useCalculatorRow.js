import { draftPrivacy } from "../privacyHold.js";
import { recordFirstCompute, recordComputeFailed, recordComputeEmpty } from "../calculatorOutcome2029.js";
import { startSiteActivity, recordSiteActivity } from "../siteActivity2029.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchNumberMethodProfile } from "./numberCoreProjection.js";
import { fetchGematriaMethodTrace } from "./gematriaTrace.js";
import { buildCalculator2029FastPreview } from "./calculator2029FastPreview.js";
import { classifyCalculatorInput, filterProfileRowsForInput, isEnglishMethodKey } from "./calculator2029Input.js";
import { buildEnglishLaneRows } from "./calculator2029English.js";
import { ledgerFromFinding } from "./calculator2029Ledger.js";
import { normalizeCalculatorMethods } from "./calculator2029Model.js";
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
const logSearch = (...args) => void import("../searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});
const regularValueOfRows = rows => { const r = rows.find(x => x?.methodKey === "רגיל"); const v = Number(r?.computedValue); return Number.isSafeInteger(v) ? v : null; };

const clean = (value) => value == null ? "" : String(value).trim();
export const CALCULATOR_ROW_SETTLE_MS = 240;
const CACHE_LIMIT = 60;

// Settled canonical results are remembered for the session so retyping a word is instant.
const profileCache = new Map();
const ledgerCache = new Map();
function remember(cache, key, value) {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(key, value);
}

export function useCalculatorRow(seed = "") {
  const [draft, setDraft] = useState(seed);
  const [profile, setProfile] = useState({ loading: false, rows: [], error: null, expression: "" });
  const requestRef = useRef(0);
  const userEdit = useRef(false);
  const recordCompute = useRef(null);
  // A word the row is given (the address after a reload, a return, the first of two) was not typed into it: it and its edits stay private until a new word.
  const [field] = useState(() => draftPrivacy(seed));
  const changeDraft = (value) => {
    if (!userEdit.current) recordSiteActivity("typing", { section: "calculator_advanced" });
    userEdit.current = true;
    field.type(value);
    recordCompute.current = startSiteActivity("compute", { section: "calculator_advanced" });
    setDraft(value);
  };
  const info = useMemo(() => classifyCalculatorInput(draft), [draft]);

  useEffect(() => {
    const phrase = info.expression, since = field.stamp;
    const id = ++requestRef.current;
    if (!phrase || !(info.hebrewApplicable || info.englishApplicable)) {
      userEdit.current = false; recordCompute.current = null;
      setProfile({ loading: false, rows: [], error: null, expression: phrase });
      return undefined;
    }
    const cached = profileCache.get(phrase);
    if (cached) {
      setProfile({ loading: false, rows: cached, error: null, expression: phrase });
      if (userEdit.current) { recordCompute.current?.(); recordFirstCompute(phrase.length); userEdit.current = false; logSearch(phrase, regularValueOfRows(cached), "gematria", { since }); }
      return undefined;
    }
    setProfile((current) => ({ ...current, loading: true, error: null }));
    const timer = window.setTimeout(async () => {
      try {
        const rows = await fetchNumberMethodProfile(phrase);
        if (rows.length) remember(profileCache, phrase, rows);
        if (id === requestRef.current) {
          setProfile({ loading: false, rows, error: null, expression: phrase });
          if (userEdit.current && rows.length) { recordCompute.current?.(); recordFirstCompute(phrase.length); userEdit.current = false; logSearch(phrase, regularValueOfRows(rows), "gematria", { since }); }
          else if (userEdit.current) { recordComputeEmpty(); userEdit.current = false; }
        }
      } catch (error) {
        if (id === requestRef.current) { setProfile({ loading: false, rows: [], error, expression: phrase }); if (userEdit.current) { recordComputeFailed("fetch_failed"); userEdit.current = false; } }
      }
    }, CALCULATOR_ROW_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [info.expression, info.hebrewApplicable, info.englishApplicable]);

  const canonicalSettled = Boolean(
    info.expression
    && clean(profile.expression) === info.expression
    && !profile.loading
    && !profile.error
    && profile.rows.length,
  );

  const preview = useMemo(() => buildCalculator2029FastPreview(draft), [draft]);

  const hebrewRows = useMemo(() => {
    if (!info.hebrewApplicable) return [];
    if (canonicalSettled) {
      return normalizeCalculatorMethods(
        filterProfileRowsForInput(profile.rows, info).filter((row) => !isEnglishMethodKey(row.methodKey)),
      );
    }
    return (preview.methods || []).map((row) => ({ ...row, label: row.displayLabel, category: "base" }));
  }, [info, canonicalSettled, profile.rows, preview]);

  const englishRows = useMemo(
    () => buildEnglishLaneRows(info.expression, canonicalSettled ? profile.rows : []),
    [info.expression, canonicalSettled, profile.rows],
  );

  return { draft, setDraft: changeDraft, info, profile, canonicalSettled, hebrewRows, englishRows };
}

// Letter ledger from the canonical trace RPC, one lazy fetch per expression+method.
export function useMethodLedger(selection) {
  const expression = selection?.expression || "";
  const methodKey = selection?.methodKey || "";
  const [state, setState] = useState({ key: null, loading: false, ledger: null, error: null });

  useEffect(() => {
    if (!expression || !methodKey) {
      setState({ key: null, loading: false, ledger: null, error: null });
      return undefined;
    }
    const key = expression + "::" + methodKey;
    const cached = ledgerCache.get(key);
    if (cached) {
      setState({ key, loading: false, ...cached, error: null });
      return undefined;
    }
    let alive = true;
    setState({ key, loading: true, ledger: null, error: null });
    fetchGematriaMethodTrace(methodKey, expression)
      .then((finding) => {
        if (!alive) return;
        const ledger = ledgerFromFinding(finding);
        // Keep the existing public trace with its ledger for the active illustration.
        const trace = finding?.projection?.dimensions?.trace || null;
        remember(ledgerCache, key, { ledger, trace });
        setState({ key, loading: false, ledger, trace, error: null });
      })
      .catch((error) => {
        if (alive) setState({ key, loading: false, ledger: null, error });
      });
    return () => { alive = false; };
  }, [expression, methodKey]);

  // Effects run after render. Never paint a previous expression for one frame.
  return state.key === (expression && methodKey ? expression + "::" + methodKey : null)
    ? state : { loading: Boolean(expression && methodKey), ledger: null, trace: null, error: null };
}
