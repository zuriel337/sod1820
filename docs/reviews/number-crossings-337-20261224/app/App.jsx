// Preview only: the current "hidden crossings" block and three graphical alternatives, on real 358/878 data (crossings.json).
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
  const pick = open ? { partner: open.partner, k: open.m.k } : { partner: set.crossings[0].partner };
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
  const rows = [...set.crossings].sort((a, b) => b.methods.length - a.methods.length);
  const groups = new Map();
  for (const c of rows) {
    const keys = cols.filter(col => c.methods.some(m => m.k === col.k));
    const id = keys.map(col => col.k).join('|');
    if (!groups.has(id)) groups.set(id, { id, methods: keys, partners: [] });
    groups.get(id).partners.push(c.partner);
  }
  return { cols, rows, groups: [...groups.values()].sort((a, b) => b.methods.length - a.methods.length || b.partners.length - a.partners.length) };
}

/* ---------- A: dot table. Each shared value is written once, at the top of its column. ---------- */
function Dots({ set, say }) {
  const { cols, rows } = useMemo(() => shape(set), [set]);
  const wide = useWide();
  const [pick, setPick] = useState(null), [only, setOnly] = useState(null);
  const shown = only ? rows.filter(r => r.methods.some(m => m.k === only)) : rows;
  const size = Math.ceil(shown.length / Math.min(wide, shown.length || 1));
  const tables = Array.from({ length: Math.ceil(shown.length / size) }, (_, i) => shown.slice(i * size, (i + 1) * size));
  return <section className="rf-section"><Head set={set} />
    <div className="xa-tables">{tables.map((part, t) => <div key={t} className="xa" style={{ '--cols': cols.length }}>
      <div className="xa-row xa-head"><span className="xa-corner">{strength(rows[0].methods.length) === 'בינונית' ? 'נפגשים עם' : 'מהחזקה לחלשה'}</span>
        {cols.map(col => <button type="button" key={col.k} style={family(col.k)} aria-pressed={only === col.k} onClick={() => setOnly(only === col.k ? null : col.k)} aria-label={'רק ' + col.label + ' ' + col.value}>
          <MethodSymbol methodKey={col.k} /><small>{col.label}</small><b>{fmt(col.value)}</b></button>)}</div>
      {part.map(r => {
        const at = cols.map((col, i) => (r.methods.some(m => m.k === col.k) ? i : -1)).filter(i => i >= 0);
        return <div key={r.partner} data-rank={Math.min(4, r.methods.length)} className={'xa-row' + (pick?.partner === r.partner ? ' on' : '')}>
          <button type="button" className="xa-name" aria-pressed={pick?.partner === r.partner} onClick={() => setPick({ partner: r.partner })}>{r.partner}</button>
          <i className="xa-line" aria-hidden="true" style={{ gridColumn: (at[0] + 2) + ' / ' + (at[at.length - 1] + 3), '--span': at[at.length - 1] - at[0] + 1 }} />
          {cols.map((col, i) => (at.includes(i)
            ? <button type="button" key={col.k} className="xa-dot" style={{ ...family(col.k), gridColumn: i + 2 }} aria-pressed={pick?.partner === r.partner && pick.k === col.k} aria-label={r.partner + ' · ' + col.label + ' ' + fmt(col.value)} onClick={() => setPick({ partner: r.partner, k: col.k })}><i /></button>
            : <span key={col.k} style={{ gridColumn: i + 2 }} />))}
        </div>;
      })}
    </div>)}</div>
    <Ops pick={pick} say={say} /><Seven say={say} />
  </section>;
}

/* ---------- B: bridges. Partners that share the same values stand under one bridge. ---------- */
function Bridges({ set, say }) {
  const { groups } = useMemo(() => shape(set), [set]);
  const [pick, setPick] = useState(null);
  return <section className="rf-section"><Head set={set} />
    <div className="xb">{groups.map(g => <div key={g.id} className="xb-group" data-rank={Math.min(4, g.methods.length)}>
      <div className="xb-bridge">
        <span className="xb-count"><b>{g.partners.length}</b><small>{strength(g.methods.length)}</small></span>
        <div className="xb-chain">{g.methods.map(m => <button type="button" key={m.k} style={family(m.k)} aria-pressed={!!pick && pick.group === g.id && pick.k === m.k} onClick={() => setPick({ group: g.id, partner: pick?.group === g.id ? pick.partner : g.partners[0], k: m.k })}>
          <MethodSymbol methodKey={m.k} /><small>{m.label}</small><b>{fmt(m.value)}</b></button>)}</div>
      </div>
      <div className="xb-chips">{g.partners.map(p => <button type="button" key={p} aria-pressed={pick?.partner === p} onClick={() => setPick({ group: g.id, partner: p })}>{p}</button>)}</div>
    </div>)}</div>
    <Ops pick={pick} say={say} /><Seven say={say} />
  </section>;
}

/* ---------- C: the thread. One large drawing of the chosen pair; the others are one tap away. ---------- */
const H = 208;
function Thread({ set, say }) {
  const { rows } = useMemo(() => shape(set), [set]);
  const [at, setAt] = useState(0), [k, setK] = useState(null);
  const row = rows[at], n = row.methods.length;
  const go = i => { setAt((i + rows.length) % rows.length); setK(null); };
  const x = i => 360 * (n - i - .5) / n; // the first method stands on the right
  return <section className="rf-section"><Head set={set} />
    <div className="xc" style={{ height: H }}>
      <svg className="xc-arcs" viewBox={'0 0 360 ' + H} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="xc-beam" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="0" y2="162"><stop stopColor="#d4af37" /><stop offset="1" stopColor="#75dcff" /></linearGradient></defs>
        {row.methods.map((m, i) => <path key={row.partner + m.k} className="xc-arc" d={`M180 44 C180 72 ${x(i)} 40 ${x(i)} 104 C${x(i)} 168 180 136 180 164`} fill="none" stroke="url(#xc-beam)" strokeWidth={k === m.k ? 4.5 : 2.5} vectorEffect="non-scaling-stroke" />)}
      </svg>
      <strong className="xc-word xc-top">{set.text}</strong>
      <strong className="xc-word xc-bottom" aria-live="polite">{row.partner}</strong>
      {row.methods.map((m, i) => <button type="button" key={m.k} className="xc-bead" style={{ ...family(m.k), left: (x(i) / 3.6) + '%', width: `min(112px, ${Math.floor(100 / n) - 3}%)` }} aria-pressed={k === m.k} onClick={() => setK(k === m.k ? null : m.k)}>
        <MethodSymbol methodKey={m.k} /><span>{m.label}</span><b>{fmt(m.value)}</b></button>)}
    </div>
    <div className="xc-step"><button type="button" onClick={() => go(at - 1)} aria-label="ההצלבה הקודמת">→</button><span>{at + 1} מתוך {rows.length} · {strength(n)}</span><button type="button" onClick={() => go(at + 1)} aria-label="ההצלבה הבאה">←</button></div>
    <div className="xc-pick">{rows.map((r, i) => <button type="button" key={r.partner} aria-pressed={i === at} onClick={() => go(i)}>{r.partner}<i aria-label={r.methods.length + ' שיטות'}>{'•'.repeat(r.methods.length)}</i></button>)}</div>
    <Ops pick={{ partner: row.partner, k }} say={say} /><Seven say={say} />
  </section>;
}

const VIEWS = [
  ['today', 'היום', Today, 'שורה לכל שותף, והערכים נכתבים שוב בכל שורה.'],
  ['a', 'א · נקודות', Dots, 'כל ערך משותף נכתב פעם אחת בראש העמודה. נקודות מחוברות מראות מה נפגש. טוב להשוואה בין כולם.'],
  ['b', 'ב · גשרים', Bridges, 'מי שחולקים את אותם ערכים עומדים תחת גשר אחד, והחזקים ראשונים. קצר מאוד כשרבים חולקים אותו צמד.'],
  ['c', 'ג · חוט', Thread, 'ציור של זוג אחד: חוט לכל שיטה משותפת, מהביטוי אל השותף. הגובה כמעט קבוע.'],
];

export default function App() {
  const [view, setView] = useState('a'), [i, setI] = useState(0), [note, setNote] = useState('');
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
