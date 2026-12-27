import React from "react";

// The small window under the tapped method square (ZURIEL 24.12.2026): what else stands at this value, visible at once.
// It shows the rows the stage already read for the value; choosing one is the stage's own selection.
export default function NumberPeek2029({ value, rows, loading, label, fmt, onSelect, onPage, onAll, onClose }) {
  const shown = rows.slice(0, 24);
  return <section className="rf-peek" aria-label={"עוד ב־" + fmt(value)}>
    <header>
      <h4>עוד ב־{fmt(value)}</h4>
      <small>{loading ? "טוען…" : rows.length ? rows.length + " ביטויים" : ""}</small>
      {onPage ? <button type="button" onClick={onPage}>לדף {fmt(value)} ←</button> : null}
      <button type="button" aria-label="סגירת החלון" onClick={onClose}>✕</button>
    </header>
    {loading ? <p role="status">טוען חיבורים…</p> : !rows.length ? <p>אין ביטויים נוספים להצגה בערך הזה.</p>
      : <div className="rf-peek-list">
        {shown.map((row) => <button type="button" key={row.phrase} onClick={() => onSelect(row)}>{row.phrase}<small>{row.items.map(label).join(" · ")}</small></button>)}
        {rows.length > shown.length ? <button type="button" onClick={onAll}>כל {rows.length} הביטויים ↓</button> : null}
      </div>}
  </section>;
}
