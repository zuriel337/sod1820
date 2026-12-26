// Preview only: the number page laid out as a study page ("daf"): the number and its equal gematrias are the text,
// the calculation and the crossings stand on both sides of it, sources and journey below. Real captured data (data.json).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MethodSymbol } from '../../../../src/components/gematria2029/RoyalMethods2029.jsx';
import { canonicalMethodPublicLabel } from '../../../../src/lib/presentation/canonicalPresentation.js';
import { Parts, scene } from '../../number-page-live-337-20261224/app/Stage.jsx';
import { Both } from '../../number-crossings-337-20261224/app/App.jsx';
import data from './data.json';
import lookup from './lookup.json';

const NUMBERS = [[358, 'עשיר בחומר'], [1041, 'מעט חומר']];
const LIGHTS = [['dark', 'לילה'], ['light', 'יום'], ['parchment', 'קלף']];
// the method colours of the number page (FusionNumberStage2029)
const INK = ['#448ddf', '#16c2aa', '#ab40c5', '#4a74ff', '#ea3162', '#d98232'];
const TONES = { 'רגיל': 0, 'מילוי': 1, 'מסתתר': 2, 'קדמי': 3, 'ריבוע': 4, 'גדול': 5 };
const tone = k => INK[TONES[k] ?? (k.includes('מילוי') ? 1 : k.includes('משולש') ? 3 : k.includes('ריבוע') ? 4 : 0)];
const fmt = n => (n == null ? '—' : Number(n).toLocaleString('en-US'));
const day = d => d.split('-').reverse().join('.');

function useWide() {
  const read = () => window.matchMedia('(min-width:1000px)').matches;
  const [wide, set] = useState(read);
  useEffect(() => { const m = window.matchMedia('(min-width:1000px)'), on = () => set(read()); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return wide;
}

/* ---------- the text: phrases run like lines of a page, each one a place to tap ---------- */
function Flow({ items: all_, sel, onPick, first, label, filter }) {
  const [all, setAll] = useState(false);
  const items = filter ? all_.filter(([p]) => p.includes(filter)) : all_;
  const shown = all || filter ? items : items.slice(0, first);
  return <div className="gm-flow" aria-label={label}>
    {shown.map(([phrase, note]) => <button type="button" key={phrase} aria-pressed={sel === phrase} onClick={() => onPick(phrase)}>
      <span>{phrase}</span>{note && <small>{note}</small>}</button>)}
    {!shown.length && <p className="gm-quiet">אין ברשימה הזו ביטוי עם ״{filter}״.</p>}
    {!filter && items.length > first && <button type="button" className="gm-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'צמצום' : `עוד ${fmt(items.length - first)}`}</button>}
  </div>;
}

function Head({ title, children }) {
  return <header className="gm-h"><h2>{title}</h2>{children && <span>{children}</span>}</header>;
}

/* ---------- "what else is in this value": a small window under the tapped square ---------- */
function Peek({ value, n, phrase, close, go, pick }) {
  const [rows, count, capped] = lookup[value] || [[], 0, false];
  const list = rows.filter(([p]) => p !== phrase);
  return <section className="gm-peek" aria-live="polite" aria-label={'עוד ביטויים בערך ' + fmt(value)}>
    <header><h3>עוד ב־<b>{fmt(value)}</b></h3><span>{fmt(count)}{capped ? '+' : ''} ביטויים</span>
      {value !== n && <button type="button" onClick={() => go(value)}>לדף {fmt(value)} ←</button>}
      <button type="button" aria-label="סגירה" onClick={close}>✕</button></header>
    {!list.length ? <p>אין כרגע עוד ביטויים בערך {fmt(value)}.</p>
      : <div>{list.map(([p, m]) => <button type="button" key={p + m} onClick={() => pick(p)}>{p}{m !== 'רגיל' && <small>{m}</small>}</button>)}</div>}
  </section>;
}

/* ---------- commentary one: the calculation ---------- */
function Calc({ set, n, phrase, method, setMethod, say, go, pick, offer }) {
  const entry = set.per[phrase];
  const methods = useMemo(() => entry.methods.map(([k, computedValue]) => ({ ...set.methodMeta[k], computedValue })), [entry, set]);
  const label = m => m?.label || canonicalMethodPublicLabel({ method_key: m?.methodKey, display_label: m?.displayLabel });
  const current = methods.find(m => m.methodKey === method) || methods[0];
  const value = current.computedValue;
  const [extra, setExtra] = useState(false), [peek, setPeek] = useState(false), [choice, choose] = useState({});
  const hold = useRef(null);
  useEffect(() => { choose(c => ({ shape: c.shape })); }, [phrase, method]);
  useEffect(() => { setPeek(false); }, [phrase]);
  const trace = entry.traces[current.methodKey] || null;
  const model = useMemo(() => scene(phrase, current.methodKey, value, trace, choice.shape), [phrase, current.methodKey, value, trace, choice.shape]);
  const tap = (m, el) => {
    hold.current = { el, top: el.getBoundingClientRect().top };
    offer();
    if (m.methodKey === current.methodKey) setPeek(p => !p);
    else { setMethod(m.methodKey); setPeek(true); }
  };
  // what was tapped stays under the finger, and the window that opened is brought into view
  useLayoutEffect(() => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    window.scrollBy(0, h.el.getBoundingClientRect().top - h.top);
    const box = h.el.parentElement.querySelector('.gm-peek');
    if (!box) return;
    const over = box.getBoundingClientRect().bottom - window.innerHeight + 72;
    if (over > 0) window.scrollBy(0, Math.min(over, Math.max(0, h.el.getBoundingClientRect().top - 72)));
  }, [peek, method]);
  const shown = extra ? methods : methods.slice(0, 6);
  const at = peek ? shown.findIndex(m => m.methodKey === current.methodKey) : -1;
  const tiles = shown.map(m => <button type="button" key={m.methodKey} className="gm-tile" style={{ '--family': tone(m.methodKey) }} aria-pressed={m.methodKey === current.methodKey}
    disabled={m.computedValue == null} onClick={e => tap(m, e.currentTarget)}>
    <MethodSymbol methodKey={m.methodKey} /><span>{label(m)}</span><b>{m.computedValue == null ? 'הקשר' : fmt(m.computedValue)}</b></button>);
  if (at >= 0) tiles.splice(Math.min(Math.floor(at / 3) * 3 + 3, tiles.length), 0,
    <Peek key="peek" value={value} n={n} phrase={phrase} close={() => setPeek(false)} go={go} pick={pick} />);
  return <section className="gm-block gm-calc">
    <Head title="חשבון"><b>{phrase}</b> · {label(current)} {fmt(value)}</Head>
    <div className="gm-tiles">{tiles}</div>
    <button type="button" className="gm-link" aria-expanded={extra} onClick={() => setExtra(!extra)}>{extra ? 'פחות שיטות' : `עוד ${methods.length - 6} שיטות`}</button>
    <div className="gm-parts">
      <Parts model={model} choice={choice} choose={choose} openLab={null} note="" caption={label(current)} keyName={current.methodKey}
        expressions={set.regular.map(p => ({ phrase: p, value: n }))} expression={phrase} analyze={say} inspect={null} save={say} onResult={go}
        methods={methods} label={label} changeMethod={k => setMethod(k)} open={pick} />
    </div>
  </section>;
}

/* ---------- commentary two: the crossings (dot table + thread) ---------- */
function Cross({ set, n, phrase, say, offer }) {
  const crossings = set.per[phrase].crossings;
  return <section className="gm-block gm-cross" onClickCapture={e => { if (e.target.closest('.xa-name,.xa-dot')) offer(); }}>
    <Head title="הצלבות"><b>{phrase}</b> · {crossings.length ? `${crossings.length} הצלבות נסתרות` : 'אין הצלבה נסתרת'}</Head>
    {crossings.length ? <Both key={phrase} set={{ text: phrase, root: n, crossings }} say={say} />
      : <p className="gm-quiet">לביטוי הזה לא נמצא שותף שנפגש איתו ביותר משיטה אחת. מפגשים בשיטה אחרת מופיעים במרכז הדף.</p>}
  </section>;
}

function MathBlock({ set, n }) {
  if (!set.math.length) return null;
  const [factors, ...rest] = set.math;
  return <section className="gm-block gm-math">
    <Head title="מתמטיקה"><b>{fmt(n)}</b></Head>
    <p className="gm-factors" dir="ltr">{factors}</p>
    <ul>{rest.map(line => <li key={line}>{line}</li>)}</ul>
  </section>;
}

function Verses({ set, say }) {
  const [all, setAll] = useState(false);
  if (!set.verses.length) return <section className="gm-block"><Head title="פסוקים" /><p className="gm-quiet">אין פסוק שלם בערך הזה.</p></section>;
  const shown = all ? set.verses : set.verses.slice(0, 3);
  return <section className="gm-block gm-verses">
    <Head title="פסוקים">{fmt(set.verseCount)} בערך הזה</Head>
    {shown.map(v => <blockquote key={v.ref}><p>{v.text}</p><button type="button" onClick={say}>{v.ref}</button></blockquote>)}
    {set.verses.length > 3 && <button type="button" className="gm-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'צמצום' : `עוד ${set.verses.length - 3}`}</button>}
  </section>;
}

function Posts({ set, n, say }) {
  const [all, setAll] = useState(false);
  const shown = all ? set.posts : set.posts.slice(0, 4);
  return <section className="gm-block gm-posts">
    <Head title="מאמרים וחומר">{set.posts.length ? `${fmt(set.posts.length)} מאמרים` : null}</Head>
    {!set.posts.length && <p className="gm-quiet">עדיין אין מאמר על {fmt(n)}. אפשר לחפש צופן מתוך ״כלים״.</p>}
    {shown.map(p => <button type="button" className="gm-post" key={p.title + p.date} onClick={say}><span>{p.title}</span>{p.date && <small>{day(p.date)}</small>}</button>)}
    <div className="gm-row">
      {set.posts.length > 4 && <button type="button" className="gm-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'צמצום' : `עוד ${set.posts.length - 4}`}</button>}
    </div>
  </section>;
}

function Timeline({ set }) {
  if (!set.firstDay) return null;
  const max = Math.max(...set.months.map(m => m[1])), total = set.months.reduce((a, m) => a + m[1], 0);
  return <section className="gm-block gm-time">
    <Head title="מתי נוסף">{total > 1 ? `${fmt(total)} פריטים` : null}</Head>
    {set.months.length < 2 ? <p className="gm-quiet">נוסף למחקר ב־{day(set.firstDay)}.</p> : <>
      <div className="gm-bars" role="img" aria-label={set.months.map(([m, c]) => `${m.split('-').reverse().join('.')}: ${c}`).join(', ')}>
        {set.months.map(([m, c]) => <i key={m} style={{ height: Math.max(4, (c / max) * 56) }} title={`${m.split('-').reverse().join('.')} · ${c}`} />)}
      </div>
      <div className="gm-ends"><span>{day(set.firstDay)}</span><span>{day(set.lastDay)}</span></div>
    </>}
  </section>;
}

function Journey({ n, say }) {
  return <section className="gm-block gm-journey">
    <Head title={`לאן ${fmt(n)} לוקח אותך`} />
    <div className="gm-row">
      <button type="button" className="gm-go" onClick={say}>כניסה לעולם של {fmt(n)}</button>
      <button type="button" onClick={say}>מסע אישי</button>
      <button type="button" onClick={say}>פענוח בינה מלאכותית</button>
      <button type="button" onClick={say}>שאלה לרזיאל</button>
    </div>
  </section>;
}

function Tools({ say }) {
  return <section className="gm-block gm-tools">
    <Head title="כלים" />
    <div className="gm-row">{['מהות וחתימות', 'מנסרה', 'נגזרות', 'עולמות', 'חיפוש צופן', 'תלת־ממד', 'מפת המחקר'].map(x => <button type="button" key={x} onClick={say}>{x}</button>)}</div>
  </section>;
}

const TABS = [['calc', 'חשבון'], ['cross', 'הצלבות'], ['src', 'מקורות'], ['way', 'מסע']];

function Daf({ n, say, go, offer }) {
  const set = data.numbers[n];
  const wide = useWide();
  const [phrase, setPhrase] = useState(set.first), [method, setMethod] = useState('רגיל'), [tab, setTab] = useState('calc');
  const [past, setPast] = useState([]), [q, setQ] = useState('');
  const bar = useRef(), panel = useRef();
  const pick = p => {
    if (!set.per[p]) return say(`״${p}״ לא נטען בפריוויו. באתר הוא נפתח כרגיל.`);
    if (p !== phrase) setPast(h => [...h, [phrase, method]].slice(-12));
    setPhrase(p); setMethod('רגיל');
    return undefined;
  };
  const back = () => { const [p, m] = past[past.length - 1]; setPast(past.slice(0, -1)); setPhrase(p); setMethod(m); };
  const search = e => {
    e.preventDefault();
    const word = q.trim();
    if (/^\d+$/.test(word)) go(Number(word)); else if (set.per[word]) { pick(word); setQ(''); }
  };
  const openTab = key => {
    setTab(key);
    requestAnimationFrame(() => { const top = panel.current.getBoundingClientRect().top - bar.current.offsetHeight; if (Math.abs(top) > 4) window.scrollBy(0, top); });
  };
  const calc = <Calc set={set} n={n} phrase={phrase} method={method} setMethod={setMethod} say={say} go={go} pick={pick} offer={offer} />;
  const cross = <Cross set={set} n={n} phrase={phrase} say={say} offer={offer} />;
  const equal = set.regular.map(p => [p]), other = set.other.map(([p, ms]) => [p, ms[0] + (ms.length > 1 ? ` ועוד ${ms.length - 1}` : '')]);
  const poor = set.regular.length < 12;
  // the mathematics stands under whichever side is shorter: under the calculation when there is a crossings table
  const table = set.per[set.first].crossings.length > 0, math = <MathBlock set={set} n={n} />;
  const text = <div className="gm-main">
    <h1>{n}</h1>
    {set.anchor?.fact && <p className="gm-anchor">{set.anchor.fact}</p>}
    <form className="gm-find" role="search" onSubmit={search}>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="ביטוי ברשימה, או מספר אחר" aria-label="חיפוש ביטוי ברשימה או מעבר למספר" />
      {q.trim() && /^\d+$/.test(q.trim()) && <button type="submit" className="gm-link">לדף {q.trim()} ←</button>}
    </form>
    {past.length > 0 && <button type="button" className="gm-link gm-back" onClick={back}>→ חזרה אל {past[past.length - 1][0]}</button>}
    <Head title="גימטריות שוות">{fmt(set.total)} ברגיל</Head>
    <Flow items={equal} sel={phrase} onPick={pick} first={wide ? 24 : 12} label="ביטויים שווים ברגיל" filter={/^\d*$/.test(q.trim()) ? '' : q.trim()} />
    {other.length > 0 && <>
      <Head title="בשיטות אחרות"><bdi dir="ltr">{fmt(other.length)}{set.otherCapped ? '+' : ''}</bdi> ביטויים</Head>
      <Flow items={other} sel={phrase} onPick={pick} first={poor ? (wide ? 16 : 10) : (wide ? 10 : 4)} label="ביטויים שמגיעים בשיטות אחרות" filter={/^\d*$/.test(q.trim()) ? '' : q.trim()} />
    </>}
  </div>;

  return <div className="gm-daf">
    <div className="gm-run"><span>דף המספר</span><strong>{set.anchor?.category || ''}</strong><span title="מספר מצטבר, לא נוכחות כרגע">{fmt(set.researchers)} חוקרים</span></div>
    <div className="gm-acts" role="group" aria-label="פעולות">{['שמירה', 'למחקר', 'הצמדה', 'שיתוף', 'מחשבון'].map(a => <button type="button" key={a} onClick={say}>{a}</button>)}</div>
    {wide ? <>
      <div className="gm-cols">
        <div className="gm-side">{calc}{table && math}</div>
        <div className="gm-center">{text}</div>
        <div className="gm-side">{cross}<Verses set={set} say={say} />{!table && math}<Timeline set={set} /></div>
      </div>
      {/* with no article, the footer is one short band of three instead of a wide empty column */}
      {set.posts.length ? <div className="gm-foot"><Posts set={set} n={n} say={say} /><div><Journey n={n} say={say} /><Tools say={say} /></div></div>
        : <div className="gm-foot gm-foot-bare"><Posts set={set} n={n} say={say} /><Journey n={n} say={say} /><Tools say={say} /></div>}
    </> : <>
      {text}
      <nav className="gm-tabs" ref={bar} aria-label="מפרשים">
        <p>על <b>{phrase}</b></p>
        <div role="tablist">{TABS.map(([key, name]) => <button type="button" role="tab" id={'tab-' + key} key={key} aria-selected={tab === key} aria-controls="gm-panel" onClick={() => openTab(key)}>{name}</button>)}</div>
      </nav>
      <div className="gm-panel" id="gm-panel" role="tabpanel" aria-labelledby={'tab-' + tab} ref={panel}>
        {/* all four stay mounted, so going to another tab and back keeps what was chosen there */}
        <div hidden={tab !== 'calc'}>{calc}<MathBlock set={set} n={n} /></div>
        <div hidden={tab !== 'cross'}>{cross}</div>
        <div hidden={tab !== 'src'}><Verses set={set} say={say} /><Posts set={set} n={n} say={say} /></div>
        <div hidden={tab !== 'way'}><Timeline set={set} /><Journey n={n} say={say} /><Tools say={say} /></div>
      </div>
    </>}
  </div>;
}

export default function App() {
  const [n, setN] = useState(358), [light, setLight] = useState('dark'), [note, setNote] = useState(''), [ask, setAsk] = useState('idle');
  useEffect(() => { document.documentElement.setAttribute('data-theme-2029', light); }, [light]);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 3000); return () => clearTimeout(t); }, [note]);
  useEffect(() => { if (ask !== 'open') return undefined; const t = setTimeout(() => setAsk('done'), 9000); return () => clearTimeout(t); }, [ask]);
  const say = () => setNote('הפעולה לא מחוברת בפריוויו.');
  const go = v => {
    if (data.numbers[v]) { setN(v); window.scrollTo(0, 0); } else setNote(`דף ${fmt(v)} לא נטען בפריוויו. נטענו 358 ו־1,041.`);
  };
  // one small offer, once, after a real action on the page
  const offer = () => setAsk(a => (a === 'idle' ? 'open' : a));
  return <div className="sod29-root closed-shell native-frame surface-number number-page-route royal-shell x-root gm-root" data-royal-mode="royal" data-room="number" data-light={light} data-illumination="3" data-scene="one" data-placement="center">
    <div className="gm-preview">
      <div role="group" aria-label="מספר בפריוויו">{NUMBERS.map(([v, about]) => <button type="button" key={v} aria-pressed={n === v} onClick={() => go(v)}><b>{fmt(v)}</b><small>{about}</small></button>)}</div>
      <div role="group" aria-label="תצוגה">{LIGHTS.map(([k, name]) => <button type="button" key={k} aria-pressed={light === k} onClick={() => setLight(k)}>{name}</button>)}</div>
    </div>
    <div className="sod29-number-page" data-fusion-page="true"><section className="sod29-number-hero"><div className="rf-number">
      <Daf key={n} n={n} say={say} go={go} offer={offer} />
    </div></section></div>
    {ask === 'open' && <div className="gm-offer" role="status"><span>לשמור את {fmt(n)}?</span>
      <button type="button" onClick={() => { setAsk('done'); setNote('בפריוויו לא נשמר דבר. באתר זו שמירה פרטית לחשבון.'); }}>שמירה</button>
      <button type="button" aria-label="לא עכשיו" onClick={() => setAsk('done')}>✕</button></div>}
    {note && <p className="gm-toast" role="status">{note}</p>}
  </div>;
}
