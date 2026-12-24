// 337 · רציפות מחקרית: כל מספר מחקרי וכל ביטוי שווה גימטריה פותחים את חלונית המספר הקנונית, ומחזירים בדיוק למקום שממנו יצאו.
// אין כאן חלונית, מנוע או מאגר: הפקדים הם GemOperand2029, הפתיחה היא openNumber של המסגרת, והמקור נשמר ב־Research Context הקיים.
import React, { createContext, useContext, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { numberExpressionFocusHref, parseNumberExpressionFocus } from "../../lib/research/numberExpressionFocus.js";
import { isNumberPagePath } from "../../lib/research/numberPageAddress.js";
import { researchTextParts2029 } from "../../lib/research/researchTextNumbers2029.js";
import "./researchNumbers2029.css";

const ordinary = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

// הפתיחה הישירה של חלונית המספר, שהמסגרת כבר מציעה מתוך המחשבון המהיר. ביטוי ממשיך לפתוח את החישוב שלו.
const openWindow = (shell, subject) => (shell?.openCapability ? shell.openCapability("number", subject, { window: true }) : shell?.openNumber?.(subject));

/** הרשומה שממנה פותחים: פונקציה שמקבלת {value, phrase, method}, שומרת את המקור ואת כתובת החזרה, ומחזירה את פרטי המקור לחלונית. */
export const NumberOrigin2029 = createContext(null);
/** מזהה הרשומה שהמספר יושב בה. אותו מספר מופיע בהרבה רשומות, והחזרה צריכה למצוא את זה שנלחץ. */
export const NumberPlace2029 = createContext("");

// מספר פותח את חלונית המספר, וביטוי את החישוב שלו. bare = נלחץ המספר עצמו: הביטוי והשיטה נשמרים במקור, והחלונית נפתחת על המספר.
export function useOpenNumber2029() {
  const shell = use2029Shell(), origin = useContext(NumberOrigin2029);
  return ({ value, phrase = null, method = null, bare = false }) => {
    const source = origin?.({ value, phrase, method }) || null;
    const subject = { type: "number", id: String(value), label: String(value), resultValue: value, ...source };
    if (bare || !phrase) openWindow(shell, subject);
    else shell?.openNumber?.({ ...subject, expression: phrase, ...(method ? { method } : {}) });
  };
}

/** מספר שעומד לבדו (מדליון, שורת מספרים): קישור אמיתי לדף המספר, ובלחיצה רגילה החלונית נפתחת במקום. */
export function NumberLink2029({ value, phrase = null, method = null, children, live = true, ...rest }) {
  const open = useOpenNumber2029(), place = useContext(NumberPlace2029);
  return <Link data-world-return-control={place ? `n-${place}-${value}` : undefined} {...rest} to={numberExpressionFocusHref(value, { expression: phrase, method })} data-number-open={value} tabIndex={live ? undefined : -1} aria-haspopup="dialog" aria-label={rest["aria-label"] || `פתיחת חלונית המספר ${value}`}
    onClick={(event) => { if (!ordinary(event)) return; event.preventDefault(); event.stopPropagation(); open({ value, phrase, method, bare: true }); }}>{children ?? <span dir="ltr">{value}</span>}</Link>;
}

/** טקסט של רשומה, כלשונו. numbers = המספרים שרשומים עליה; שאר המספרים נלחצים רק כשנכתבו בשוויון או "בגימטריה". */
export function ResearchText2029({ text, numbers, sum = false, live = true }) {
  const open = useOpenNumber2029(), key = numbers ? [...numbers].join() : "";
  const parts = useMemo(() => (live ? researchTextParts2029(text, { numbers: numbers || [], sum }) : null), [text, key, sum, live]);
  if (!parts) return text ?? null;
  return parts.map((part, i) => {
    if (part.value == null) return <React.Fragment key={i}>{part.text}</React.Fragment>;
    const go = () => open({ ...part, bare: !part.expression }), Tag = part.expression ? GemExpression2029 : GemValue2029;
    return <Tag key={i} phrase={part.phrase || null} value={part.value} method={part.method || null} onOpen={go} className="rn29">{part.text}</Tag>;
  });
}

// מספר שמוצג בתוך קישור לדף המספר: יש בקישור רכיב שכל תוכנו הוא המספר, או שהקישור נושא ביטוי ושיטה. "דף המספר 45" הוא כניסה מפורשת לדף ונשאר כזה.
function shownNumber(link, pressed) {
  let address; try { address = new URL(link.href, window.location.origin); } catch { return null; }
  if (address.origin !== window.location.origin || !isNumberPagePath(address.pathname)) return null;
  const value = Number(decodeURIComponent(address.pathname.replace(/\/$/, "").split("/").at(-1)));
  if (!Number.isSafeInteger(value) || value < 1) return null;
  const is = (node) => node.textContent.trim().replace(/,/g, "") === String(value);
  if (!is(link) && ![...link.querySelectorAll("*")].some(is)) return null;
  const focus = is(link) || is(pressed) ? null : parseNumberExpressionFocus(address.search); // נלחץ המספר עצמו: חלונית המספר, ולא חישוב הביטוי
  return { value, phrase: focus?.expression || null, method: focus?.method || null };
}

/** לדפים קיימים (טופיק, עולם, גלריות): הקישורים נשארים כפי שהם, ורק לחיצה רגילה על מספר פותחת את החלונית במקום. except = קישור שכבר יש לו פתיחה משלו. */
export function NumbersInPlace2029({ except = "" }) {
  const shell = use2029Shell(), openNumber = shell?.openNumber, openCapability = shell?.openCapability;
  useEffect(() => {
    if (!openNumber) return undefined;
    const click = (event) => {
      if (event.defaultPrevented || !ordinary(event)) return;
      const link = event.target.closest?.(".sod29-main a[href]");
      if (!link || link.target === "_blank" || link.closest(`[data-number-page],[data-number-open]${except && `,${except}`}`)) return;
      const hit = shownNumber(link, event.target);
      if (!hit) return;
      event.preventDefault(); event.stopPropagation();
      const subject = { type: "number", id: String(hit.value), label: String(hit.value), resultValue: hit.value };
      if (hit.phrase) openNumber({ ...subject, expression: hit.phrase, ...(hit.method ? { method: hit.method } : {}) });
      else openWindow({ openNumber, openCapability }, subject);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [openNumber, openCapability, except]);
  return null;
}
