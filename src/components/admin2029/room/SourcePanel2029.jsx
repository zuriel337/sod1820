// Every number leads here: what it is, its breakdown, its series, and its real source (reader, table, owning law, read time),
// then the existing place where one acts on it. A side drawer on desktop, a bottom sheet on a phone; focus stays inside; Esc closes.
import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { showValue, usd } from "../../../lib/admin2029/adminRoom2029.js";
import { gateById } from "../../../lib/admin2029/adminTree2029.js";
import { JobDots, Level, Meter, Parts, Trend } from "./RoomViz2029.jsx";

const readText = iso => iso && Number.isFinite(Date.parse(iso))
  ? new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })
  : "לא נקרא";

export default function SourcePanel2029({ domain, onClose, onGate, onTool, returnTo }) {
  const box = useRef(null);
  useEffect(() => {
    if (!domain) return undefined;
    const before = returnTo || document.activeElement;
    box.current?.querySelector("[data-cr-close]")?.focus();
    const key = event => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      if (event.key !== "Tab" || !box.current) return;
      const items = [...box.current.querySelectorAll("button,a[href],summary,[tabindex]:not([tabindex='-1'])")].filter(el => !el.disabled && el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); if (before?.isConnected) before.focus?.(); };
  }, [domain?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!domain) return null;
  const format = domain.format === "usd" ? v => usd(v) : v => Number(v).toLocaleString("he-IL", { maximumFractionDigits: 2 });
  return <div className="cr-veil" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="cr-panel" role="dialog" aria-modal="true" aria-labelledby="cr-panel-title" ref={box} data-admin-source={domain.id}>
      <header className="cr-panel-head">
        <span className="r29-medal cr-medal" data-level={domain.level} aria-hidden="true"><NavigationIcon2029 name={domain.icon} size={24} /></span>
        <div>
          <h2 id="cr-panel-title">{domain.label}</h2>
          {domain.fact ? null : <Level level={domain.level} />}
        </div>
        <button type="button" className="r29-btn is-quiet is-icon cr-close" onClick={onClose} data-cr-close="true" aria-label="סגירה">✕</button>
      </header>
      <p className="cr-panel-figure"><span dir="ltr">{showValue(domain)}</span><small>{domain.unit}</small></p>
      {domain.secondary ? <p className="cr-panel-secondary">{domain.secondary}</p> : null}
      {domain.why ? <p className="cr-panel-why">{domain.why}</p> : null}

      {domain.series ? <Trend series={domain.series} kind={domain.seriesKind} label={domain.seriesLabel} format={format} /> : null}
      {domain.parts ? <Parts parts={domain.parts} /> : null}
      {domain.grid ? <JobDots jobs={domain.grid} /> : null}
      {domain.meter != null ? <Meter ratio={domain.meter} label={domain.meterLabel} /> : null}

      {domain.details?.length ? <dl className="cr-details">{domain.details.map((row, i) => <div key={`${row.label}-${i}`}>
        <dt>{row.href ? <Link to={row.href} onClick={onClose}><bdi>{row.label}</bdi></Link> : <bdi>{row.label}</bdi>}</dt>
        <dd><bdi>{row.value}</bdi></dd>
      </div>)}</dl> : null}

      <section className="cr-source" aria-label="המקור">
        <h3>המקור האמיתי</h3>
        <dl>
          <div><dt>קורא</dt><dd dir="ltr">{domain.source.reader}</dd></div>
          <div><dt>נתונים</dt><dd dir="ltr">{domain.source.table}</dd></div>
          <div><dt>החוק שבבעלות</dt><dd dir="ltr">{domain.source.law}</dd></div>
          <div><dt>נקרא ב־</dt><dd>{readText(domain.source.readAt)}</dd></div>
        </dl>
      </section>

      <div className="r29-btn-group cr-panel-actions">
        {(domain.actions || []).map(action => action.to
          ? <Link key={action.label} className="r29-btn is-quiet" to={action.to} onClick={onClose}>{action.label}</Link>
          : <button type="button" key={action.label} className="r29-btn is-quiet" onClick={() => { onClose(); action.tool ? onTool(action.tool) : onGate(action.gate, action.type); }}>{action.label}</button>)}
        {(domain.actions || []).some(action => action.gate === domain.gate) ? null
          : <button type="button" className="r29-btn is-gold" onClick={() => { onClose(); onGate(domain.gate); }}>לשער {gateById(domain.gate)?.short}</button>}
      </div>
    </aside>
  </div>;
}
