import React, { useMemo, useState } from 'react';
import { MethodSymbol } from '../gematria2029/RoyalMethods2029.jsx';
import "../experience2029/royal2029.css";
import './numberCrossGraph2029.css';

// Hidden crossings as the approved dot table with a thread (ZURIEL 24.12.2026): the same rows, methods and values the list
// showed, one column per method, and the thread of a pair opens under its row. It computes nothing and reads nothing:
// selection stays with the page (partner and ray), so switching modes or coming back keeps it.
const strength = (n) => (n > 3 ? 'חזקה במיוחד' : n === 3 ? 'חזקה' : 'בינונית');
const HEIGHT = 208;

function Thread({ text, row, k, label, tone, fmt, onK }) {
  const n = row.methods.length;
  const x = (i) => 360 * (n - i - 0.5) / n; // the first method stands on the right
  return <div className="nxg-thread" style={{ height: HEIGHT }}>
    <svg viewBox={'0 0 360 ' + HEIGHT} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="nxg-beam" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="0" y2="162"><stop className="nxg-from" /><stop offset="1" className="nxg-to" /></linearGradient></defs>
      {row.methods.map((m, i) => <path key={m.methodKey} d={`M180 44 C180 72 ${x(i)} 40 ${x(i)} 104 C${x(i)} 168 180 136 180 164`} fill="none" stroke="url(#nxg-beam)" strokeWidth={k === m.methodKey ? 4.5 : 2.5} vectorEffect="non-scaling-stroke" />)}
    </svg>
    <strong className="nxg-word nxg-top">{text}</strong>
    <strong className="nxg-word nxg-bottom">{row.partner}</strong>
    {row.methods.map((m, i) => <button type="button" key={m.methodKey} className="nxg-bead" style={{ '--family': tone(m.methodKey), left: (x(i) / 3.6) + '%', width: `min(112px, ${Math.floor(100 / n) - 2}%)` }}
      aria-pressed={k === m.methodKey} onClick={() => onK(m)}>
      <MethodSymbol methodKey={m.methodKey} /><span>{label(m)}</span><b>{fmt(m.value)}</b></button>)}
  </div>;
}

export default function NumberCrossGraph2029({ text, crossings, label, tone, fmt, open, onName, onDot, onThread, actions }) {
  const [only, setOnly] = useState(null);
  const { cols, rows } = useMemo(() => {
    const seen = new Map();
    for (const c of crossings) for (const m of c.methods) {
      const at = seen.get(m.methodKey) || { method: m, count: 0 };
      at.count += 1;
      seen.set(m.methodKey, at);
    }
    return {
      cols: [...seen.values()].sort((a, b) => (b.method.methodKey === 'רגיל') - (a.method.methodKey === 'רגיל') || b.count - a.count).map((s) => s.method),
      rows: [...crossings].sort((a, b) => b.methods.length - a.methods.length),
    };
  }, [crossings]);
  if (!rows.length) return null;
  const filter = cols.some((c) => c.methodKey === only) ? only : null;
  const shown = filter ? rows.filter((r) => r.methods.some((m) => m.methodKey === filter)) : rows;
  return <div className="nxg" role="group" aria-label={'טבלת ההצלבות של ' + text}>
    <div className="nxg-scroll"><div className="nxg-table" style={{ '--cols': cols.length }}>
      <div className="nxg-row nxg-head">
        <span className="nxg-corner">נפגשים עם</span>
        {cols.map((col) => <button type="button" key={col.methodKey} style={{ '--family': tone(col.methodKey) }} aria-pressed={filter === col.methodKey}
          aria-label={'סינון לפי ' + label(col) + ' · ' + fmt(col.value)} onClick={() => setOnly(filter === col.methodKey ? null : col.methodKey)}>
          <MethodSymbol methodKey={col.methodKey} /><small>{label(col)}</small><b>{fmt(col.value)}</b></button>)}
      </div>
      {shown.map((row) => {
        const at = cols.map((col, i) => (row.methods.some((m) => m.methodKey === col.methodKey) ? i : -1)).filter((i) => i >= 0);
        const isOpen = open?.peer === row.partner;
        return <React.Fragment key={row.partner}>
          <div className={'nxg-row' + (isOpen ? ' is-open' : '')} data-rank={Math.min(4, row.methods.length)}>
            <button type="button" className="nxg-name" aria-expanded={isOpen} aria-label={row.partner + ' · הצלבה ' + strength(row.methods.length) + ' · ' + row.methods.length + ' שיטות'} onClick={() => onName(row)}>{row.partner}<small aria-hidden="true">{strength(row.methods.length)} · {row.methods.length} שיטות</small></button>
            {at.length > 1 && <i className="nxg-line" aria-hidden="true" style={{ gridColumn: (at[0] + 2) + ' / ' + (at[at.length - 1] + 3), '--span': at[at.length - 1] - at[0] + 1 }} />}
            {cols.map((col, i) => {
              const m = row.methods.find((x) => x.methodKey === col.methodKey);
              return m ? <button type="button" key={col.methodKey} className="nxg-dot" style={{ '--family': tone(col.methodKey), gridColumn: i + 2 }}
                aria-pressed={isOpen && open.m.methodKey === m.methodKey} aria-label={row.partner + ' · ' + label(m) + ' ' + fmt(m.value)} onClick={() => onDot(row, m)}><i /></button>
                : <span key={col.methodKey} style={{ gridColumn: i + 2 }} />;
            })}
          </div>
          {isOpen && <div className="nxg-open">
            <Thread text={text} row={row} k={open.m.methodKey} label={label} tone={tone} fmt={fmt} onK={(m) => onThread(row, m)} />
            {actions?.(row, open.m)}
          </div>}
        </React.Fragment>;
      })}
    </div></div>
  </div>;
}
