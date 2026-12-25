// Shared pieces for the admin gates (loaded with the gates only).
import React, { useEffect, useRef, useState } from "react";

// One read with its own state. A failure is "לא נקרא", never zero; the previous reading stays until the new one answers.
export function useAdminRead(read, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null, startedAt: Date.now() });
  const version = useRef(0);
  useEffect(() => {
    const mine = ++version.current;
    setState(current => ({ ...current, loading: true, error: null, startedAt: Date.now() }));
    Promise.resolve().then(read).then(data => {
      if (version.current !== mine) return;
      setState({ loading: false, data: data ?? null, error: data == null ? new Error("לא נקרא") : null, readAt: new Date().toISOString() });
    }).catch(error => { if (version.current === mine) setState(current => ({ ...current, loading: false, error })); });
    return () => { version.current++; };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

// Operation Visibility Law, inside a panel: real stage + seconds, sticky while scrolling.
export function Reading({ label }) {
  const started = useRef(Date.now());
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(v => v + 1), 1000); return () => clearInterval(id); }, []);
  return <div className="adm29-reading" role="status" aria-live="polite" data-admin-reading="true">
    <span className="adm29-reading-bar" aria-hidden="true" />
    <span>{label} · {Math.floor((Date.now() - started.current) / 1000)} שניות</span>
  </div>;
}

export function ReadState({ state, label, children }) {
  if (state.loading && state.data == null) return <Reading label={label} />;
  if (state.error && state.data == null) return <p className="adm29-warn" role="alert" data-admin-read-failed="true">לא ניתן לקרוא כרגע: {label}. הנתון אינו ידוע; אין בכך הוכחה לאפס.</p>;
  return <>{state.loading ? <Reading label={`${label} (מרענן)`} /> : null}{children(state.data)}</>;
}

// A quiet line that opens in its place. What is inside is built (and read) only once it is opened, so a gate shows its work and not its whole depth.
export function Fold({ title, id, start = false, seek = false, onOpen, children }) {
  const [open, setOpen] = useState(start), seen = useRef(false), node = useRef(null);
  useEffect(() => { if (open && !seen.current) { seen.current = true; onOpen?.(); } }, [open, onOpen]);
  useEffect(() => { if (seek) node.current?.scrollIntoView({ block: "start" }); }, [seek]);   // asked for by the address: bring it into view
  return <details ref={node} className="adm29-fold" data-admin-fold={id} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{title}</summary>{open ? <div className="adm29-fold-body">{typeof children === "function" ? children() : children}</div> : null}
  </details>;
}

export const fmt = value => value == null || value === "" || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString("he-IL");
export const when = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
export const pct = value => value == null || !Number.isFinite(Number(value)) ? "—" : `${(Number(value) * 100).toLocaleString("he-IL", { maximumFractionDigits: 1 })}%`;

export function Stat({ label, value, hint }) {
  return <span className="adm29-stat"><b dir="ltr">{value}</b><span>{label}{hint ? ` · ${hint}` : ""}</span></span>;
}

export function Bars({ rows, valueKey, labelKey = "day", highlight = null }) {
  const list = Array.isArray(rows) ? rows : [];
  const max = Math.max(1, ...list.map(row => Number(row?.[valueKey]) || 0));
  return <div className="adm29-bars" role="img" aria-label={`גרף ${list.length} ימים`}>
    {list.map(row => <span key={row[labelKey]} className={row[labelKey] === highlight ? "today" : ""}
      style={{ height: `${Math.max(2, Math.round(((Number(row?.[valueKey]) || 0) / max) * 100))}%` }}
      title={`${row[labelKey]} · ${fmt(row[valueKey])}`} />)}
  </div>;
}

// Generic label/number rows for reader payloads whose exact field names vary (first text field + first number field).
export function KeyRows({ rows, limit = 10, empty = "אין נתונים בקריאה הזו." }) {
  const list = (Array.isArray(rows) ? rows : []).slice(0, limit);
  if (!list.length) return <p className="adm29-note">{empty}</p>;
  return <ul className="adm29-rows">{list.map((row, index) => {
    const entries = Object.entries(row || {});
    const label = entries.find(([, v]) => typeof v === "string")?.[1] ?? `#${index + 1}`;
    const value = entries.find(([, v]) => typeof v === "number")?.[1];
    return <li key={`${label}:${index}`}><span><bdi>{label}</bdi></span><span className="adm29-num">{fmt(value)}</span></li>;
  })}</ul>;
}
