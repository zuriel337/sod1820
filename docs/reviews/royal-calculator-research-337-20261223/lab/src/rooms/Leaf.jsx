import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { fmt, foldedProfile, HOW, labelOf, letterClass, lettersOf, numberFacts, profileOf, relationsOf, traceOf, valueOf } from "../engine.js";
import { miluiLettersV, MILUI_VAR_DEFAULT } from "../../../../../../src/lib/gematria.js";
import { ExpressionButton, NumberLink, SITE, Status, kinOf } from "../ui.jsx";

const postHref = (p) => `${SITE}/${p.slug}`;

/** The word in the middle of the page, and around it what the letters, the numbers and the archive say about it. */
export function Leaf({ expression, onExpression, method, onMethod, trail = [], onTrail }) {
  const center = useRef(null);
  const [notch, setNotch] = useState(0);
  const [side, setSide] = useState(0);
  const rail = useRef(null);
  useLayoutEffect(() => { setNotch(center.current.offsetHeight); const ro = new ResizeObserver(() => setNotch(center.current.offsetHeight)); ro.observe(center.current); return () => ro.disconnect(); }, []);
  // On a phone the margins are pages of one rail; the rail is as tall as the open page.
  useLayoutEffect(() => {
    const el = rail.current;
    const size = () => { const open = panels()[side]; el.style.height = open && window.innerWidth < 900 ? `${open.offsetHeight + 8}px` : ""; };
    const ro = new ResizeObserver(size);
    panels().forEach((p) => ro.observe(p)); size();
    return () => ro.disconnect();
  });
  const text = expression.trim();
  const letters = useMemo(() => lettersOf(text), [text]);
  const row = profileOf(text).find((r) => r.key === method);
  const n = row?.value;
  const trace = useMemo(() => traceOf(text, method), [text, method]);
  const names = useMemo(() => miluiLettersV(text, MILUI_VAR_DEFAULT)?.segs || [], [text]);
  const seen = new Set();
  const distinct = letters.map((l, i) => ({ ...l, i })).filter((l) => !seen.has(l.ch) && seen.add(l.ch));
  const rel = relationsOf(n);
  const kin = kinOf(n, text, 9);
  const facts = numberFacts(n || 0);
  const folded = foldedProfile(text).filter((r) => r.value > 0 && !r.derived);
  const go = (t) => { onTrail?.([...trail.filter((x) => x !== text), text].slice(-6)); onExpression(t); };
  const sides = ["האותיות", "אותו מספר", "מן המאגר"];
  const panels = () => [...(rail.current?.querySelectorAll(".gloss") || [])];
  const show = (i) => { setSide(i); const el = panels()[i]; if (el && rail.current.scrollWidth > rail.current.clientWidth + 4) rail.current.scrollTo({ left: el.offsetLeft - rail.current.offsetLeft - (rail.current.clientWidth - el.offsetWidth), behavior: "smooth" }); };

  const kinds = [["אם", "מן האמות"], ["כפולה", "מן הכפולות"], ["פשוטה", "מן הפשוטות"]].map(([k, say]) => [distinct.filter((l) => letterClass(l.ch) === k).map((l) => l.ch), say]).filter(([list]) => list.length);
  const inner = (
    <div className="gloss inner">
      <h2>האותיות</h2>
      <p>{distinct.map((l) => { const s = names[l.i]; return <span key={l.i} className="note"><b>{l.ch}</b> ערכה {fmt(valueOf(l.ch))}, שמה {s?.name} ובמילוי {fmt(s?.val)}. </span>; })}</p>
      {kinds.length ? <p><b>בספר יצירה</b> {kinds.map(([list, say]) => `${list.join(", ")} ${say}`).join("; ")}. <a className="ref" href={`${SITE}/book/sefer-yetzirah`} target="_blank" rel="noopener">לספר</a></p> : null}
      <p><b>באותה מילה</b> {folded.filter((r) => r.key !== method).slice(0, 11).map((r) => <button key={r.key} type="button" className="ref" onClick={() => onMethod(r.key)}>{r.label} {fmt(r.value)}</button>)}</p>
    </div>
  );
  const same = (
    <div className="gloss kin">
      <h2>אותו מספר</h2>
      {kin.known && kin.words.length ? <p><b>{fmt(n)}</b> הוא גם {kin.words.map((w) => <ExpressionButton key={w} text={w} onPick={go} className="ref" />)}</p>
        : <p>{n ? <>לפריוויו לא נשמרו ביטויים ל־{fmt(n)}. </> : null}{n ? <NumberLink n={n} className="ref">לדף המספר</NumberLink> : null}</p>}
      {facts.length ? <p><b>במספר עצמו</b> {facts.join(". ")}.</p> : null}
      {rel?.neighbors?.length ? <p><b>בעץ האחד</b> לצד {fmt(n)} עומדים {rel.neighbors.map((x) => <NumberLink key={x} n={x} className="ref" />)}</p> : null}
    </div>
  );
  const sources = [...(rel?.topics || []).map((t) => ({ id: t.slug, title: t.title, href: `${SITE}/topic/${encodeURIComponent(t.slug)}`, kind: "נושא" })), ...(rel?.posts || []).map((p) => ({ id: p.slug, title: p.title, href: postHref(p), kind: `פוסט, ${p.date.slice(0, 4)}` }))];
  const archive = (
    <div className="gloss archive">
      <h2>מן המאגר</h2>
      {rel?.verses?.map((v) => <blockquote key={v.ref}>{v.text} <cite>{v.ref}</cite></blockquote>)}
      {sources.length ? <ul>{sources.map((x) => <li key={x.id}><a href={x.href} target="_blank" rel="noopener">{x.title}</a> <small>{x.kind}</small></li>)}</ul> : <p>לפריוויו לא נשמרו מקורות למספר הזה.</p>}
    </div>
  );
  return (
    <section className="leaf" aria-label="הביטוי כדף">
      {trail.length ? <nav className="trail" aria-label="השביל שלכם"><span>הגעתם דרך</span>{trail.map((t) => <ExpressionButton key={t} text={t} onPick={(x) => { onTrail(trail.slice(0, trail.indexOf(x))); onExpression(x); }} />)}</nav> : null}
      <div className="sheet" style={{ "--notch": `${notch}px` }}>
        <div className="core" ref={center}>
          <label className="sr" htmlFor="leaf-expression">הביטוי</label>
          <input id="leaf-expression" value={expression} onChange={(e) => onExpression(e.target.value)} maxLength={60} autoComplete="off" spellCheck={false} placeholder="כתבו מילה"
            style={{ fontSize: `clamp(26px, ${Math.min(15, 78 / Math.max(4, text.length))}vw, ${Math.max(34, Math.min(104, 640 / Math.max(5, text.length)))}px)` }} />
          <p className="eq">{trace?.parts?.length && trace.parts.length <= 14 ? trace.parts.map((p) => fmt(p.value)).join(" + ") : trace?.atoms ? trace.atoms.map((a) => fmt(a.value)).join(" + ") : ""}</p>
          <p className="sum">{n > 0 ? <NumberLink n={n} expression={text} method={method} /> : "0"}</p>
          <p className="how"><b>{labelOf(method)}</b> {HOW[method]} {row ? <Status status={row.status} /> : null}</p>
        </div>
        <div className="sidetabs" role="tablist" aria-label="שולי הדף">{sides.map((s, i) => <button key={s} type="button" role="tab" aria-selected={side === i} onClick={() => show(i)}>{s}</button>)}</div>
        <div className="margins" ref={rail} onScroll={(e) => { const r = e.currentTarget; if (r.scrollWidth > r.clientWidth + 4) { const i = Math.round(Math.abs(r.scrollLeft) / r.clientWidth); if (i !== side) setSide(i); } }}>
          {inner}{same}{archive}
        </div>
      </div>
    </section>
  );
}
