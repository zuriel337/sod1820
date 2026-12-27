import { useMemo, useState } from "react";
import { coincidence, fmt, foldedProfile, meetingPartners, meetings, REGISTRY, isAnagram, onlyHeb } from "../engine.js";
import { ExpressionButton, NumberLink, useWidth } from "../ui.jsx";

const KNOT_GAP = 52;

/** Two expressions, one thread for every number both of them reach. */
export function Loom({ expression, onExpression, other, onOther, embedded = false }) {
  const [ref, width] = useWidth();
  const [all, setAll] = useState(true);
  const a = expression.trim(), b = other.trim();
  const ready = onlyHeb(a).length > 0 && onlyHeb(b).length > 0;
  const met = useMemo(() => (ready ? meetings(a, b) : null), [a, b, ready]);
  const partners = useMemo(() => (onlyHeb(a).length ? meetingPartners(a, 8) : []), [a]);
  const model = useMemo(() => {
    if (!met) return null;
    const A = new Map(foldedProfile(a).filter((r) => !r.derived && r.value > 0).map((r) => [r.key, r]));
    const B = new Map(foldedProfile(b).filter((r) => !r.derived && r.value > 0).map((r) => [r.key, r]));
    const hitA = new Map(), hitB = new Map();
    met.list.forEach((m, i) => { m.a.forEach((r) => hitA.set(r.key, i)); m.b.forEach((r) => hitB.set(r.key, i)); });
    let y = 0;
    const rows = REGISTRY.filter((m) => A.has(m.key) || B.has(m.key)).filter((m) => all || hitA.has(m.key) || hitB.has(m.key)).map((m) => {
      const hit = hitA.has(m.key) || hitB.has(m.key);
      const h = hit ? 46 : 25;
      const r = { key: m.key, label: m.label, a: A.get(m.key), b: B.get(m.key), ka: hitA.get(m.key), kb: hitB.get(m.key), hit, y, h };
      y += h;
      return r;
    });
    const at = new Map(rows.map((r) => [r.key, r.y + r.h / 2]));
    const knots = met.list.map((m, i) => { const ys = [...m.a, ...m.b].map((r) => at.get(r.key)); return { ...m, i, y: ys.reduce((s, v) => s + v, 0) / ys.length }; }).sort((p, q) => p.y - q.y);
    knots.forEach((k, i) => { if (i && k.y - knots[i - 1].y < KNOT_GAP) k.y = knots[i - 1].y + KNOT_GAP; });
    const height = Math.max(y, knots.length ? knots[knots.length - 1].y + 30 : 0, 60);
    return { rows, at, knots, height };
  }, [met, a, b, all]);
  const side = width > 700 ? 250 : width * 0.36;
  const mid = width / 2;

  return (
    <section className="loom" aria-label="קשר בין שני ביטויים">
      <div className={`pair${embedded ? " one" : ""}`}>
        {embedded ? <p className="anchor"><b>{a || "הביטוי"}</b> עם</p> : <label><span className="sr">הביטוי הראשון</span><input id="loom-a" value={expression} onChange={(e) => onExpression(e.target.value)} placeholder="ביטוי" maxLength={60} autoComplete="off" spellCheck={false} /></label>}
        {embedded ? null : <button type="button" className="swap" aria-label="להחליף צדדים" onClick={() => { onExpression(other); onOther(expression); }}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8h14l-3-3M20 16H6l3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>}
        <label><span className="sr">הביטוי השני</span><input id="loom-b" value={other} onChange={(e) => onOther(e.target.value)} placeholder="ביטוי נוסף" maxLength={60} autoComplete="off" spellCheck={false} /></label>
      </div>
      <p className="verdict" aria-live="polite">{!ready ? "כתבו שני ביטויים בעברית." : a === b ? "זה אותו ביטוי. החליפו אחד מהם." : isAnagram(a, b) ? "שני הביטויים בנויים מאותן אותיות, ולכן השוויון מובן מאליו."
        : met.list.length === 0 ? `${a} ו${b} אינם נפגשים באותו מספר באף שיטה.`
          : met.list.length === 1 ? `${a} ו${b} נפגשים במספר אחד.` : `${a} ו${b} נפגשים ב־${met.list.length} מספרים.`}</p>
      <div className="warp" ref={ref} style={{ height: model ? model.height : 120 }}>
        {model && width ? <>
          <svg width={width} height={model.height} aria-hidden="true">
            {model.rows.map((r) => <line key={r.key} x1={width - side} x2={side} y1={r.y + r.h / 2} y2={r.y + r.h / 2} className="strand" />)}
            {model.knots.map((k) => <g key={k.value} className={k.same ? "same" : "cross"}>
              {k.a.map((r) => { const y = model.at.get(r.key), x = width - side; return <path key={`a${r.key}`} d={`M${x} ${y}C${(x + mid) / 2} ${y} ${(x + mid) / 2} ${k.y} ${mid} ${k.y}`} />; })}
              {k.b.map((r) => { const y = model.at.get(r.key); return <path key={`b${r.key}`} d={`M${side} ${y}C${(side + mid) / 2} ${y} ${(side + mid) / 2} ${k.y} ${mid} ${k.y}`} />; })}
            </g>)}
          </svg>
          {model.rows.map((r) => <div key={r.key} className={`weft${r.hit ? " hit" : ""}`} style={{ top: r.y, height: r.h }}>
            <span style={{ width: side }} className={r.ka != null ? "on" : ""}>{r.a ? <><i>{r.label}</i><b>{fmt(r.a.value)}</b></> : null}</span>
            <span style={{ width: side }} className={r.kb != null ? "on" : ""}>{r.b ? <><b>{fmt(r.b.value)}</b><i>{r.label}</i></> : null}</span>
          </div>)}
          {model.knots.map((k) => <div key={k.value} className="knotat" style={{ top: k.y, left: mid }}><NumberLink n={k.value} className={`knot ${k.same ? "same" : "cross"}`} /></div>)}
        </> : null}
      </div>
      <div className="under">
        <span className="key"><i className="same" />אותה שיטה בשני הצדדים</span><span className="key"><i className="cross" />שיטות שונות</span>
        <button type="button" className="quiet" aria-pressed={!all} onClick={() => setAll(!all)}>{all ? "רק השיטות שנפגשות" : "כל השיטות"}</button>
      </div>
      {partners.length ? <div className="partners"><h2>מי עוד נפגש עם {a}</h2>
        <div className="flow">{partners.map((p) => <span key={p.expression} className={`mate${p.expression === b ? " now" : ""}`}><ExpressionButton text={p.expression} onPick={onOther} title={`להשוות אל ${p.expression}`} />{p.list.slice(0, 2).map((m) => <NumberLink key={m.value} n={m.value} />)}</span>)}</div></div> : null}
      {ready && met.list.length && !isAnagram(a, b) && a !== b ? <Chance a={a} b={b} count={met.list.length} /> : null}
    </section>
  );
}

/** How ordinary is a meeting like this? A baseline of neutral phrases, never a truth score. */
export function Chance({ a, b, count }) {
  const c = useMemo(() => coincidence(a, count), [a, count]);
  const bars = Array.from({ length: Math.max(count, c.histogram.length - 1) + 1 }, (_, i) => ({ i, n: c.histogram[i] || 0 }));
  const share = c.atLeast / c.size;
  const word = count === 1 ? "מספר משותף אחד לפחות" : `${count} מספרים משותפים לפחות`;
  return (
    <div className="chance">
      <h2>כמה זה שכיח?</h2>
      <p>השווינו את {a} ל־{c.size} ביטויים רגילים, כמו חלון, גשר וספר יצירה. {c.atLeast === 0 ? `אף אחד מהם לא הגיע ל${count === 1 ? "מספר משותף" : `־${count} מספרים משותפים`}, כמו שיש כאן עם ${b}.`
        : <>ל־<b>{c.atLeast}</b> מהם יש איתו {word}. {share < 0.05 ? "זה מפגש נדיר במדגם הזה." : share < 0.2 ? "זה קורה לפעמים גם בלי קשר מיוחד." : "זה קורה הרבה, ולכן המספר לבדו אומר מעט."}</>}</p>
      <table><caption className="sr">מספר הביטויים במדגם לפי כמות המספרים המשותפים</caption><tbody>
        {bars.map(({ i, n }) => <tr key={i} className={i === count ? "here" : ""}><th scope="row">{i === 0 ? "אין מפגש" : i === 1 ? "מפגש אחד" : `${i} מפגשים`}</th><td><span className="share" style={{ width: `${(n / c.size) * 100}%` }} /><b>{n}</b>{i === count ? <em>{a} ו{b}</em> : null}</td></tr>)}
      </tbody></table>
      <p className="fine">המדגם מתאר שכיחות בלבד. הוא אינו קובע אם יש קשר במשמעות.</p>
    </div>
  );
}
