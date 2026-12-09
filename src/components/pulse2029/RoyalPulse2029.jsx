import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { readAdaptivePulse, readRecentNumbersPulse } from "../../lib/researchPulse2029.js";
import {
  buildRoyalPulse2029, ROYAL_PULSE_FEED_TITLES_2029, ROYAL_PULSE_FILTERS_2029,
} from "../../lib/research/royalPulseModel2029.js";
import "./royalPulse2029.css";

// Royal Pulse — ported from the MagicPath source (project 481004656454152192, component 481360121063161856, revision 481363649978572800).
// ONE reusable component for the whole site; it is embedded in the calculator only for now (ZURIEL 9.12.2026). Modes:
//   "compact" — the strip + the rotating feed (the calculator host)       "board" — orbit, medallions and detail       "insight" — the same pulse, compared on one measure
// Real data only: everything comes from the one public reader (research_pulse_2029) through the pure model; there is no demo prop, no demo
// figure and no invented series. It writes no measurement (the site's existing writers count the page views that links lead to), exposes no
// private search (the server filters eligible public phrases) and is lazy-loaded by its slot, so it adds nothing to the shell.
// Motion is transform/opacity only, finite where decorative, and stops when hidden, paused, focused or under reduced motion.
const fmt = value => Number(value).toLocaleString("he-IL");
const ROTATE_MS = 4200;

// Shared read: the adaptive window (metrics, searches, content, sections) and the 30-day list (recently opened numbers), both from the reader's cache.
// A reader may be injected (tests, other hosts); a failed read is "no data", never a stale or fake figure.
export function useRoyalPulse2029({ readWindow = readAdaptivePulse, readNumbers = readRecentNumbersPulse } = {}) {
  const [state, setState] = useState({ status: "loading", pulse: null });
  useEffect(() => {
    let live = true;
    Promise.all([readWindow().catch(() => null), readNumbers().catch(() => null)]).then(([windowRead, numbersRead]) => {
      if (!live) return;
      const pulse = buildRoyalPulse2029(windowRead, numbersRead);
      setState({ status: pulse.metrics.length || pulse.feed.length ? "ready" : "empty", pulse });
    });
    return () => { live = false; };
  }, [readWindow, readNumbers]);
  return state;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

// The two-bar comparison drawn from the server's own halves (d.trend): the only "series" the reader really has. Nothing is drawn without it.
function TrendBars({ delta }) {
  if (!delta) return null;
  const top = Math.max(delta.recent, delta.earlier, 1);
  return <div className="rp-halves" role="img" aria-label={`מחצית אחרונה ${fmt(delta.recent)} · מחצית קודמת ${fmt(delta.earlier)}`}>
    {[["קודמת", delta.earlier], ["אחרונה", delta.recent]].map(([name, value], index) => <div key={name}>
      <span>{fmt(value)}</span><i style={{ height: Math.max(4, value / top * 100) + "%", animationDelay: index * 55 + "ms" }} /><small>{name}</small>
    </div>)}
  </div>;
}

function FeedGlyph({ kind }) {
  return <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">
    {kind === "search" ? <><circle cx="12" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="m17 16 6 6" stroke="currentColor" strokeWidth="1.5" /></>
      : kind === "number" ? <><path d="M14 3 25 14 14 25 3 14Z" fill="none" stroke="currentColor" strokeWidth="1.3" /><circle cx="14" cy="14" r="3" fill="currentColor" /></>
        : kind === "content" ? <path d="M6 4h12l4 4v16H6zM10 12h8M10 16h8M10 20h5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          : <path d="M2 14h6l3-8 5 15 4-7h6" fill="none" stroke="currentColor" strokeWidth="1.5" />}
  </svg>;
}

export function RoyalPulseFeed2029({ items, compact = false }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // the visitor's own pause / a manual step
  const [held, setHeld] = useState(false);     // keyboard focus is inside the feed: it holds still while it is being read, and resumes when focus leaves
  const [filter, setFilter] = useState("all");
  const [visible, setVisible] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const reduced = useReducedMotion();
  const root = useRef(null);
  const rows = useMemo(() => items.filter(x => filter === "all" || x.kind === filter), [items, filter]);

  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setTabHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (paused || held || reduced || !visible || tabHidden || rows.length < 2) return undefined;
    const timer = setTimeout(() => setIndex(i => (i + 1) % rows.length), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [paused, held, reduced, visible, tabHidden, index, rows.length]);

  const row = rows[index % Math.max(rows.length, 1)];
  const advance = step => { setPaused(true); setIndex(i => (i + step + rows.length) % Math.max(rows.length, 1)); };
  const stopped = paused || held || reduced;
  if (!items.length) return null;
  return <section ref={root} className={"rp-feed " + (compact ? "rp-feed-compact" : "rp-feed-wide") + (stopped ? " rp-feed-paused" : "")} aria-label="זרם פעילות"
    onFocusCapture={() => setHeld(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false); }} data-royal-pulse-feed>
    <div className="rp-feed-head">
      <span className="rp-feed-light" aria-hidden="true" />
      <strong>פעילות באתר</strong>
      <small>נתונים ציבוריים מאושרים</small>
      <button type="button" className="rp-feed-pause" aria-label={paused ? "המשך החלפה" : "השהה החלפה"} aria-pressed={paused} onClick={() => setPaused(value => !value)} disabled={reduced}>{stopped ? "▷" : "Ⅱ"}</button>
    </div>
    {row ? <div className="rp-feed-track" aria-live="off">
      <div className="rp-energy" aria-hidden="true" />
      <Link key={row.id} className="rp-feed-entry" to={row.href}>
        <FeedGlyph kind={row.kind} />
        <span><small>{ROYAL_PULSE_FEED_TITLES_2029[row.kind]}</small><b dir="auto">{row.label}</b></span>
        <span className="rp-feed-meta">{row.recency ? <small>{row.recency}</small> : null}{row.level ? <small>{row.level}</small> : null}</span>
        <span className="rp-feed-arrow" aria-hidden="true">↗</span>
      </Link>
      <div className="rp-feed-navigation">
        <button type="button" aria-label="פריט קודם" onClick={() => advance(-1)}>‹</button>
        <button type="button" aria-label="פריט הבא" onClick={() => advance(1)}>›</button>
      </div>
    </div> : null}
    {!compact ? <>
      <div className="rp-feed-filters">{ROYAL_PULSE_FILTERS_2029.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => { setFilter(key); setIndex(0); setPaused(true); }}>{label}</button>)}</div>
      <div className="rp-feed-list">{rows.slice(0, 6).map(x => <Link key={x.id} to={x.href}><FeedGlyph kind={x.kind} /><b dir="auto">{x.label}</b><small>{x.level || ROYAL_PULSE_FEED_TITLES_2029[x.kind]}</small></Link>)}</div>
    </> : null}
  </section>;
}

function Orbit({ items, current, select }) {
  const uid = useId().replace(/:/g, "");
  const coords = items.map((item, i) => ({ item, x: 180 + Math.cos(-Math.PI / 2 + i * Math.PI * 2 / items.length) * 126, y: 157 + Math.sin(-Math.PI / 2 + i * Math.PI * 2 / items.length) * 116 }));
  const selected = items.find(item => item.id === current) || items[0];
  if (!selected) return null;
  return <div className="rp-orbit rp-motion">
    <svg viewBox="0 0 360 314" className="rp-orbit-svg" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={uid + "g"}><stop stopColor="var(--rp-sapphire)" stopOpacity=".62" /><stop offset="1" stopColor="var(--rp-sapphire)" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="180" cy="157" rx="177" ry="152" fill={`url(#${uid}g)`} />
      {[42, 66, 91, 117, 139].map((n, i) => <ellipse key={n} cx="180" cy="157" rx={n} ry={n * .91} stroke={i === 1 ? "var(--rp-gold)" : "var(--rp-blue)"} opacity={i === 1 ? .5 : .3} fill="none" strokeDasharray={i % 2 ? "3 6" : "none"} />)}
      {coords.map(({ item, x, y }) => <g key={item.id}>
        <path d={`M180 157 Q${(180 + x) / 2 + 12} ${(157 + y) / 2 - 12} ${x} ${y}`} fill="none" stroke={item.id === current ? "var(--rp-gold)" : "var(--rp-blue)"} strokeWidth={item.id === current ? 1.7 : .8} opacity={item.id === current ? .9 : .45} />
        <circle cx={x} cy={y} r={item.id === current ? 23 : 18} stroke={item.id === current ? "var(--rp-gold)" : "var(--rp-blue)"} opacity=".7" fill="var(--rp-disc)" />
        {item.id === current ? <circle className="rp-halo" cx={x} cy={y} r="26" stroke="var(--rp-gold)" strokeWidth=".8" fill="none" /> : null}
      </g>)}
      <circle cx="180" cy="157" r="54" fill="var(--rp-disc)" stroke="var(--rp-gold)" strokeWidth=".8" />
      <circle cx="180" cy="157" r="49" stroke="var(--rp-blue)" strokeDasharray="2 5" fill="none" />
      <circle className="rp-halo" cx="180" cy="157" r="59" stroke="var(--rp-gold)" strokeOpacity=".55" fill="none" />
    </svg>
    {coords.map(({ item, x, y }) => <button key={item.id} type="button" className={"rp-node" + (item.id === current ? " active" : "")} style={{ left: x / 360 * 100 + "%", top: y / 314 * 100 + "%" }} onClick={() => select(item.id)} aria-label={item.name} aria-pressed={item.id === current}>
      <span aria-hidden="true">{item.glyph}</span><small>{item.name}</small>
    </button>)}
    <div className="rp-orbit-center"><small>{selected.name}</small><strong>{fmt(selected.value)}</strong><span>{selected.metric}</span></div>
  </div>;
}

// A quiet link to /stats when the reader has nothing above its privacy floor (never an empty box, never a zero).
function Quiet({ children = "דופק האתר" }) {
  return <div className="rp-strip"><Link className="rp-strip-quiet" to="/stats"><span className="rp-pulsemark" aria-hidden="true"><PulseMark /></span><span>{children}</span><span aria-hidden="true">↗</span></Link></div>;
}
const PulseMark = () => <svg viewBox="0 0 44 20" aria-hidden="true" focusable="false"><path d="M1 11H11L15 3 21 18 27 7 30 11H43" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function RoyalPulse2029({ mode = "compact", section = "calculator", read, className = "" }) {
  const state = useRoyalPulse2029(read);
  const { pulse } = state;
  const [active, setActive] = useState(section);
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => { setActive(section); setExpanded(false); }, [section]);
  const metrics = pulse?.metrics || [];
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => {
      if (step >= metrics.length - 1) { setPlaying(false); return; }
      const at = metrics.findIndex(item => item.id === active);
      setActive(metrics[(at + 1) % metrics.length].id);
      setStep(step + 1);
    }, 3600);
    return () => clearTimeout(timer);
  }, [playing, step, active, metrics]);

  const label = "דופק האתר";
  if (state.status === "loading") return <div className={`rp-shell rp-${mode} rp-loading ${className}`} dir="rtl" aria-busy="true" data-royal-pulse={mode} role="status" aria-label="טוען את דופק האתר"><div className="rp-strip rp-skeleton" /></div>;
  if (state.status === "empty" || !metrics.length && !pulse?.feed.length) return <div className={`rp-shell rp-${mode} ${className}`} dir="rtl" data-royal-pulse={mode}><Quiet>{label}</Quiet></div>;

  const m = metrics.find(item => item.id === active) || metrics[0];
  const choose = id => { setActive(id); setPlaying(false); setStep(0); };
  const period = pulse.period || "";
  const delta = m?.delta || null;

  if (mode === "compact") {
    return <section className={`rp-shell r29 rp-compact ${className}`} dir="rtl" aria-label={label} data-royal-pulse="compact">
      {m ? <div className="rp-strip">
        <button type="button" className="rp-strip-trigger" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          <span className="rp-pulsemark" aria-hidden="true"><PulseMark /></span>
          <span className="rp-strip-label">{m.name}<small>{period}</small></span>
          <b>{fmt(m.value)}</b>
          <span className="rp-strip-unit">{m.unit}</span>
          <span className="rp-chevron" aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>
        </button>
        <Link className="rp-strip-link" to="/stats" aria-label="כל הסטטיסטיקות"><span aria-hidden="true">↗</span></Link>
      </div> : <Quiet>{label}</Quiet>}
      <RoyalPulseFeed2029 items={pulse.feed} compact />
      {expanded && m ? <div className="rp-compact-detail">
        <div className="rp-caption">{m.metric} · {period}</div>
        {delta ? <div className="rp-trend"><span className={delta.percent < 0 ? "down" : "up"}>{delta.percent >= 0 ? "+" : ""}{delta.percent}%</span> מחצית אחרונה מול הקודמת</div> : null}
        <TrendBars delta={delta} />
        <div className="rp-chips">{metrics.map(item => <button key={item.id} type="button" className="r29-btn is-quiet is-dense" aria-pressed={m.id === item.id} onClick={() => choose(item.id)}>{item.name}</button>)}</div>
        <div className="rp-detail-bottom"><span>אירועים מצטברים, לא ספירת אנשים</span><Link to={m.href}>למדור ↗</Link></div>
      </div> : null}
    </section>;
  }

  return <section className={`rp-shell r29 rp-${mode === "insight" ? "insight" : "board"} ${className}`} dir="rtl" aria-label={label} data-royal-pulse={mode}>
    {mode === "insight" ? <>
      <h3>עומק הפעילות · כל מדור במדד שלו</h3>
      {metrics.map(item => {
        const d = item.delta;
        const top = d ? Math.max(d.recent, d.earlier, 1) : 1;
        return <div className="rp-compare-row" key={item.id}>
          <span>{item.name}<small>{item.unit}</small></span>
          <div>{d ? <><i style={{ width: d.recent / top * 100 + "%" }} /><i style={{ width: d.earlier / top * 100 + "%" }} /></> : <i style={{ width: "100%" }} />}</div>
          <b>{fmt(item.value)}</b>
        </div>;
      })}
      <small>זהב: מחצית אחרונה · כחול: מחצית קודמת, כשהשרת מחשב השוואה. אין השוואה בין יחידות שונות.</small>
    </> : <>
      <div className="rp-head">
        <div><span className="rp-overline">סוד 1820 · פעילות במדורים</span><h2><span aria-hidden="true">✦</span> {label}</h2><small>{period}{pulse.stale ? " · המדידה אינה עדכנית" : ""}</small></div>
        <button type="button" className="rp-play" aria-pressed={playing} onClick={() => { setPlaying(value => !value); setStep(0); }}>{playing ? "Ⅱ השהה" : "▷ סייר במדורים"}</button>
      </div>
      <RoyalPulseFeed2029 items={pulse.feed} />
      {m ? <div className="rp-composition">
        <Orbit items={metrics} current={m.id} select={choose} />
        <div className="rp-detail" key={m.id}>
          <div className="rp-detail-title"><span aria-hidden="true">{m.glyph}</span><div><small>{m.name} · {period}</small><h3>{m.metric}</h3></div></div>
          <strong className="rp-hero-number">{fmt(m.value)}</strong>
          <div className="rp-trend">{delta ? <><span className={delta.percent < 0 ? "down" : "up"}>{delta.percent >= 0 ? "+" : ""}{delta.percent}%</span> מחצית אחרונה מול הקודמת</> : "אין השוואה זמינה במדד הזה"}</div>
          <TrendBars delta={delta} />
          <div className="rp-detail-bottom"><span>אירועים מצטברים · לא ספירת אנשים</span><Link to={m.href}>כניסה למדור ↗</Link></div>
        </div>
      </div> : null}
      <div className="rp-medallions" style={{ gridTemplateColumns: `repeat(${Math.max(metrics.length, 1)},minmax(0,1fr))` }}>
        {metrics.map(item => <button key={item.id} type="button" aria-pressed={m?.id === item.id} onClick={() => choose(item.id)}>
          <div className="rp-medallion-icon" aria-hidden="true">{item.glyph}</div><small>{item.name}</small><b>{fmt(item.value)}</b><span>{item.unit}</span>
        </button>)}
      </div>
      <footer className="rp-footer"><span>אותו דופק · כל מדור במדד שלו</span><Link to="/stats">כל הסטטיסטיקות ↗</Link></footer>
    </>}
  </section>;
}
