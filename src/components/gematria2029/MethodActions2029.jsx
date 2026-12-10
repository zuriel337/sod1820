import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useGemOpen2029 } from "../experience2029/GemOperand2029.jsx";
import {
  FILL_VARIANT_DEFAULT, FILL_VARIANT_LETTERS, FILL_VARIANT_OPTIONS, PRODUCT_KIND, buildFillVariantProduct, buildMethodProduct, buildVariantComparison,
  normalizeFillVariants, productToInput, selectProductRow,
} from "../../lib/research/methodProductExpansion2029.js";
import { accessAllows, resolveCalculatorAccess } from "../../lib/research/calculatorEligibility2029.js";
import PremiumGate2029, { PremiumTestBadge2029 } from "./PremiumGate2029.jsx";
import "./methodActions2029.css";

// The actions of an opened method detail (ZURIEL 10.12.2026, task 337 — the binding acceptance clause): the detail is not a display. By the method's REAL product it
// offers: move the exact phrase to the calculator's input line and continue; the Number page of the result; the canonical Number window; copy the phrase; continue with
// other methods; and back to the previous calculation without losing the context. Methods without a valid textual product show only the relevant actions.
// It computes nothing of its own (the product comes from the canonical gematria module, identity-checked), keeps no engine and opens no second navigation: the Number
// page link, the Number window (`useGemOpen2029`) and the page's input line are the existing mechanisms.
const clean = (value) => value == null ? "" : String(value).trim();
// Identified alternatives exist for the default fill spellings only; the "גדול" family values the SAME phrase differently, so it has no alternative of its own.
const VARIANT_METHODS = new Set(["מילוי", "מילוי דמילוי"]);

async function copyText(text) {
  const value = clean(text);
  if (!value) return false;
  try { await navigator.clipboard.writeText(value); return true; } catch { /* fall through to the selection copy below */ }
  try {
    const field = document.createElement("textarea");
    field.value = value; field.setAttribute("readonly", ""); field.style.position = "fixed"; field.style.opacity = "0";
    document.body.appendChild(field); field.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(field);
    return ok;
  } catch { return false; }
}

function Identity({ product }) {
  const proof = product?.identity;
  if (!proof) return null;
  if (proof.status !== "verified") return <p className="sod29-mact-check is-failed" role="status">✗ {product.note}</p>;
  if (proof.basis === "sum") return <p className="sod29-mact-check" role="status">✓ סכום השורות = {proof.computed} · זהה לערך שיטת {product.methodLabel}</p>;
  return <p className="sod29-mact-check" role="status">✓ {proof.basis === "gadol" ? "בערכי הסופיות" : "ברגיל"}: {product.phrase} = {proof.computed} · זהה לערך שיטת {product.methodLabel}</p>;
}

function Ledger({ ledger }) {
  if (!Array.isArray(ledger) || !ledger.length) return null;
  return <ol className="sod29-mact-ledger" aria-label="פירוט לכל אות">
    {ledger.map((seg, index) => <li key={`${seg.from}-${index}`}><b>{seg.from}</b><span>{seg.name}</span>{seg.val != null ? <i dir="ltr">{seg.val}</i> : null}</li>)}
  </ol>;
}

function FillVariants({ expression, methodKey, methodLabel, access, onTransfer, onCopy }) {
  const demiluy = /דמילוי/.test(methodKey);
  const [choice, setChoice] = useState(() => ({ ...FILL_VARIANT_DEFAULT }));
  const allowed = accessAllows(access);
  const variant = useMemo(() => allowed ? buildFillVariantProduct({ expression, variants: choice, demiluy }) : null, [allowed, expression, choice, demiluy]);
  const comparison = useMemo(() => allowed ? buildVariantComparison({ expression, demiluy }) : null, [allowed, expression, demiluy]);
  const present = FILL_VARIANT_LETTERS.filter((letter) => [...expression].includes(letter));
  if (!allowed) return <PremiumGate2029 access={access} compact />;
  return <details className="sod29-mact-variants" data-fill-variants>
    <summary>נוסחי מילוי חלופיים · {methodLabel} <PremiumTestBadge2029 access={access} /></summary>
    <p className="sod29-mact-note">נוסחים חלופיים מזוהים מהמודול הקנוני (ה, ו, ת). ברירת המחדל נשארת כפי שהיא; כל נוסח כאן הוא קלט מחקרי ואינו שיטה רשומה, ואינו משנה ערך שמור.</p>
    {present.length ? <div className="sod29-mact-choices">
      {present.map((letter) => <fieldset key={letter}>
        <legend>האות {letter}</legend>
        {FILL_VARIANT_OPTIONS[letter].map((option) => <label key={option} className="sod29-mact-radio">
          <input type="radio" name={`fv-${letter}`} value={option} checked={choice[letter] === option} onChange={() => setChoice((current) => normalizeFillVariants({ ...current, [letter]: option }))} />
          <span>{option}{option === FILL_VARIANT_DEFAULT[letter] ? " · ברירת מחדל" : ""}</span>
        </label>)}
      </fieldset>)}
    </div> : <p className="sod29-mact-note">בביטוי הזה אין אותיות עם נוסח חלופי מזוהה (ה, ו, ת).</p>}
    {variant && present.length ? <div className="sod29-mact-variant-result" data-fill-variant-result>
      <p className="sod29-mact-phrase" dir="rtl">{variant.phrase}</p>
      <p className="sod29-mact-check" role="status">{variant.isDefault ? `זהו נוסח ברירת המחדל · ${variant.value}` : `${variant.variantLabel} · ${variant.value} מול ${variant.defaultValue} בברירת המחדל (${variant.delta > 0 ? "+" : ""}${variant.delta})`}</p>
      <Ledger ledger={variant.ledger} />
      <div className="sod29-mact-row">
        <button type="button" className="r29-btn is-primary" disabled={!variant.transferable || variant.isDefault} onClick={() => onTransfer(productToInput(null, { variant }))}>העבר את הנוסח לשורת הקלט</button>
        <button type="button" className="r29-btn is-quiet" disabled={!variant.transferable} onClick={() => onCopy(variant.copyText)}>העתק נוסח</button>
      </div>
      {variant.isDefault ? <p className="sod29-mact-note">נוסח ברירת המחדל כבר מועבר מהכפתור הראשי של השיטה.</p> : null}
    </div> : null}
    {comparison?.rows?.length ? <section className="sod29-mact-compare" aria-label="השוואה בין נוסחי המילוי">
      <h4>השוואת נוסחים · המילה כולה <PremiumTestBadge2029 access={access} /></h4>
      <ul>
        {comparison.rows.map((row) => <li key={`${row.letter}-${row.option}`} className={row.isDefault ? "is-default" : ""}>
          <span>{row.letter} ← {row.option}{row.isDefault ? " · ברירת מחדל" : ""}</span><b dir="ltr">{row.value}</b><i dir="ltr">{row.delta === 0 ? "—" : (row.delta > 0 ? "+" : "") + row.delta}</i>
        </li>)}
      </ul>
    </section> : null}
  </details>;
}

export default function MethodActions2029({ expression, methodKey, methodLabel, resultValue, numberHref = null, onNumberOpen = null, productActions = null }) {
  const { isAdmin, loading: authLoading } = useAuth();
  const [rowId, setRowId] = useState(null);
  const [status, setStatus] = useState("");
  const shownRef = useRef("");
  const product = useMemo(() => ({ ...buildMethodProduct({ methodKey, expression, value: resultValue }), methodLabel }), [methodKey, expression, resultValue, methodLabel]);
  const chosen = product.kind === PRODUCT_KIND.ROWS ? selectProductRow(product, rowId) : null;
  const transfer = useMemo(() => productToInput(product, { rowId }), [product, rowId]);
  const current = chosen ? { phrase: chosen.row.phrase, value: chosen.rowValue } : { phrase: product.phrase || "", value: resultValue };
  const openWindow = useGemOpen2029({ phrase: expression, value: resultValue, method: methodKey });
  const altAccess = resolveCalculatorAccess("alternative_fill", { isAdmin, authLoading });
  const previous = productActions?.previous || null;

  // The path remembers WHAT was shown: the exact phrase of the product (once per method and expression), never a guess.
  useEffect(() => {
    const phrase = product.transferable ? (product.phrase || product.rows?.[product.rows.length - 1]?.phrase || "") : "";
    const key = `${expression}::${methodKey}::${phrase}`;
    if (!phrase || shownRef.current === key) return;
    shownRef.current = key;
    productActions?.onProduct?.({ expression, methodKey, methodLabel, value: resultValue, phrase });
  }, [product, expression, methodKey, methodLabel, resultValue, productActions]);

  const doCopy = async (text) => {
    const ok = await copyText(text);
    setStatus(ok ? `הועתק: ${clean(text)}` : "ההעתקה לא התאפשרה בדפדפן הזה");
  };
  const doTransfer = (move) => {
    if (!move || typeof productActions?.onTransfer !== "function") return;
    productActions.onTransfer({ ...move, fromExpression: expression, fromMethodKey: methodKey, fromMethodLabel: methodLabel, fromValue: resultValue });
    setStatus(`הועבר לשורת הקלט: ${move.text}`);
  };

  const textual = product.kind === PRODUCT_KIND.TEXT || product.kind === PRODUCT_KIND.ROWS;
  const copyValue = textual && product.transferable ? (chosen ? chosen.row.phrase : product.copyText) : product.copyText;

  return <section className="sod29-mact" data-experience-capability="method-actions" data-product-kind={product.kind} data-method-key={methodKey} aria-label={`פעולות על התוצר של ${methodLabel}`}>
    {textual ? <div className="sod29-mact-product">
      <small>{product.kind === PRODUCT_KIND.ROWS ? "שורות המשולש · כל שורה היא ביטוי תקף, בחירה אחת להעברה" : `הביטוי שנוצר · תוצר שיטת ${methodLabel}`}</small>
      {product.kind === PRODUCT_KIND.ROWS ? <div className="sod29-mact-rows" role="group" aria-label="שורות המשולש">
        {product.rows.map((row) => <button key={row.id} type="button" className="r29-chip sod29-mact-rowchip" aria-pressed={(chosen?.row.id || "") === row.id} onClick={() => setRowId(row.id)}>
          <span dir="rtl">{row.phrase}</span><b dir="ltr">{row.value}</b>
        </button>)}
      </div> : <p className="sod29-mact-phrase" dir="rtl" data-product-phrase>{product.phrase}</p>}
      {chosen ? <p className="sod29-mact-check" role="status" data-row-vs-total><b>ערך השורה שנבחרה: {chosen.rowValue}</b> · ערך המשולש הכולל: {chosen.totalValue}</p> : null}
      <Identity product={product} />
      {product.kind === PRODUCT_KIND.TEXT ? <Ledger ledger={product.ledger} /> : null}
    </div> : <div className="sod29-mact-product is-numeric">
      <small>תוצר שיטת {methodLabel}</small>
      {product.equation ? <p className="sod29-mact-phrase" dir="ltr" data-product-equation>{product.equation.text}</p> : <p className="sod29-mact-phrase" dir="ltr">{resultValue}</p>}
      <p className="sod29-mact-note" data-no-product>{product.kind === PRODUCT_KIND.NUMERIC ? product.note : "אין תוצר זמין."}</p>
    </div>}

    <div className="sod29-mact-row" role="group" aria-label="פעולות">
      {transfer ? <button type="button" className="r29-btn is-primary" data-action="transfer" onClick={() => doTransfer(transfer)}>{product.kind === PRODUCT_KIND.ROWS ? "העבר את השורה לשורת הקלט" : "העבר לשורת הקלט"}</button> : null}
      {numberHref ? <Link className="r29-btn is-quiet" data-action="number-page" to={numberHref} state={{ sodResearchIntent: "continue" }} onClick={(event) => onNumberOpen?.(event)}>דף המספר {resultValue}</Link> : null}
      <button type="button" className="r29-btn is-quiet" data-action="number-window" onClick={openWindow}>חלונית המספר</button>
      {copyValue ? <button type="button" className="r29-btn is-quiet" data-action="copy" onClick={() => doCopy(copyValue)}>{textual ? "העתק ביטוי" : "העתק משוואה"}</button> : null}
      <button type="button" className="r29-btn is-quiet" data-action="continue" onClick={() => productActions?.onContinueOthers?.()}>המשך בשיטות אחרות</button>
      {previous ? <button type="button" className="r29-btn is-quiet" data-action="back" onClick={() => productActions?.onReturn?.()}>↶ חזרה: {previous.label}</button> : null}
    </div>
    <p className="sod29-mact-status" role="status" aria-live="polite">{status}</p>

    {VARIANT_METHODS.has(methodKey) ? <FillVariants expression={expression} methodKey={methodKey} methodLabel={methodLabel} access={altAccess} onTransfer={doTransfer} onCopy={doCopy} /> : null}
  </section>;
}
