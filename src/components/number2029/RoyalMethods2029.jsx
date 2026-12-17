import React from "react";
import { royalPanes } from "../../lib/research/royalSelection2029.js";
import "./royalMethods2029.css";

// Frozen artwork from e5012821. This dictionary never determines availability,
// ordering, calculation or display labels. קדמי is the registry key for משולש.
const paths = Object.freeze({
  "סידורי": "M3 18H8V12H14V6H21 M4 12H5M10 6H11M17 18L21 14M17 14H21V18",
  "אתבש": "M3 5H6C12 5 12 19 18 19H21M18 16L21 19L18 22M3 19H6C12 19 12 5 18 5H21M18 2L21 5L18 8",
  "אלבם": "M4 5H20L17 2M20 5L17 8M20 19H4L7 16M4 19L7 22M8 10V14M12 10V14M16 10V14",
  "אטבח": "M3 6H21M3 18H21M5 6Q5 18 12 18Q19 18 19 6 M12 4V9M9 11L12 8L15 11",
  "אותיות אחרי": "M3 17V7M8 17V7M12 12H21M16 7L21 12L16 17",
  "אותיות לפני": "M21 17V7M16 17V7M12 12H3M8 7L3 12L8 17",
  "מילוי בלבד": "M12 2L21 7V17L12 22L3 17V7ZM8 10L12 8L16 10V14L12 16L8 14Z",
  "הכפלה": "M5 5L19 19M5 19L19 5M12 2V5M12 19V22M2 12H5M19 12H22",
  "משולש גדול": "M12 2L22 21H2ZM12 9L17 18H7ZM12 14V17",
  "מסתתר גדול": "M15 3A9.5 9.5 0 1 0 15 21A12 12 0 0 1 15 3ZM11 17V13M15 17V10M19 17V6",
  "מילוי דמילוי": "M12 2L21 7V17L12 22L3 17V7ZM12 7L17 10V15L12 18L7 15V10ZM7 10L12 13L17 10M12 13V18",
  "מילוי דמילוי גדול": "M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22M6 12L9 14V17L6 15ZM15 14L18 12V15L15 17Z",
  "הכפלה גדולה": "M4 4L20 20M4 20L20 4M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15",
  "ריבוע גדול": "M2 2H22V22H2ZM6 6H18V18H6ZM12 6V18M6 12H18",
  "משולש מילה": "M12 3L22 20H2ZM9 10H15M7 15H17M12 15V20",
  "משולש הפוך": "M2 4H22L12 22ZM7 13H17L12 4Z",
  "משולש מדרגות": "M3 21V16H8V11H13V6H18V3L22 21ZM3 21H22",
  "מילוי גדול": "M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22M12 8V3M9 6L12 3L15 6M6 12V16M18 12V16",
  "רגיל+מילוי": "M8 4L14 12L8 20L2 12ZM16 5L22 9V16L16 20L10 16V9ZM10 9L16 13L22 9M16 13V20",
  "רגיל+מסתתר": "M8 4L14 12L8 20L2 12ZM20 4A8 8 0 1 0 20 20Q12 12 20 4Z",
  "רגיל+משולש": "M8 4L14 12L8 20L2 12ZM15 4L22 19H8ZM12 12H18",
  "משולש מילה+משולש הפוך": "M3 3H21L12 12ZM12 12L21 21H3ZM7 7H17M7 17H17",
  "איק בכר": "M4 3H8V7H4ZM10 3H14V7H10ZM16 3H20V7H16ZM4 10H8V14H4ZM10 10H14V14H10ZM16 10H20V14H16ZM4 17H8V21H4ZM10 17H14V21H10ZM16 17H20V21H16Z",
  "אות רבתי": "M6 5C9 10 15 13 18 19M16 4L19 6L15 12M6 20L4 18L8 11M2 7V2H7M17 22H22V17",
  "מיקום האות": "M12 22Q4 13 4 9A8 8 0 1 1 20 9Q20 13 12 22ZM15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9",
  "מילוי בלבד גדול": "M12 2L21 7V17L12 22L3 17V7ZM7 16V13M12 17V10M17 16V7",
  "אטבח_רבנו_חנאל": "M3 5H21M3 16H21M5 5Q5 16 12 16Q19 16 19 5M12 3V9M8 20H16",
  "אטבח_רשי": "M3 5H21M3 16H21M5 5Q5 16 12 16Q19 16 19 5M12 3V9M7 20H11M13 20H17",
  "במדבר רבה": "M12 7Q7 3 2 5V19Q7 17 12 21Q17 17 22 19V5Q17 3 12 7V21M5 9L9 10M19 9L15 10M5 13L9 14M19 13L15 14",
  "אח״ס–בט״ע": "M3 6H21M3 12H21M3 18H21M5 4L19 20M5 20L19 4",
  "ערך הזמן": "M5 3H19M5 21H19M7 3V7L12 12L17 7V3M7 21V17L12 12L17 17V21M9 18H15",
  "en_ordinal": "M3 20L9 4L15 20M5 15H13M19 20V4L16 7M16 20H22",
  "en_full_reduction": "M3 20L9 4L15 20M5 15H13M19 4V17M16 14L19 18L22 14",
  "en_reverse_ordinal": "M3 4H14L3 20H14M21 4V20L18 17M18 4H23",
  "en_reverse_reduction": "M3 4H14L3 20H14M19 20V6M16 9L19 5L22 9",
  "רגיל": "M12 2 22 12 12 22 2 12Z M12 7 17 12 12 17 7 12Z",
  "מילוי": "M12 2 21 7 21 17 12 22 3 17 3 7Z M3 7 12 12 21 7 M12 12V22 M12 2V7",
  "גדול": "M3 19H21M5 16V9H9V16ZM10 16V5H14V16ZM15 16V2H19V16Z",
  "ריבוע": "M3 3H21V21H3Z M9 3V21M15 3V21M3 9H21M3 15H21",
  "משולש": "M12 2 22 20H2ZM7 11H17L12 20Z",
  "מסתתר": "M17 4A9 9 0 1 0 17 20A10 10 0 0 1 17 4Z M18 8V16M14 12H22"
});

export function MethodSymbol({ methodKey }) {
  const path = paths[methodKey === "קדמי" ? "משולש" : methodKey];
  if (typeof path !== "string") return null;
  return <svg className="rf-method-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}

export function MethodStrip({ label, expanded, onClick, panelId }) {
  return <button type="button" className="rf-strip" aria-label={`${expanded ? "סגירת" : "פתיחת"} פירוט שיטת ${label}`}
    aria-expanded={expanded} aria-controls={expanded ? panelId : undefined} onClick={onClick}>
    <svg width="16" height="8" viewBox="0 0 16 8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 1 8 6 14 1" /></svg>
  </button>;
}

export function MethodTabs({ id, tab, setTab }) {
  return <div className="rf-tabs" role="tablist" aria-label="פירוט השיטה" onKeyDown={event => {
    const i = royalPanes.findIndex(item => item.key === tab);
    const last = royalPanes.length - 1;
    const next = { Home: 0, End: last, ArrowLeft: i === last ? 0 : i + 1, ArrowRight: i === 0 ? last : i - 1 }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    setTab(royalPanes[next].key);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }}>
    {royalPanes.map(item => <button type="button" role="tab" key={item.key} id={`${id}-${item.key}`}
      aria-selected={tab === item.key} aria-controls={tab === item.key ? `${id}-panel` : undefined}
      tabIndex={tab === item.key ? 0 : -1} onClick={() => setTab(item.key)}>{item.label}</button>)}
  </div>;
}

export function RoyalLooks({ value, onChange }) {
  return <div className="rf-looks" role="group" aria-label="תצוגת המספר">
    <button type="button" aria-pressed={value === "sapphire"} onClick={() => onChange("sapphire")}>ספיר</button>
    <button type="button" aria-pressed={value === "observatory"} onClick={() => onChange("observatory")}>מצפה</button>
  </div>;
}


// Keep the archive's shared mark and name independent from model operation.
// The mark is shared art; the label stays whatever canonical name the surface already uses (the final naming of
// the Royal Intelligence and Raziel is deferred by ZURIEL, 17.12.2026).
export function RoyalHeading({ label }) {
  return <span className="rf-heading"><svg viewBox="0 0 72 72" width="60" height="60" aria-hidden="true"><g stroke="currentColor" fill="none" strokeWidth=".85"><circle cx="36" cy="36" r="27"/><circle cx="36" cy="36" r="32" strokeDasharray="1 4"/>{[0,45,90,135].map(x=><ellipse key={x} cx="36" cy="36" rx="12" ry="33" transform={'rotate('+x+' 36 36)'}/>)}</g><path fill="currentColor" d="M36 13Q38 34 59 36Q38 38 36 59Q34 38 13 36Q34 34 36 13"/></svg>
    <b>{label}</b>
  </span>;
}

const Product = React.lazy(() => import("./RoyalProduct2029.jsx"));
export function MethodProduct({ selection, trace, onTransfer }) {
  if (!selection || selection.previewOnly || selection.resultValue == null) return null;
  const { expression, methodKey, resultValue } = selection;
  return <React.Suspense fallback={null}>
    <Product key={JSON.stringify([expression, methodKey, resultValue])} expression={expression}
      methodKey={methodKey} value={resultValue} trace={trace} onTransfer={onTransfer} />
  </React.Suspense>;
}
