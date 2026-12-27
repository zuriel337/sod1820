// Preview only: the current "hidden crossings" block, and the owner's choice (dot table + thread), on real 358/878 data (crossings.json).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MethodSymbol } from '../../../../src/components/gematria2029/RoyalMethods2029.jsx';
import DATA from './crossings.json';

const THEME = { '--s29-page': '#0B0907', '--s29-panel': '#17120E', '--s29-panel-soft': '#211A13', '--s29-line': 'rgba(212,175,55,0.18)', '--s29-line-strong': 'rgba(212,175,55,0.38)', '--s29-accent': '#315DD5', '--s29-accent-text': '#A8C7FF', '--s29-warm-accent': '#DEBD77', '--s29-ink': '#F5F5F0', '--s29-muted': '#C6C6C1', '--s29-control-min': '44px', '--s29-font-ui': "Rubik,'Noto Sans Hebrew',Arial,sans-serif", '--s29-motion': '180ms' };
// the method colours of the number page (FusionNumberStage2029)
const ink = ['#448ddf', '#16c2aa', '#ab40c5', '#4a74ff', '#ea3162', '#d98232'];
const tones = { 'רגיל': 0, 'מילוי': 1, 'מסתתר': 2, 'קדמי': 3, 'ריבוע': 4, 'גדול': 5 };
const tone = key => ink[tones[key] ?? (key.includes('מילוי') ? 1 : key.includes('משולש') ? 3 : key.includes('ריבוע') ? 4 : 0)];
const fmt = n => n.toLocaleString('en-US');
const strength = n => (n > 3 ? 'חזקה במיוחד' : n === 3 ? 'חזקה' : 'בינונית');
const family = k => ({ '--family': tone(k) });

function useWide() {
  const read = () => (window.innerWidth >= 1200 ? 3 : window.innerWidth >= 820 ? 2 : 1);
  const [cols, setCols] = useState(read);
  useEffect(() => { const on = () => setCols(read()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  return cols;
}

function Head({ set }) {
  return <>
    <h3>✧ הצלבות נסתרות</h3>
    <div className="rf-line"><strong>{set.text}</strong><span>{set.crossings.length} הצלבות</span></div>
  </>;
}

// The same actions the block has today, for whatever is chosen.
function Ops({ pick, say }) {
  if (!pick) return null;
  return <>
    <div className="rf-ops x-ops">
      <button type="button" onClick={say}>חקירת {pick.partner} ←</button>
      {pick.k && <button type="button" onClick={say}>הצג את {pick.k} בהמחשה</button>}
      <button type="button" onClick={say}>איסוף הצמד</button>
      <button type="button" className="rf-violet" onClick={say}>ניתוח בינה מלאכותית</button>
    </div>
  </>;
}
const Seven = ({ say }) => <div className="x-tail"><button type="button" onClick={say}>איסוף הבחירה להשוואה</button><details className="rf-seven"><summary>שבע דרכי חקירה</summary></details></div>;

/* ---------- today ---------- */
function Beam({ text, partner, method }) {
  return <div className="rf-beam">
    <div className="rf-line"><strong>{text}</strong><strong>{partner}</strong></div>
    <div className="rf-figure"><svg viewBox="0 0 340 203" fill="none" aria-hidden="true">
      <defs><linearGradient id="rf-beam841"><stop stopColor="#75dcff" /><stop offset="1" stopColor="#d4af37" /></linearGradient></defs>
      {[-25, 0, 25].map(a => <ellipse key={a} cx="170" cy="105" rx="150" ry="50" transform={'rotate(' + a + ' 170 105)'} stroke="currentColor" opacity=".35" />)}
      <path className="rf-flow" d="M60 5 Q74 75 170 103 Q266 75 280 5" stroke="url(#rf-beam841)" strokeWidth="2.5" />
      <path d="M170 48 218 102 170 156 122 102Z" fill="var(--rf-pane)" stroke="var(--rf-g)" />
    </svg><strong><small>{method.label}</small>{fmt(method.value)}<small>ערך משותף</small></strong></div>
  </div>;
}
function Today({ set, say }) {
  const [open, setOpen] = useState(null);
  const pick = open ? { partner: open.partner, k: open.m.label } : { partner: set.crossings[0].partner };
  return <section className="rf-section x-today"><Head set={set} />
    {set.crossings.map(c => <div key={c.partner} className="rf-peer" data-rank={Math.min(4, c.methods.length)}>
      <button type="button" aria-pressed={pick.partner === c.partner} onClick={() => setOpen(open?.partner === c.partner ? null : { partner: c.partner, m: c.methods[0] })}>{c.partner}<small>{strength(c.methods.length)} · {c.methods.length}</small></button>
      <div>{c.methods.map(m => <button type="button" key={m.k} aria-pressed={open?.partner === c.partner && open.m.k === m.k} onClick={() => setOpen({ partner: c.partner, m })}><small><MethodSymbol methodKey={m.k} /> {m.label}</small><b>{fmt(m.value)}</b></button>)}</div>
      {open?.partner === c.partner && <div className="rf-beam-holder"><Beam text={set.text} partner={c.partner} method={open.m} /></div>}
    </div>)}
    <Ops pick={pick} say={say} /><Seven say={say} />
  </section>;
}

/* ---------- shared derivations ---------- */
function shape(set) {
  const count = new Map(), value = new Map(), label = new Map();
  for (const c of set.crossings) for (const m of c.methods) { count.set(m.k, (count.get(m.k) || 0) + 1); value.set(m.k, m.value); label.set(m.k, m.label); }
  const cols = [...count.keys()].sort((a, b) => (b === 'רגיל') - (a === 'רגיל') || count.get(b) - count.get(a)).map(k => ({ k, label: label.get(k), value: value.get(k), count: count.get(k) }));
  return { cols, rows: [...set.crossings].sort((a, b) => b.methods.length - a.methods.length) };
}

/* ---------- the thread: one pair, one strand for every shared method ---------- */
const H = 208;
function Lens({ text, row, k, onK }) {
  const n = row.methods.length;
  const x = i => 360 * (n - i - .5) / n; // the first method stands on the right
  return <div className="xc" style={{ height: H }}>
    <svg className="xc-arcs" viewBox={'0 0 360 ' + H} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="xc-beam" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="0" y2="162"><stop stopColor="#d4af37" /><stop offset="1" stopColor="#75dcff" /></linearGradient></defs>
      {row.methods.map((m, i) => <path key={m.k} className="xc-arc" d={`M180 44 C180 72 ${x(i)} 40 ${x(i)} 104 C${x(i)} 168 180 136 180 164`} fill="none" stroke="url(#xc-beam)" strokeWidth={k === m.k ? 4.5 : 2.5} vectorEffect="non-scaling-stroke" />)}
    </svg>
    <strong className="xc-word xc-top">{text}</strong>
    <strong className="xc-word xc-bottom">{row.partner}</strong>
    {row.methods.map((m, i) => <button type="button" key={m.k} className="xc-bead" style={{ ...family(m.k), left: (x(i) / 3.6) + '%', width: `min(112px, ${Math.floor(100 / n) - 3}%)` }} aria-pressed={k === m.k} onClick={() => onK(k === m.k ? undefined : m.k)}>
      <MethodSymbol methodKey={m.k} /><span>{m.label}</span><b>{fmt(m.value)}</b></button>)}
  </div>;
}

/* ---------- the choice: the dot table is the list; a tap opens the thread right under that row ---------- */
function Both({ set, say }) {
  const { cols, rows } = useMemo(() => shape(set), [set]);
  const wide = useWide();
  const [pick, setPick] = useState(null), [only, setOnly] = useState(null);
  const hold = useRef(null);
  const shown = only ? rows.filter(r => r.methods.some(m => m.k === only)) : rows;
  const size = Math.ceil(shown.length / Math.min(wide, shown.length || 1));
  const tables = Array.from({ length: Math.ceil(shown.length / size) }, (_, i) => shown.slice(i * size, (i + 1) * size));
  const keep = el => { const row = el.closest('.xa-row') || el.closest('.xa-open').previousElementSibling; hold.current = { row, top: row.getBoundingClientRect().top }; };
  const tap = (el, partner, k) => { keep(el); setPick(p => (p?.partner === partner && (!k || p.k === k) ? null : { partner, k })); };
  // the tapped row stays where it was (an open thread above may have closed), and its thread is scrolled into view
  useLayoutEffect(() => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    window.scrollBy(0, h.row.getBoundingClientRect().top - h.top);
    const panel = h.row.nextElementSibling;
    if (panel?.classList.contains('xa-open')) {
      const over = panel.getBoundingClientRect().bottom - window.innerHeight;
      if (over > 0) window.scrollBy(0, Math.min(over, h.row.getBoundingClientRect().top));
    }
  }, [pick]);
  return <section className="rf-section"><Head set={set} />
    <div className="xa-tables">{tables.map((part, t) => <div key={t} className="xa" style={{ '--cols': cols.length }}>
      <div className="xa-row xa-head"><span className="xa-corner">{rows[0].methods.length > 2 ? 'מהחזקה לחלשה' : 'נפגשים עם'}</span>
        {cols.map(col => <button type="button" key={col.k} style={family(col.k)} aria-pressed={only === col.k} onClick={() => { setPick(null); setOnly(only === col.k ? null : col.k); }} aria-label={'רק ' + col.label + ' ' + col.value}>
          <MethodSymbol methodKey={col.k} /><small>{col.label}</small><b>{fmt(col.value)}</b></button>)}</div>
      {part.map(r => {
        const at = cols.map((col, i) => (r.methods.some(m => m.k === col.k) ? i : -1)).filter(i => i >= 0);
        const open = pick?.partner === r.partner;
        return <React.Fragment key={r.partner}>
          <div data-rank={Math.min(4, r.methods.length)} className={'xa-row' + (open ? ' on' : '')}>
            <button type="button" className="xa-name" aria-expanded={open} onClick={e => tap(e.currentTarget, r.partner)}>{r.partner}</button>
            <i className="xa-line" aria-hidden="true" style={{ gridColumn: (at[0] + 2) + ' / ' + (at[at.length - 1] + 3), '--span': at[at.length - 1] - at[0] + 1 }} />
            {cols.map((col, i) => (at.includes(i)
              ? <button type="button" key={col.k} className="xa-dot" style={{ ...family(col.k), gridColumn: i + 2 }} aria-pressed={open && pick.k === col.k} aria-label={r.partner + ' · ' + col.label + ' ' + fmt(col.value)} onClick={e => tap(e.currentTarget, r.partner, col.k)}><i /></button>
              : <span key={col.k} style={{ gridColumn: i + 2 }} />))}
          </div>
          {open && <div className="xa-open">
            <button type="button" className="xa-close" aria-label="סגירת החוט" onClick={e => tap(e.currentTarget, r.partner)}>✕</button>
            <Lens text={set.text} row={r} k={pick.k} onK={k => setPick({ partner: r.partner, k })} />
            <Ops pick={{ partner: r.partner, k: r.methods.find(m => m.k === pick.k)?.label }} say={say} />
          </div>}
        </React.Fragment>;
      })}
    </div>)}</div>
    <Seven say={say} />
  </section>;
}

const VIEWS = [
  ['both', 'א + חוט', Both, 'לחיצה על שם או על נקודה פותחת את החוט מתחת לשורה. לחיצה נוספת סוגרת.'],
  ['today', 'היום', Today, 'שורה לכל שותף, והערכים נכתבים שוב בכל שורה.'],
];

export default function App() {
  const [view, setView] = useState('both'), [i, setI] = useState(0), [note, setNote] = useState('');
  const set = DATA[i];
  const [, name, View, about] = VIEWS.find(v => v[0] === view);
  const shown = useRef(), today = useRef(), [h, setH] = useState([0, 0]);
  useLayoutEffect(() => {
    const read = () => setH([shown.current?.offsetHeight || 0, today.current?.offsetHeight || 0]);
    const o = new ResizeObserver(read);
    for (const r of [shown, today]) if (r.current) o.observe(r.current);
    read();
    return () => o.disconnect();
  }, [view, i]);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 2500); return () => clearTimeout(t); }, [note]);
  const say = () => setNote('הפעולה לא מחוברת בפריוויו.');
  return <div className="sod29-root closed-shell native-frame surface-number number-page-route royal-shell x-root" data-royal-mode="royal" data-room="number" data-light="dark" data-illumination="3" data-scene="one" data-placement="center" style={THEME}>
    <div className="sod29-number-page" data-fusion-page="true"><section className="sod29-number-hero"><div className="rf-number">
      <header className="x-head">
        <nav aria-label="חלופות">{VIEWS.map(v => <button type="button" key={v[0]} aria-pressed={view === v[0]} onClick={() => setView(v[0])}>{v[1]}</button>)}</nav>
        <div className="x-sets" role="group" aria-label="ביטוי לדוגמה">{DATA.map((d, j) => <button type="button" key={d.text} aria-pressed={i === j} onClick={() => setI(j)}>{d.text}<small>{d.root}</small></button>)}</div>
        <p>{about}</p>
        <p className="x-height">{view === 'today' ? <>גובה: <b>{fmt(h[0])}</b></> : <>גובה: <b>{fmt(h[0])}</b> · היום: {fmt(h[1])}</>}</p>
      </header>
      <div ref={shown}><View key={view + i} set={set} say={say} /></div>
      {/* the current block, out of sight, only to measure its height at this width */}
      <div className="x-measure" aria-hidden="true" inert=""><div ref={today}><Today key={i} set={set} say={say} /></div></div>
    </div></section></div>
    {note && <p className="x-toast" role="status">{note}</p>}
  </div>;
}
