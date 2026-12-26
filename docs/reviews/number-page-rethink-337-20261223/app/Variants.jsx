// Six real alternatives over the same data. Each gets the same props:
//   n (number), center (main phrase), method, setMethod, sel (selected phrase), setSel, go(number), setCenter(phrase)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { data, fmt, name, fam, byMethod, listFor, hits, distinct, meetings, valueOf } from './data.js';
import { Opening, Sym, Weave } from './Study.jsx';
// the original gemstones of the journeys studio, one per method family
const gemFiles = import.meta.glob('./img/*.webp', { eager: true, query: '?url', import: 'default' });
const gemOf = k => k === 'מילוי דמילוי' ? 'mdm' : k.includes('מילוי') ? 'miluy' : k.includes('ריבוע') ? 'ribua' : k.includes('משולש') || k === 'קדמי' ? 'mesh'
  : k.includes('מסתתר') ? 'mist' : ['אתבש', 'אלבם', 'אטבח'].includes(k) ? 'atbash' : k.startsWith('גדול') ? 'gadol' : 'ragil';
const Gem = ({ k }) => <img src={gemFiles[`./img/${gemOf(k)}.webp`]} alt="" width="64" height="64" />;

const short = k => name(k).replace('משולש מילה+משולש הפוך', 'מילה+הפוך');

function MethodRail({ n, method, setMethod, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const on = ref.current?.querySelector('[aria-pressed=true]');
    if (on) ref.current.scrollTo({ left: on.offsetLeft - (ref.current.clientWidth - on.clientWidth) / 2, behavior: 'instant' });
  }, [method, n]);
  return <nav className={'rail ' + className} ref={ref} aria-label="שיטה">
    {byMethod(n).map(([k, list]) => <button key={k} type="button" data-fam={fam(k)} aria-pressed={k === method} onClick={() => setMethod(k)}>
      <Sym k={k} size={18} /><span>{short(k)}</span><small>{list.length}</small>
    </button>)}
  </nav>;
}

// other methods in which a phrase also equals this number
function Also({ n, phrase, method, max = 4 }) {
  const rest = distinct(hits(n).get(phrase) || new Set()).filter(k => k !== method);
  if (!rest.length) return null;
  return <span className="also" aria-label={'שווה גם ב: ' + rest.map(name).join(', ')}>{rest.slice(0, max).map(k => <Sym key={k} k={k} size={14} />)}{rest.length > max && <small>+{rest.length - max}</small>}</span>;
}

/* A · the study page: equal words run as one quiet text, like a page of learning; method after method */
export function Daf({ n, center, method, setMethod, sel, setSel, go }) {
  const groups = byMethod(n);
  const [count, setCount] = useState(3);
  const top = useRef();
  const pick = k => {
    setMethod(k);
    const i = groups.findIndex(([x]) => x === k);
    setCount(c => Math.max(c, i + 1));
    requestAnimationFrame(() => top.current?.querySelector(`[data-sec="${CSS.escape(k)}"]`)?.scrollIntoView({ block: 'start' }));
  };
  return <div className="daf" ref={top}>
    <MethodRail n={n} method={method} setMethod={pick} className="stick" />
    {groups.slice(0, count).map(([k, list]) => <section key={k} data-sec={k}>
      <h2 data-fam={fam(k)}><Sym k={k} /> {name(k)} <small>{list.length}</small></h2>
      <p className="flow">
        {list.map((p, i) => <React.Fragment key={p}>
          <span className="w1"><button type="button" aria-pressed={sel === p && method === k} onClick={() => { setMethod(k); setSel(sel === p && method === k ? null : p); }}>{p}</button>{i < list.length - 1 && <span className="dot" aria-hidden="true">◆</span>}</span>{' '}
        </React.Fragment>)}
      </p>
      {sel && method === k && list.includes(sel) && <aside className="margin-note"><Opening phrase={sel} method={k} center={center} onNumber={go} /></aside>}
    </section>)}
    {count < groups.length && <button type="button" className="more" onClick={() => setCount(groups.length)}>המשך הדף · עוד {groups.length - count} שיטות</button>}
  </div>;
}

/* B · the key: the old page's efficiency — every method, its equal words, under a heading that stays */
export function Mafteach({ n, center, method, setMethod, sel, setSel, go }) {
  const groups = byMethod(n);
  const [full, setFull] = useState({});
  const box = useRef();
  const jumpTo = k => { setMethod(k); box.current?.querySelector(`[data-sec="${CSS.escape(k)}"]`)?.scrollIntoView({ block: 'start' }); };
  return <div className="key" ref={box}>
    <nav className="index" aria-label="מפתח השיטות">
      {groups.map(([k]) => <button key={k} type="button" data-fam={fam(k)} aria-current={k === method} aria-label={name(k)} title={name(k)} onClick={() => jumpTo(k)}><Sym k={k} size={18} /></button>)}
    </nav>
    <div>
      {groups.map(([k, list]) => {
        const shown = full[k] || list.length <= 12 ? list : list.slice(0, 10);
        const own = valueOf(center, k);
        return <section key={k} data-sec={k}>
          <h2 data-fam={fam(k)}>
            <Sym k={k} /><span>{name(k)}</span><small>{list.length}</small>
            {own != null && own !== n && <button type="button" className="door" onClick={() => go(own)} aria-label={`${center} ב${name(k)} = ${own}`}>{center} = {fmt(own)}</button>}
          </h2>
          <ul>
            {shown.map(p => <li key={p} data-open={sel === p && method === k || undefined}>
              <button type="button" aria-expanded={sel === p && method === k} onClick={() => { const open = sel === p && method === k; setMethod(k); setSel(open ? null : p); }}>
                <span>{p}</span><Also n={n} phrase={p} method={k} max={3} />
              </button>
              {sel === p && method === k && <Opening phrase={p} method={k} center={center} onNumber={go} bare />}
            </li>)}
          </ul>
          {shown.length < list.length && <button type="button" className="more" onClick={() => setFull(f => ({ ...f, [k]: true }))}>כל {list.length} הביטויים ב{name(k)}</button>}
        </section>;
      })}
    </div>
  </div>;
}

/* C · the researcher's desk: the words above, the opened word below, never leaving the list */
export function Desk({ n, center, method, setMethod, sel, setSel, go, lens, setLens }) {
  const list = listFor(n, method);
  const current = sel && list.includes(sel) ? sel : (list.includes(center) ? center : list[0]);
  return <div className="desk">
    <div className="shelf">
      <MethodRail n={n} method={method} setMethod={k => { setMethod(k); setSel(null); }} className="stick" />
      <ul className="words">
        {list.map(p => <li key={p}><button type="button" aria-pressed={p === current} onClick={() => setSel(p)}><span>{p}</span><Also n={n} phrase={p} method={method} max={3} /></button></li>)}
      </ul>
    </div>
    <div className="bench" aria-live="polite">
      <header><b>{current}</b><span>{name(method)} <strong>{fmt(n)}</strong></span></header>
      <Opening phrase={current} method={method} center={center} onNumber={go} lens={lens} setLens={setLens} bare />
    </div>
  </div>;
}

/* D · the crossings: the words ordered by how deeply they meet */
export function Crossings({ n, center, sel, setSel, go }) {
  const rows = useMemo(() => [...hits(n)].filter(([p]) => p !== center).map(([p, set]) => ({ p, set: distinct(set), met: meetings(center, p) }))
    .sort((a, b) => b.met.length - a.met.length || b.set.length - a.set.length || a.p.localeCompare(b.p, 'he')), [n, center]);
  const [all, setAll] = useState(false);
  const deep = rows.filter(r => r.met.length >= 2 || r.set.length >= 2);
  const rest = rows.filter(r => !deep.includes(r));
  const shown = all ? deep : deep.slice(0, 14);
  const row = r => <li key={r.p}>
    <button type="button" aria-expanded={sel === r.p} onClick={() => setSel(sel === r.p ? null : r.p)}>
      <span className="depth" data-depth={Math.min(5, Math.max(r.met.length, r.set.length))} aria-hidden="true" />
      <span className="w">{r.p}<small>{r.met.length ? `פוגש את ${center} ב־${r.met.length}` : `שווה ${fmt(n)} ב־${r.set.length}`}</small></span>
      <span className="jewels">{(r.met.length ? r.met.map(m => m.method) : r.set).slice(0, 5).map(k => <Sym key={k} k={k} size={20} />)}</span>
    </button>
    {sel === r.p && !stones.some(x => x.p === r.p) && <div className="opened"><Weave a={center} b={r.p} onNumber={go} /><Opening phrase={r.p} method={r.set[0] || 'רגיל'} center={center} onNumber={go} bare /></div>}
  </li>;
  // the breastplate: nine words that reach the number through the most different gates, no more than three stones of one kind
  const stones = [];
  for (const r of [...rows].sort((a, b) => b.set.length - a.set.length || b.met.length - a.met.length)) {
    const free = [...r.set.filter(k => k !== 'רגיל'), ...r.set].find(k => stones.filter(x => gemOf(x.key) === gemOf(k)).length < 3);
    if (free) stones.push({ ...r, key: free });
    if (stones.length === 9) break;
  }
  return <div className="cross">
    <ul className="choshen" aria-label={`תשע אבנים בערך ${n}`}>{stones.map(r => <li key={r.p}><button type="button" aria-pressed={sel === r.p} onClick={() => setSel(sel === r.p ? null : r.p)}><Gem k={r.key} /><b>{r.p}</b><small>{name(r.key)}</small></button></li>)}</ul>
    {sel && stones.some(r => r.p === sel) && <aside className="margin-note"><Weave a={center} b={sel} onNumber={go} /></aside>}
    <h2>ההצלבות העמוקות <small>{deep.length}</small></h2>
    <ul>{shown.map(row)}</ul>
    {shown.length < deep.length && <button type="button" className="more" onClick={() => setAll(true)}>עוד {deep.length - shown.length} הצלבות</button>}
    <h2>שאר השוויונות <small>{rest.length}</small></h2>
    <p className="flow">{rest.map((r, i) => <React.Fragment key={r.p}><span className="w1"><button type="button" aria-pressed={sel === r.p} onClick={() => setSel(sel === r.p ? null : r.p)}>{r.p}</button>{i < rest.length - 1 && <span className="dot" aria-hidden="true">◆</span>}</span>{' '}</React.Fragment>)}</p>
    {sel && rest.some(r => r.p === sel) && <aside className="margin-note"><Opening phrase={sel} method={[...(hits(n).get(sel) || ['רגיל'])][0]} center={center} onNumber={go} /></aside>}
  </div>;
}

/* E · the path: study moves from word to number to word, and the thread remembers */
const DOORS = ['רגיל', 'מילוי', 'מסתתר', 'קדמי', 'ריבוע', 'אתבש', 'אלבם', 'סידורי'];
export function Path({ n, center, sel, setSel, go, trail, setTrail }) {
  const here = trail.at(-1) || { p: center, n, method: 'רגיל' };
  const list = data.numbers[here.n] ? listFor(here.n, here.method) : [];
  const doors = DOORS.map(k => [k, valueOf(here.p, k)]).filter(([, v]) => v != null);
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [here.p, here.n, here.method]);
  const step = next => { setTrail(t => [...(t.length ? t : [{ p: center, n, method: 'רגיל' }]), next].slice(-24)); if (data.numbers[next.n] && next.n !== n) go(next.n, true); };
  const back = i => { const s = trail[i]; setTrail(trail.slice(0, i + 1)); if (data.numbers[s.n]) go(s.n, true); };
  return <div className="path">
    <ol className="thread" aria-label="המסלול">
      {(trail.length ? trail : [here]).map((s, i, a) => <li key={i} aria-current={i === a.length - 1 ? 'step' : undefined}>
        <button type="button" onClick={() => i < a.length - 1 && back(i)}><b>{s.p}</b><span>{name(s.method)} {fmt(s.n)}</span></button>
      </li>)}
    </ol>
    <section className="station">
      <h2>דלתות מתוך «{here.p}»</h2>
      <div className="doors">{doors.map(([k, v]) => <button key={k} type="button" data-fam={fam(k)} data-live={Boolean(data.numbers[v])} aria-pressed={k === here.method && v === here.n}
        onClick={() => step({ p: here.p, n: v, method: k })}><Sym k={k} size={22} /><span>{name(k)}</span><b>{fmt(v)}</b></button>)}</div>
      {data.numbers[here.n] ? <>
        <h2>שווים ל־{fmt(here.n)} ב{name(here.method)} <small>{list.length}</small></h2>
        <ul className="words">{(all ? list : list.slice(0, 16)).map(p => <li key={p}><button type="button" aria-pressed={p === here.p} onClick={() => step({ p, n: here.n, method: here.method })}>{p}</button></li>)}</ul>
        {!all && list.length > 16 && <button type="button" className="more" onClick={() => setAll(true)}>עוד {list.length - 16}</button>}
      </> : <p className="note">בפריוויו טענתי נתונים רק ל־358 ול־878. באתר, {fmt(here.n)} היה נפתח כאן באותה צורה.</p>}
      <aside className="margin-note"><Opening phrase={here.p} method={here.method} center={center} onNumber={go} /></aside>
    </section>
  </div>;
}

/* F · one by one: a single word fills the screen, its letters open, swipe to the next */
export function Focus({ n, center, method, setMethod, sel, setSel, go, lens, setLens }) {
  const list = listFor(n, method);
  const at = Math.max(0, list.indexOf(sel ?? center));
  const phrase = list[at];
  const move = d => setSel(list[(at + d + list.length) % list.length]);
  const touch = useRef(null);
  const [index, setIndex] = useState(false);
  return <div className="focus">
    <MethodRail n={n} method={method} setMethod={k => { setMethod(k); setSel(null); }} />
    <div className="stage" tabIndex={0} aria-label={`${phrase}, ${at + 1} מתוך ${list.length}`}
      onKeyDown={e => { if (e.key === 'ArrowLeft') move(1); if (e.key === 'ArrowRight') move(-1); }}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 56) move(d > 0 ? 1 : -1); }}>
      <h2 aria-live="polite">{phrase}</h2>
      <p className="eq">{name(method)} = <b>{fmt(n)}</b></p>
      <Opening phrase={phrase} method={method} center={center} onNumber={go} lens={lens} setLens={setLens} bare />
    </div>
    <div className="walk">
      <button type="button" onClick={() => move(-1)}>הקודם</button>
      <button type="button" className="count" aria-expanded={index} onClick={() => setIndex(!index)}>{at + 1} / {list.length} · רשימה</button>
      <button type="button" onClick={() => move(1)}>הבא</button>
    </div>
    <div className="progress" aria-hidden="true"><i style={{ width: ((at + 1) / list.length * 100) + '%' }} /></div>
    {index && <ul className="words">{list.map(p => <li key={p}><button type="button" aria-pressed={p === phrase} onClick={() => { setSel(p); setIndex(false); }}>{p}</button></li>)}</ul>}
  </div>;
}

export const VARIANTS = [
  { id: 'daf', tag: 'א', title: 'הדף', C: Daf, line: 'כל השוויונות כטקסט אחד רציף, שיטה אחרי שיטה. לקריאה ארוכה ורגועה.' },
  { id: 'key', tag: 'ב', title: 'המפתח', C: Mafteach, line: 'היעילות של הדף הישן: כל שיטה והמילים שלה, כותרת דביקה וסרגל סמלים לקפיצה.' },
  { id: 'desk', tag: 'ג', title: 'שולחן החוקר', short: 'שולחן', C: Desk, line: 'למעלה המילים, למטה הפתיחה של המילה שנבחרה. בלי לעזוב את הרשימה.' },
  { id: 'cross', tag: 'ד', title: 'ההצלבות', C: Crossings, line: 'המילים מסודרות לפי עומק המפגש, עם אריג שמראה איפה שתי מילים נפגשות.' },
  { id: 'path', tag: 'ה', title: 'המסע', C: Path, line: 'ממילה למספר למילה. חוט זהב זוכר את הדרך, וחוזרים לכל תחנה.' },
  { id: 'focus', tag: 'ו', title: 'אחד־אחד', C: Focus, line: 'מילה אחת על המסך, אותיותיה פתוחות. מחליקים להבאה.' },
];
