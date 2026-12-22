// Small hand-drawn visualisations of the command room (SVG, no chart library). Numbers are always also written as text.
import React, { useId, useState } from "react";
import { LEVELS } from "../../../lib/admin2029/adminRoom2029.js";

// Status is never colour alone: a mark, a word, and only then the hue.
const MARK = { critical: "!!", attention: "!", calm: "✓", unknown: "?" };
export function Level({ level }) {
  return <span className={`cr-level is-${level}`}><i aria-hidden="true">{MARK[level] || "…"}</i>{LEVELS[level]?.label || "קורא"}</span>;
}

const finite = list => (list || []).map(row => Number(row?.value)).filter(Number.isFinite);
export const dayLabel = day => /^\d{4}-\d{2}-\d{2}$/.test(day || "") ? `${Number(day.slice(8, 10))}.${Number(day.slice(5, 7))}` : String(day || "");

export function Spark({ series, width = 160, height = 40, tone = "a" }) {
  const values = finite(series);
  if (values.length < 2) return null;
  const max = Math.max(...values), min = Math.min(...values, 0);
  const x = i => (i / (values.length - 1)) * (width - 6) + 3;
  const y = v => height - 3 - ((v - min) / (max - min || 1)) * (height - 8);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  return <svg className={`cr-spark is-${tone}`} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true" preserveAspectRatio="none">
    <path className="cr-spark-area" d={`${line}L${x(values.length - 1)} ${height}L${x(0)} ${height}Z`} />
    <path className="cr-spark-line" d={line} />
    <circle cx={x(values.length - 1)} cy={y(values.at(-1))} r="3" />
  </svg>;
}

export function MiniBars({ series, height = 34 }) {
  const list = (series || []).filter(row => Number.isFinite(Number(row?.value)));
  if (!list.length) return null;
  const max = Math.max(1, ...list.map(row => Number(row.value)));
  return <span className="cr-bars" style={{ height }} aria-hidden="true" dir="ltr">
    {list.map((row, i) => <i key={`${row.day}-${i}`} style={{ height: `${Math.max(Number(row.value) ? 8 : 3, (Number(row.value) / max) * 100)}%` }} title={`${dayLabel(row.day)} · ${row.value}`} />)}
  </span>;
}

export function Parts({ parts }) {
  const list = (parts || []).filter(p => Number(p.value) > 0);
  const total = list.reduce((s, p) => s + Number(p.value), 0);
  if (!total) return null;
  return <span className="cr-parts">
    <span className="cr-parts-bar" aria-hidden="true">{list.map(p => <i key={p.label} data-tone={p.tone} style={{ flexGrow: Number(p.value) }} />)}</span>
    <span className="cr-parts-legend">{list.map(p => <span key={p.label} data-tone={p.tone}><i aria-hidden="true" />{p.label} <b>{p.value}</b></span>)}</span>
  </span>;
}

export function JobDots({ jobs }) {
  if (!jobs?.length) return null;
  const bad = jobs.filter(j => j.state === "fail").length, off = jobs.filter(j => j.state === "off").length;
  return <span className="cr-jobs">
    <span aria-hidden="true">{jobs.map(j => <i key={j.label} data-state={j.state} title={j.label} />)}</span>
    <span className="cr-jobs-legend">{jobs.length - bad - off} תקינות · {bad} כושלות · {off} כבויות</span>
  </span>;
}

export function Meter({ ratio, label }) {
  if (ratio == null || !Number.isFinite(ratio)) return null;
  const percent = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  return <span className="cr-meter">
    <span className="cr-meter-track" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
    <span>{label}: <b>{percent}%</b></span>
  </span>;
}

export function DomainViz({ domain }) {
  if (!domain) return null;
  if (domain.grid) return <JobDots jobs={domain.grid} />;
  if (domain.parts) return <Parts parts={domain.parts} />;
  if (domain.series && domain.seriesKind === "bars") return <MiniBars series={domain.series} />;
  if (domain.series) return <Spark series={domain.series} width={220} height={36} />;
  if (domain.meter != null) return <Meter ratio={domain.meter} label={domain.meterLabel} />;
  return null;
}

const niceMax = v => { if (!v) return 10; const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p * 2) / 2 * p; };

// The river of the day: entrances (filled) and visitors (line) on one scale; hover, touch or arrow keys read a day.
export function River({ rows }) {
  const [at, setAt] = useState(null);
  const gradient = useId();
  if (!rows?.length) return <p className="cr-muted">נתוני התנועה לא נקראו.</p>;
  const W = 1200, H = 280, left = 52, right = 14, top = 14, bottom = 30;
  const max = niceMax(Math.max(...rows.flatMap(r => [r.entrances || 0, r.visitors || 0])));
  const x = i => left + (rows.length < 2 ? 0 : (i / (rows.length - 1)) * (W - left - right));
  const y = v => top + (1 - (v || 0) / max) * (H - top - bottom);
  const line = key => rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r[key]).toFixed(1)}`).join("");
  const pick = event => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    setAt(Math.max(0, Math.min(rows.length - 1, Math.round(((px - left) / (W - left - right)) * (rows.length - 1)))));
  };
  const key = event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End", "Escape"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Escape") return setAt(null);
    const current = at ?? rows.length - 1;
    setAt(event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, current + (event.key === "ArrowRight" ? 1 : -1))));
  };
  const shown = at == null ? rows.at(-1) : rows[at];
  return <figure className="cr-river" dir="ltr">
    <figcaption className="cr-river-legend" dir="rtl">
      <span data-series="entrances"><i aria-hidden="true" />כניסות <b>{shown.entrances ?? "—"}</b></span>
      <span data-series="visitors"><i aria-hidden="true" />מבקרים <b>{shown.visitors ?? "—"}</b></span>
      <span className="cr-muted">{dayLabel(shown.day)}{shown.today ? " · היום (עדיין נספר)" : ""}</span>
    </figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" tabIndex={0} aria-label={`כניסות ומבקרים, ${rows.length} ימים. חצים לקריאת יום.`}
      onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)} onKeyDown={key}>
      <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="cr-river-stop-a" /><stop offset="1" className="cr-river-stop-b" />
      </linearGradient></defs>
      {[0, 0.5, 1].map(f => <line key={f} className="cr-grid" x1={left} x2={W - right} y1={y(max * f)} y2={y(max * f)} />)}
      <path className="cr-river-area" fill={`url(#${gradient})`} d={`${line("entrances")}L${x(rows.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} />
      <path className="cr-river-entrances" d={line("entrances")} />
      <path className="cr-river-visitors" d={line("visitors")} />
      {at != null ? <line className="cr-cursor" x1={x(at)} x2={x(at)} y1={top} y2={H - bottom} /> : null}
    </svg>
    <span className="cr-river-axis" aria-hidden="true">
      {[0, 0.5, 1].map(f => <span key={f} style={{ top: `${(y(max * f) / H) * 100}%` }}>{Math.round(max * f).toLocaleString("he-IL")}</span>)}
    </span>
    <span className="cr-river-days" aria-hidden="true"><span>{dayLabel(rows[0].day)}</span><span>{dayLabel(rows[Math.floor(rows.length / 2)].day)}</span><span>{dayLabel(rows.at(-1).day)}</span></span>
    {at != null ? <span className="cr-river-dot is-entrances" aria-hidden="true" style={{ left: `${(x(at) / W) * 100}%`, top: `${(y(rows[at].entrances) / H) * 100}%` }} /> : null}
    {at != null ? <span className="cr-river-dot is-visitors" aria-hidden="true" style={{ left: `${(x(at) / W) * 100}%`, top: `${(y(rows[at].visitors) / H) * 100}%` }} /> : null}
  </figure>;
}

// One domain's series at full size (the source panel): bars from zero, or a line with its own labelled floor and ceiling.
// Pointer or arrow keys read one point; the same numbers are offered as a table below it.
export function Trend({ series, kind, label, format = v => Number(v).toLocaleString("he-IL") }) {
  const list = (series || []).filter(row => Number.isFinite(Number(row?.value)));
  const [at, setAt] = useState(null);
  if (list.length < 2) return null;
  const values = list.map(row => Number(row.value));
  const bars = kind === "bars";
  const max = Math.max(...values), min = bars ? 0 : Math.min(...values);
  const W = 600, H = 170, top = 8, bottom = 8;
  const step = W / list.length;
  const x = i => bars ? i * step + step / 2 : 4 + (i / (list.length - 1)) * (W - 8);
  const y = v => top + (1 - (v - min) / (max - min || 1)) * (H - top - bottom);
  const shown = list[at ?? list.length - 1];
  const read = event => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setAt(Math.max(0, Math.min(list.length - 1, bars ? Math.floor(ratio * list.length) : Math.round(ratio * (list.length - 1)))));
  };
  const key = event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    setAt(v => Math.max(0, Math.min(list.length - 1, (v ?? list.length - 1) + (event.key === "ArrowRight" ? 1 : -1))));
  };
  return <figure className="cr-trend">
    <figcaption><span>{label}</span><b aria-live="polite">{dayLabel(shown.day)} · {format(shown.value)}</b></figcaption>
    <div className="cr-trend-plot" dir="ltr">
      <span className="cr-trend-scale" aria-hidden="true"><span>{format(max)}</span><span>{format(min)}</span></span>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" tabIndex={0} aria-label={`${label}. חצים לקריאת נקודה.`}
        onPointerMove={read} onPointerDown={read} onPointerLeave={() => setAt(null)} onKeyDown={key}>
        <line className="cr-grid" x1="0" x2={W} y1={H - bottom} y2={H - bottom} />
        {bars ? list.map((row, i) => <rect key={`${row.day}-${i}`} className={i === at ? "is-at" : undefined} x={x(i) - step * 0.36} width={step * 0.72}
          y={y(Number(row.value))} height={Math.max(0, H - bottom - y(Number(row.value)))} rx="3" />)
          : <path className="cr-trend-line" d={list.map((row, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(Number(row.value)).toFixed(1)}`).join("")} />}
        {at != null ? <line className="cr-cursor" x1={x(at)} x2={x(at)} y1={top} y2={H - bottom} /> : null}
      </svg>
    </div>
    <details className="cr-trend-table"><summary>הנתונים כטבלה</summary>
      <table><tbody>{list.map((row, i) => <tr key={`${row.day}-${i}`}><th scope="row">{dayLabel(row.day)}</th><td dir="ltr">{format(row.value)}</td></tr>)}</tbody></table>
    </details>
  </figure>;
}
