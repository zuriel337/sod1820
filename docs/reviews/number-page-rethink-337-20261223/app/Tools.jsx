// Context tools. Opened only on request, so the page of study stays quiet.
import React, { useState } from 'react';
import RoyalSheet2029 from '../../../../src/components/experience2029/RoyalSheet2029.jsx';
import { data, fmt, name, fam, byMethod, hits, letters, opened, words, onlyHeb, valueOf, sumOf } from './data.js';

export const TOOL_TABS = [['tree', 'עץ'], ['book', 'ספר חי'], ['roads', 'מסעות'], ['stats', 'סטטיסטיקה'], ['sources', 'מקורות'], ['actions', 'פעולות']];
const plain = html => String(html || '').replace(/&quot;/g, '"').replace(/&#8217;|&#039;/g, '’').replace(/&#8211;/g, '–').replace(/&amp;/g, '&');

// The tree of discoveries: a branch exists only for a stored link; leaves show how much waits at its end.
function Tree({ n, go }) {
  const x = data.numbers[n];
  const links = [
    ...x.neighbors.slice(0, 7).map(v => ({ v: v.value, leaves: v.via_gallery + v.via_topic, say: `${v.via_gallery} גלריות משותפות, ${v.via_topic} נושאים` })),
    ...(x.zero?.scale_chain?.[1] ? [{ v: x.zero.scale_chain[1], leaves: 1, say: 'פי עשר, אותו שורש ספרות' }] : []),
  ];
  const [pick, setPick] = useState(null);
  const H = 96 + links.length * 46, W = 340, X = W / 2;
  return <div className="tree">
    <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`עץ הקשרים של ${n}`}>
      <path className="trunk" d={`M ${X} ${H - 50} C ${X - 9} ${H * .66}, ${X + 9} ${H * .36}, ${X} 26`} />
      {links.map((l, i) => {
        const side = i % 2 ? -1 : 1, y = 34 + i * 46, ex = X + side * 96, base = y + 44;
        return <g key={l.v} role="button" tabIndex={0} aria-label={`${l.v}: ${l.say}`} aria-pressed={pick?.v === l.v}
          onClick={() => setPick(l)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setPick(l))}>
          <rect className="hit" x={side > 0 ? X + 8 : 0} y={y - 22} width={X - 8} height="44" />
          <path className="branch" d={`M ${X} ${base} C ${X + side * 30} ${base - 34}, ${X + side * 58} ${y}, ${ex} ${y}`} />
          {Array.from({ length: Math.min(9, l.leaves) }, (_, j) => <ellipse key={j} className="leaf" cx={X + side * (38 + j * 6.4)} cy={y + 11 - j * 1.25 + (j % 2 ? -6 : 5)} rx="5" ry="2.3" transform={`rotate(${side * (j % 2 ? -34 : 34)} ${X + side * (38 + j * 6.4)} ${y + 11 - j * 1.25 + (j % 2 ? -6 : 5)})`} />)}
          <circle className="fruit" cx={ex} cy={y} r="6" />
          <text className="num" x={ex + side * 14} y={y + 5} textAnchor={side > 0 ? 'start' : 'end'} direction="ltr">{fmt(l.v)}</text>
        </g>;
      })}
      <ellipse className="rootseal" cx={X} cy={H - 30} rx="50" ry="24" />
      <text className="root" x={X} y={H - 22} textAnchor="middle" direction="ltr">{fmt(n)}</text>
    </svg>
    <p className="note" aria-live="polite">{pick ? <><b>{fmt(pick.v)}</b> · {pick.say}{data.numbers[pick.v] && <button type="button" className="quiet" onClick={() => go(pick.v)}>לפתוח את הדף</button>}</> : 'ענף הוא קשר שמור. העלים מראים כמה מחכה בקצהו.'}</p>
  </div>;
}

// The living book: the phrase on one side, its count built word by word (or letter by letter) with the running total.
function Book({ phrase, method }) {
  if (!opened(method, phrase)) method = 'רגיל';
  const list = words(phrase);
  const single = list.length === 1;
  let rows = [];
  if (method !== 'מילוי' && (single || method === 'משולש מדרגות')) {
    const m = letters(method, phrase);
    rows = (m?.segs || []).map(s => ({ label: s.ch ?? s.from ?? s.label, parts: [s.val], val: s.val }));
  } else {
    rows = list.map(w => { const m = letters(method, w); const parts = (m?.segs || []).map(s => s.val); return { label: w, parts, val: sumOf(m) }; });
  }
  const max = Math.max(...rows.map(r => r.val), 1);
  let run = 0;
  const total = valueOf(phrase, method);
  return <div className="book">
    <p className="source"><b>{phrase}</b><span>{name(method)}</span></p>
    <ol data-fam={fam(method)}>
      {rows.map((r, i) => { run += r.val; return <li key={i}>
        <b>{r.label}</b>
        <span className="stones" style={{ width: Math.max(8, r.val / max * 100) + '%' }} aria-hidden="true">{r.parts.filter(Boolean).map((v, j) => <i key={j} style={{ flexGrow: v }} />)}</span>
        <small>{fmt(run)}</small>
      </li>; })}
    </ol>
    <p className="total"><span>יחד</span><b>{fmt(total ?? run)}</b></p>
  </div>;
}

function Roads({ n, go }) {
  const x = data.numbers[n];
  return <>
    <h3>סולם האפסים</h3>
    <p className="beads">{(x.zero?.scale_chain || []).map((v, i) => <span key={v} data-here={i === 0 || undefined}>{fmt(v)}</span>)}</p>
    <p className="note">{x.zero?.note}</p>
    <h3>לאן ממשיכים מכאן</h3>
    <ul className="roads">{x.neighbors.map(v => <li key={v.value}><button type="button" disabled={!data.numbers[v.value]} onClick={() => go(v.value)}><b>{fmt(v.value)}</b><span>{v.via_gallery} גלריות · {v.via_topic} נושאים</span></button></li>)}</ul>
  </>;
}

function Stats({ n, onMethod }) {
  const groups = byMethod(n), max = Math.max(...groups.map(([, l]) => l.length));
  const x = data.numbers[n];
  return <>
    <p className="figures"><span><b>{hits(n).size}</b> ביטויים שווים</span><span><b>{groups.length}</b> שיטות</span><span><b>{x.verses.count}</b> פסוקים</span><span><b>{x.posts.length}</b> פוסטים</span></p>
    <h3>כמה ביטויים בכל שיטה</h3>
    <ul className="bars">{groups.map(([k, l]) => <li key={k}><button type="button" onClick={() => onMethod(k)}><span>{name(k)}</span><i><em style={{ width: l.length / max * 100 + '%' }} /></i><b>{l.length}</b></button></li>)}</ul>
  </>;
}

function Sources({ n }) {
  const x = data.numbers[n];
  return <>
    {x.anchors.map(a => <div key={a.fact}><h3>{a.category}</h3><p className="quote">{a.fact}</p><p>{a.hint}</p></div>)}
    <h3>פסוקים בגימטריה {fmt(n)}</h3>
    {x.verses.verses.length ? x.verses.verses.map(v => <p className="quote" key={v.ref}>{v.text}<small>{v.ref}</small></p>) : <p className="note">לא נמצא פסוק שלם בערך הזה.</p>}
    <h3>פוסטים</h3>
    <ul className="posts">{x.posts.map(p => <li key={p.wp_id}>{plain(p.title)}<small>{String(p.date || '').slice(0, 4)}</small></li>)}</ul>
  </>;
}

const KEPT = [
  ['שמירה, הצמדה, למחקר, שיתוף, מחשבון', 'שורת פעולות אחת בראש הדף'],
  ['כל 32 השיטות', 'סרגל השיטות; שיטה בלי ביטוי שווה נפתחת דרך החיפוש'],
  ['פתיחת אותיות, מילוי, ריבוע', 'לחיצה על ביטוי'],
  ['הצלבות ושבע דרכי חקירה', 'לשונית ההצלבה וחלופה ד'],
  ['קריאת רזיאל, מנסרה, חוט', 'מתוך ביטוי פתוח'],
  ['ציר זמן וביוגרפיה של המספר', 'כלי המחקר, ליד המסעות'],
  ['פסוקים, פוסטים, עוגנים, גלריות', 'כלי המחקר, לשונית מקורות'],
];
function Actions() {
  return <>
    <p className="note">בפריוויו הפעולות אינן מחוברות. כאן מסומן היכן כל יכולת של דף המספר הקיים תשב.</p>
    <dl className="kept">{KEPT.map(([what, where]) => <div key={what}><dt>{what}</dt><dd>{where}</dd></div>)}</dl>
  </>;
}

export default function Tools({ n, phrase, method, tab, setTab, onClose, go, onMethod }) {
  return <RoyalSheet2029 titleId="tools-title" onClose={onClose} data-sheet="number-tools">
    <div className="tools">
      <header><h2 id="tools-title">{fmt(n)} · כלי המחקר</h2><button type="button" className="quiet" onClick={onClose}>סגירה</button></header>
      <div className="lenses" role="tablist" aria-label="כלי">{TOOL_TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
      <div className="toolbody" role="tabpanel" tabIndex={0} aria-label="תוכן הכלי">
        {tab === 'tree' && <Tree n={n} go={go} />}
        {tab === 'book' && <Book phrase={phrase} method={method} />}
        {tab === 'roads' && <Roads n={n} go={go} />}
        {tab === 'stats' && <Stats n={n} onMethod={onMethod} />}
        {tab === 'sources' && <Sources n={n} />}
        {tab === 'actions' && <Actions />}
      </div>
    </div>
  </RoyalSheet2029>;
}
