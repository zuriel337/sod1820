// The opening of a phrase, in the form the reader chooses: letters, filling, square, crossings.
import React, { useState } from 'react';
import { letters as rawLetters } from './letters.js';
import { MethodSymbol } from '../../../../src/components/gematria2029/RoyalMethods2029.jsx';
import { fmt, name, fam, opened, sumOf, words, onlyHeb, valueOf, meetings, profile } from './data.js';

export const LENSES = [['letters', 'אותיות'], ['milui', 'מילוי'], ['square', 'ריבוע'], ['cross', 'הצלבה']];

export function Sym({ k, size = 20 }) {
  return <i className="sym" data-fam={fam(k)} style={{ '--s': size + 'px' }} aria-hidden="true"><MethodSymbol methodKey={k} /></i>;
}

function Total({ label, value }) {
  return <p className="total"><span>{label}</span><b>{fmt(value)}</b></p>;
}

// letter seals: each letter over its value, word by word
const MISSING = (method, phrase) => <><p className="note">בשיטה זו אין פתיחה לפי אותיות בפריוויו: הפירוט של המחשבון אינו מסתכם לערך שבמאגר, או שהשיטה מורכבת משתי שיטות.</p><Total label={name(method)} value={valueOf(phrase, method)} /></>;
function Letters({ phrase, method }) {
  const model = opened(method, phrase);
  if (!model) return MISSING(method, phrase);
  const byWord = method === 'משולש מדרגות' || model.type === 'diff';
  const groups = byWord ? words(phrase).map((w, i) => ({ i, segs: letterSegs(method, w) })) : [{ i: 0, segs: model.segs }];
  return <>
    <div className="seals" data-fam={fam(method)}>
      {groups.map(g => <div className="word" key={g.i}>
        {g.segs.map((s, j) => <span className="seal" key={j}>
          <b dir="rtl">{s.ch ?? s.from ?? s.label}</b>
          {s.to && <em>{s.to}</em>}
          {s.name && <em>{s.name}</em>}
          <small>{fmt(s.val)}</small>
        </span>)}
      </div>)}
    </div>
    <Total label={name(method)} value={valueOf(phrase, method) ?? sumOf(model)} />
  </>;
}
const letterSegs = (method, w) => rawLetters(method, w)?.segs || [];

// filling: every letter opens into the letters of its name
function Milui({ phrase }) {
  const model = opened('מילוי', phrase);
  if (!model) return MISSING('מילוי', phrase);
  return <>
    <div className="fill">
      {model.segs.map((s, i) => <div className="bloom" key={i}>
        <b>{s.from}</b>
        <div>{[...s.name].map((c, j) => <span key={j} className={j ? 'inner' : 'first'}>{c}</span>)}</div>
        <small>{fmt(s.val)}</small>
      </div>)}
    </div>
    <Total label="מילוי" value={valueOf(phrase, 'מילוי') ?? sumOf(model)} />
  </>;
}

// square: the letters build up row by row, as in the engine's running sum
function Square({ phrase }) {
  const list = words(phrase);
  const rows = [];
  for (const w of list) {
    const model = opened('ריבוע', w);
    const L = onlyHeb(w);
    (model?.segs || []).forEach((s, i) => rows.push({ letters: L.slice(0, i + 1), val: s.val }));
  }
  if (!rows.length) return null;
  return <>
    <div className="pyramid">
      {rows.map((r, i) => <div key={i}><span>{r.letters.map((c, j) => <i key={j}>{c}</i>)}</span><small>{fmt(r.val)}</small></div>)}
    </div>
    <Total label="ריבוע" value={valueOf(phrase, 'ריבוע') ?? rows.reduce((t, r) => t + r.val, 0)} />
  </>;
}

// crossing weave: two phrases, their method values as two columns, threads where they meet
export function Weave({ a, b, onNumber }) {
  const met = meetings(a, b);
  const pa = profile(a), pb = profile(b);
  if (!pa || !pb || a === b) return <p className="note">בוחרים ביטוי אחר מהרשימה כדי לראות היכן הוא נפגש עם «{a}».</p>;
  const main = ['רגיל', 'מילוי', 'מסתתר', 'קדמי', 'ריבוע', 'סידורי', 'אתבש', 'אלבם'];
  const keys = [...new Set([...met.map(m => m.method), ...main])].slice(0, 9);
  const H = 40, W = 320;
  const right = keys.map((k, i) => ({ k, v: pa[k], y: 30 + i * H }));
  const left = keys.map((k, i) => ({ k, v: pb[k], y: 30 + i * H }));
  return <div className="weave">
    <p className="pair"><b>{a}</b><span aria-hidden="true">⟷</span><b>{b}</b></p>
    <svg viewBox={`0 0 ${W} ${keys.length * H + 20}`} role="img" aria-label={`${a} ו${b} נפגשים ב־${met.length} שיטות`}>
      {right.map((r, i) => left.map((l, j) => r.v != null && r.v === l.v ? <path key={i + '-' + j} className="thread" data-same={i === j} d={`M ${W - 84} ${r.y} C ${W / 2 + 20} ${r.y}, ${W / 2 - 20} ${l.y}, 84 ${l.y}`} /> : null))}
      {right.map((r, i) => <g key={r.k} data-on={met.some(m => m.method === r.k)}>
        <text className="m" x={W / 2} y={r.y - 4} textAnchor="middle">{name(r.k)}</text>
        <text className="v" x={W - 4} y={r.y + 6} textAnchor="end" direction="ltr">{fmt(r.v)}</text>
        <text className="v" x={4} y={left[i].y + 6} textAnchor="start" direction="ltr">{fmt(left[i].v)}</text>
        <circle cx={W - 84} cy={r.y} r="4" /><circle cx={84} cy={left[i].y} r="4" />
      </g>)}
    </svg>
    <p className="note">{met.length ? `נפגשים ב־${met.length} שיטות: ${met.map(m => name(m.method) + ' ' + fmt(m.value)).join(' · ')}` : 'אין ביניהם שוויון באותה שיטה.'}</p>
    {onNumber && met.filter(m => m.value === 358 || m.value === 878).map(m => <button key={m.method} type="button" className="quiet" onClick={() => onNumber(m.value)}>לדף {fmt(m.value)}</button>)}
  </div>;
}

export function Opening({ phrase, method, center, lens, setLens, onNumber, bare }) {
  const [own, setOwn] = useState('letters');
  const value = lens ?? own, set = setLens ?? setOwn;
  return <div className="opening">
    <div className="lenses" role="tablist" aria-label="צורת הפתיחה">
      {LENSES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => set(id)}>{id === 'letters' && method !== 'רגיל' ? name(method) : label}</button>)}
    </div>
    {!bare && <p className="of"><b>{phrase}</b></p>}
    {value === 'letters' && <Letters phrase={phrase} method={method} />}
    {value === 'milui' && <Milui phrase={phrase} />}
    {value === 'square' && <Square phrase={phrase} />}
    {value === 'cross' && <Weave a={center} b={phrase} onNumber={onNumber} />}
  </div>;
}
