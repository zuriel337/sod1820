// The ONE clickable gematria operand (ZURIEL 7.12.2026, binding rule for the whole site): wherever a gematria is shown, the EXPRESSION and the NUMBER are two separate controls
// and both open the SAME Number window (the shell's one `openNumber`), carrying the expression, its method and its result. This is the existing control of UnitGematria2029
// (its `words` and `num`), lifted into one place so every surface uses it; it owns NO calculation, NO method guess and NO look (a span keeps the surrounding text style).
//   - the method is passed ONLY when it is known (a registered engine method key/label); with no method the window opens on the number and the expression, and the engine
//     check stays an explicit step there: nothing is shown as verified here.
//   - a number that is not an exact integer (or is absent) is shown as plain text: never an invented control.
import React, { createContext, useCallback } from "react";
import { use2029Shell } from "./Sod2029Shell.jsx";

export const gemInteger2029 = value => {
  const n = typeof value === "string" && /^\d[\d,]*$/.test(value.trim()) ? Number(value.replace(/,/g, "")) : value;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};

/** The shell's openNumber call for one finding. `value` may be a number or a digits string. */
export function useGemOpen2029({ phrase = null, value = null, method = null } = {}) {
  const shell = use2029Shell();
  const exact = gemInteger2029(value);
  const text = phrase ? String(phrase).trim() : "";
  return useCallback(() => {
    if (!shell?.openNumber || exact == null) return;
    const subject = { type: "number", id: String(exact), label: String(exact), resultValue: exact };
    if (text) subject.expression = text;
    if (text && method) subject.method = String(method);
    shell.openNumber(subject);
  }, [shell, exact, text, method]);
}

const press = open => event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); open(); } };
// A click on a control opens its window and nothing else: inside a disclosure summary or a label it must not also toggle it (preventDefault), and it is not the click of a card around it.
const click = open => event => { event.preventDefault(); event.stopPropagation(); open(); };

/** The expression of a finding as a control. Without an exact number to open, it stays plain text. */
export function GemExpression2029({ phrase, value = null, method = null, children = null, phraseAttr = null, onOpen = null, ...rest }) {
  const shellOpen = useGemOpen2029({ phrase, value, method });
  // `onOpen`: a host whose expression has its OWN in-place opening (the Number page's lens, a topic row) keeps it; the control, the keyboard and the look stay the shared ones.
  const open = typeof onOpen === "function" ? onOpen : shellOpen;
  const live = gemInteger2029(value) != null;
  const shown = children ?? phrase;
  if (!live) return <>{shown}</>;
  return <span {...rest} {...(phraseAttr ? { [phraseAttr]: "true" } : null)} data-gem-operand="expression" role="button" tabIndex={0} style={{ cursor: "pointer", ...(rest.style || null) }}
    aria-label={`בדוק את הביטוי ${phrase}`} dir="rtl" onClick={click(open)} onKeyDown={press(open)}>{shown}</span>;
}

/** The number of a finding as a control (its expression and method travel with it). Not an exact integer: plain text. */
export function GemValue2029({ value, phrase = null, method = null, children = null, onOpen = null, ...rest }) {
  const shellOpen = useGemOpen2029({ phrase, value, method });
  const open = typeof onOpen === "function" ? onOpen : shellOpen;
  const exact = gemInteger2029(value);
  const shown = children ?? value;
  if (exact == null) return <>{shown}</>;
  return <span {...rest} data-gem={String(exact)} data-gem-operand="value" role="button" tabIndex={0} style={{ cursor: "pointer", ...(rest.style || null) }}
    aria-label={`בדוק את המספר ${exact}`} onClick={click(open)} onKeyDown={press(open)}>{shown}</span>;
}

// The binding rule reaches INSIDE a method stage (SpatialMethodStage2029, lazily loaded): a host that owns the Number window provides the controls through this context; no host, plain text.
export const StageOperandContext = createContext(null);

/** The stage's own expression and result as the same two controls: the value of `StageOperandContext` (SpatialMethodStage2029) for a host that owns the Number window. */
export const stageOperandFor2029 = phrase => (kind, children, { value, methodKey }) => kind === "expression"
  ? <GemExpression2029 phrase={phrase} value={value} method={methodKey}>{children}</GemExpression2029>
  : <GemValue2029 value={value} phrase={phrase} method={methodKey}>{children}</GemValue2029>;

/** expression = number, both controls (the shape of the compact display). */
export function GemEquation2029({ phrase, value, method = null }) {
  return <><GemExpression2029 phrase={phrase} value={value} method={method} /> = <GemValue2029 value={value} phrase={phrase} method={method} /></>;
}

/** The accessible text of a stretched cover (a card that is also a link or a button): its name as visually hidden TEXT, so it is found, read and named like the visible link it replaced. */
export const COVER_TEXT_STYLE_2029 = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
export const CoverText2029 = ({ children }) => <span style={COVER_TEXT_STYLE_2029}>{children}</span>;
