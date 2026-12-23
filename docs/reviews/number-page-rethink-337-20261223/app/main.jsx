import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DESIGN_V2_PALETTES } from '../../../../src/lib/paletteTokens2029.js';
import { METHODS } from '../../../../src/lib/gematria.js';
import { VARIANTS } from './Variants.jsx';
import Tools from './Tools.jsx';
import { data, NUMBERS, CENTER, fmt, name, hits, profile, valueOf, onlyHeb } from './data.js';
import './style.css';

const THEMES = [['dark', 'לילה'], ['parchment', 'קלף'], ['light', 'יום']];
const vars = p => ({ '--s29-page': p.pageBg, '--s29-panel': p.card, '--s29-panel-soft': p.cardSoft, '--s29-panel-grad': p.cardGrad,
  '--s29-frame': p.frame || p.card, '--s29-line': p.border, '--s29-line-strong': p.borderStrong, '--s29-ink': p.ink, '--s29-muted': p.inkSoft,
  '--s29-accent': p.accent, '--s29-accent-text': p.accentText, '--s29-accent-secondary': p.accentSecondary, '--s29-discovery': p.accentDiscovery,
  '--s29-focus-ring': p.focusRing, '--s29-warm-accent': p.warmAccent, '--s29-brand-sapphire': p.brandSapphire, '--s29-brand-gold': p.brandGold,
  '--s29-success': p.successText, '--s29-danger': p.dangerText });

function Search({ onFind }) {
  const [q, setQ] = useState('');
  return <form className="search" role="search" onSubmit={e => { e.preventDefault(); onFind(q.trim()); }}>
    <input value={q} onChange={e => setQ(e.target.value)} placeholder="מילה, ביטוי או מספר" aria-label="חיפוש מילה, ביטוי או מספר" enterKeyHint="search" />
    <button type="submit">חיפוש</button>
  </form>;
}

function App() {
  const start = (location.hash.slice(1) || '').split('.');
  const [variant, setVariant] = useState(VARIANTS.some(v => v.id === start[0]) ? start[0] : 'daf');
  const [n, setN] = useState(NUMBERS.includes(+start[1]) ? +start[1] : 358);
  const [method, setMethod] = useState('רגיל');
  const [sel, setSel] = useState(null);
  const [lens, setLens] = useState('letters');
  const [trail, setTrail] = useState([]);
  const [tool, setTool] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [size, setSize] = useState(1);
  const [found, setFound] = useState(null);
  const V = VARIANTS.find(v => v.id === variant);
  const center = CENTER[n];

  useEffect(() => { try { history.replaceState(null, '', `#${variant}.${n}`); } catch { /* sandboxed viewer */ } }, [variant, n]);
  useEffect(() => { document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light'; document.body.style.background = DESIGN_V2_PALETTES[theme].pageBg; }, [theme]);

  const go = useCallback((value, keep) => {
    if (!data.numbers[value]) return;
    setN(value); setFound(null); setTool(null);
    if (!keep) { setSel(null); setMethod('רגיל'); setTrail([]); window.scrollTo(0, 0); }
  }, []);
  const closeTools = useCallback(() => setTool(null), []);

  const find = q => {
    if (!q) return setFound(null);
    if (/^\d+$/.test(q.replace(/,/g, ''))) {
      const v = +q.replace(/,/g, '');
      if (data.numbers[v]) return go(v);
      return setFound({ text: `בפריוויו טעונים רק 358 ו־878. באתר ${fmt(v)} היה נפתח כאן.` });
    }
    if (!onlyHeb(q).length) return setFound({ text: 'כתבו מילה בעברית או מספר.' });
    const target = [n, ...NUMBERS.filter(x => x !== n)].find(x => hits(x).has(q));
    if (target != null) {
      const set = hits(target).get(q), k = set.has('רגיל') ? 'רגיל' : [...set][0];
      if (target !== n) go(target);
      setMethod(k); setSel(q); setTrail([{ p: q, n: target, method: k }]); setFound({ text: `«${q}» = ${fmt(target)} ב${name(k)}. נפתח למטה.`, phrase: q, n: target });
      return;
    }
    const own = profile(q);
    const regular = own?.['רגיל'] ?? METHODS.find(m => m.key === 'רגיל').fn(q);
    setFound({ text: `«${q}» ברגיל = ${fmt(regular)}. אינו שווה ל־${fmt(n)} בנתונים שבפריוויו.` });
  };

  const bookPhrase = sel ?? center;
  const bookMethod = valueOf(bookPhrase, method) != null ? method : 'רגיל';

  return <div className="sod29-root app" data-theme={theme} data-variant={variant} style={{ ...vars(DESIGN_V2_PALETTES[theme]), '--fs': size }}>
    <div className="prefs">
      <span role="group" aria-label="מצב תצוגה">{THEMES.map(([id, label]) => <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>{label}</button>)}</span>
      <span role="group" aria-label="גודל כתב">{[[1, 'כתב רגיל'], [1.16, 'כתב גדול']].map(([v, label]) => <button key={v} type="button" aria-pressed={size === v} onClick={() => setSize(v)}>{label}</button>)}</span>
    </div>
    <p className="vline">חלופה {V.tag}: {V.line}</p>
    <div className="compare">
      <nav aria-label="שש החלופות">{VARIANTS.map(v => <button key={v.id} type="button" aria-pressed={v.id === variant} onClick={() => { setVariant(v.id); setSel(null); setFound(null); window.scrollTo(0, 0); }}><i>{v.tag}</i>{v.short || v.title}</button>)}</nav>
    </div>
    <header className="head">
      <Search onFind={find} />
      <div className="title">
        <h1 dir="ltr">{fmt(n)}</h1>
        <div><b>{center}</b>{n === 878 ? <button type="button" className="link" onClick={() => { setSel('משיח'); setLens('milui'); setTool('book'); setMethod('מילוי'); }}>והמילוי של משיח</button> : <span>בגימטריה רגילה</span>}</div>
        <span className="switch" role="group" aria-label="מספר לדוגמה">{NUMBERS.map(v => <button key={v} type="button" aria-pressed={v === n} onClick={() => go(v)}>{v}</button>)}</span>
      </div>
      <div className="acts">
        <button type="button">שמירה</button><button type="button">שיתוף</button><button type="button">מחשבון</button>
        <button type="button" className="gold" onClick={() => setTool('tree')}>כלי המחקר</button>
      </div>
      {found && <p className="found" role="status">{found.text}</p>}
    </header>
    <main key={variant + n}>
      <V.C n={n} center={center} method={method} setMethod={setMethod} sel={sel} setSel={setSel} go={go} lens={lens} setLens={setLens} trail={trail} setTrail={setTrail} />
    </main>
    <footer>
      <button type="button" onClick={() => setTool('tree')}>עץ הגילויים</button>
      <button type="button" onClick={() => setTool('book')}>ספר חי</button>
      <button type="button" onClick={() => setTool('roads')}>מסעות</button>
      <button type="button" onClick={() => setTool('stats')}>סטטיסטיקה</button>
      <button type="button" onClick={() => setTool('sources')}>פסוקים ופוסטים</button>
    </footer>
    <p className="fine">פריוויו להשוואה. האתר לא השתנה. הנתונים נקראו מהמאגר הציבורי של סוד 1820.</p>
    {tool && <Tools n={n} phrase={bookPhrase} method={bookMethod} tab={tool} setTab={setTool} onClose={closeTools} go={go} onMethod={k => { setMethod(k); setSel(null); setTool(null); }} />}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
