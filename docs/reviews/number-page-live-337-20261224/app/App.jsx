// Preview shell: feeds the copied number-page component with data captured from the real page (data.json).
import React, { useEffect, useMemo, useState } from 'react';
import Stage from './Stage.jsx';
import Live from './Live.jsx';
import data from './data.json';
import verses from './verses.json';
import lower from './lower-parts.json';
import lookup from './lookup.json';
import { canonicalMethodPublicLabel } from '../../../../src/lib/presentation/canonicalPresentation.js';

const NUMBERS = [358, 878];
const THEME = { '--s29-page': '#0B0907', '--s29-panel': '#17120E', '--s29-panel-soft': '#211A13', '--s29-line': 'rgba(212,175,55,0.18)', '--s29-line-strong': 'rgba(212,175,55,0.38)', '--s29-accent': '#315DD5', '--s29-accent-text': '#A8C7FF', '--s29-warm-accent': '#DEBD77', '--s29-ink': '#F5F5F0', '--s29-muted': '#C6C6C1', '--s29-control-min': '44px', '--s29-font-ui': "Rubik,'Noto Sans Hebrew',Arial,sans-serif", '--s29-motion': '180ms' };
const id = (expression, method) => expression + '|' + method;

function read(n) {
  const set = data.numbers[n], cache = new Map();
  return (expression, method) => {
    const key = id(expression, method);
    if (cache.has(key)) return cache.get(key);
    const refs = set.states[key];
    const open = (field, i) => {
      const v = set.pool[i];
      if (field === 'methods') return v.map(([k, computedValue]) => ({ ...set.methodMeta[k], computedValue }));
      return v && v.l ? v.l.map(j => set.pool[j]) : v;
    };
    const state = refs && Object.fromEntries(Object.entries(refs).map(([k, i]) => [k, open(k, i)]));
    cache.set(key, state);
    return state;
  };
}

// An expression whose other methods were not captured keeps what is true for it (values, hidden crossings) and says so for the rest.
function stateFor(get, set, expression, method) {
  const exact = get(expression, method);
  if (exact) return { state: exact, partial: false };
  const base = get(expression, 'רגיל') || get(set.first.split('|')[0], 'רגיל');
  const row = base.methods.find(m => m.methodKey === method);
  return { state: { ...base, key: method, value: row?.computedValue ?? null, connections: [], stageFamilies: [], meetings: [], trace: null }, partial: true };
}

function Page({ n, go }) {
  const set = data.numbers[n];
  const get = useMemo(() => read(n), [n]);
  const [sel, setSel] = useState(() => ({ expression: set.first.split('|')[0], method: set.first.split('|')[1] }));
  const [note, setNote] = useState('');
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 3500); return () => clearTimeout(t); }, [note]);
  const { state, partial } = stateFor(get, set, sel.expression, sel.method);
  const methods = state.methods;
  const method = methods.find(m => m.methodKey === state.key);
  const label = m => m?.label || canonicalMethodPublicLabel({ method_key: m?.methodKey, display_label: m?.displayLabel });
  const pick = (expression, key) => {
    if (!get(expression, 'רגיל')) return setNote(`״${expression}״ לא נטען בפריוויו; באתר הוא נפתח כרגיל.`);
    setNote('');
    setSel({ expression, method: key || 'רגיל' });
  };
  const elsewhere = v => NUMBERS.includes(v) ? go(v) : setNote(`דף ${v.toLocaleString('en-US')} לא נטען בפריוויו (נטענו 358 ו־878).`);
  const noop = () => setNote('הפעולה לא מחוברת בפריוויו.');
  const families = (state.families || []).map(f => ({ methodKey: f.k, phrases: f.phrases }));
  const stageFamilies = (state.stageFamilies || []).map(f => ({ methodKey: f.k, phrases: f.phrases }));
  const props = {
    projection: { root: n, coverage: { present: state.coverage }, selectedMethod: method },
    expression: sel.expression, stage: { connections: state.connections || [] },
    method, methods, label, selectMethod: m => setSel(s => ({ ...s, method: m.methodKey })),
    expressions: state.expressions, expressionsLoading: false, total: state.total, loadMore: noop,
    onSelect: pick, onSearch: q => (/^\d+$/.test(q) ? elsewhere(Number(q)) : pick(q)), onWorld: noop, onResult: elsewhere,
    onCutNumber: elsewhere, trace: state.trace, loading: false, methodsLoading: false, status: 'ready',
    crossings: state.crossings || [], crossingsLoading: false, crossingsError: null, meetings: state.meetings || [],
    families, stageFamilies, methodKeyOf: f => f.methodKey, phraseOf: p => p, meetingProfile: methods,
    pulse: state.pulse || {}, timeline: state.timeline || [], anchorVerses: verses[n]?.verses || [], verseCount: verses[n]?.verses.length || 0,
    anchorLoading: false, anchorError: null, loadVerses: noop,
    profile: { anchor: state.profile?.anchor, signatures: state.profile?.signatures || [], onWorld: noop, nodeId: null,
      catalog: { byValue: { [n]: state.profile?.rank ? { kind: state.profile.rank } : undefined }, byLabel: { [sel.expression]: state.profile?.core ? { kind: state.profile.core } : undefined } } },
    following: [], toggleFollow: noop, remember: () => {}, syncPair: () => {}, onCutChange: () => {}, entry: null,
    focusRibbon: null, focusSource: null, cutLabel: null, labFocus: false, focusExplicit: false, startCut: null,
    renderAnalysis: open => open ? <p>הניתוח לא מחובר בפריוויו.</p> : null,
    statistics: null, partial, valueList: lookup[state.value],
    live: <Live n={n} />,
    inspector: <button type="button" className="sod29-number-v10-calculation-card" onClick={noop}>
      <span>איך חישבנו?</span><strong>{sel.expression} · {label(method)} = {state.value?.toLocaleString('en-US') ?? '—'}</strong><small>פתח פירוט חישוב ▼</small></button>,
    supplements: <div className="lv-supplements" dangerouslySetInnerHTML={{ __html: set.supplements }} />,
  };
  return <>
    {partial && <p className="lv-note">בפריוויו נטענו כל השיטות לששת הביטויים הראשונים. לביטוי הזה מוצגים הערך, פתיחת האותיות וההצלבות; באתר הכול נטען.</p>}
    {note && <p className="lv-toast" role="status">{note}</p>}
    <Stage {...props} />
    <section className="lv-still" aria-label="המשך דף המספר" onClick={e => { if (e.target.closest('a,button,input')) { e.preventDefault(); noop(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}>
      <p className="lv-still-note">מכאן: צילום מצב של המשך הדף הקיים. הקישורים והכפתורים בחלק הזה לא מחוברים בפריוויו.</p>
      <div className="lv-still-body" dangerouslySetInnerHTML={{ __html: lower[n] }} />
    </section>
  </>;
}

export default function App() {
  const [n, setN] = useState(358);
  const go = v => { setN(v); window.scrollTo({ top: 0 }); };
  // the same classes, attributes and theme variables the site's frame puts on this page
  return <div className="sod29-root closed-shell native-frame surface-number number-page-route sidebar-collapsed royal-shell lv-root" data-royal-mode="royal" data-room="number" data-light="dark" data-illumination="3" data-scene="one" data-placement="center" style={THEME}>
    <div className="sod29-main"><div className="sod29-main-stage"><main className="sod29-content">
      <header className="lv-head">
        <strong>דף המספר</strong>
        <nav aria-label="מספרים בפריוויו">{NUMBERS.map(v => <button key={v} type="button" aria-pressed={v === n} onClick={() => go(v)}>{v}</button>)}</nav>
        <div className="lv-actions">{['שמירה', 'למחקר', 'הצמדה', 'שיתוף', 'מחשבון'].map(a => <button key={a} type="button" title="לא מחובר בפריוויו">{a}</button>)}</div>
      </header>
      <div className="sod29-number-page" data-fusion-page="true"><section className="sod29-number-hero"><Page key={n} n={n} go={go} /></section></div>
    </main></div></div>
  </div>;
}
