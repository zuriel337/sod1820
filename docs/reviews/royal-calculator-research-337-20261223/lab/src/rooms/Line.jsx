import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cutOf, fmt, foldedProfile, HOW, lettersOf, profileOf, traceOf, classifyCalculatorInput, equivalentBase, labelOf } from "../engine.js";
import { ExpressionButton, NumberLink, Status, kinOf, rovingKeys } from "../ui.jsx";

const FIT_REFERENCE = 100;
const LARGEST = [86, 196];

/** The word hangs from a ruled line. A plumb line drops from every letter; its length is the letter's share of the number. */
export function Line({ expression, onExpression, method, onMethod, cut, onCut, autoFocus = false }) {
  const field = useRef(null), mirror = useRef(null), board = useRef(null);
  const [geo, setGeo] = useState({ size: 64, at: [], width: 0, lines: 1 });
  const letters = useMemo(() => lettersOf(expression), [expression]);
  const trace = useMemo(() => traceOf(expression, method), [expression, method]);
  const row = useMemo(() => profileOf(expression).find((r) => r.key === method), [expression, method]);
  const input = useMemo(() => classifyCalculatorInput(expression), [expression]);

  const measure = useCallback(() => {
    const m = mirror.current, b = board.current, f = field.current;
    if (!m || !b || !f) return;
    const width = b.clientWidth;
    const wide = width > 700;
    m.style.fontSize = `${FIT_REFERENCE}px`; m.style.whiteSpace = "pre"; m.style.width = "max-content";
    const natural = m.getBoundingClientRect().width || 1;
    const largest = LARGEST[wide ? 1 : 0], smallest = wide ? 40 : 27;
    const size = Math.max(smallest, Math.min(largest, Math.floor(((width - 12) / natural) * FIT_REFERENCE)));
    m.style.fontSize = `${size}px`; m.style.whiteSpace = "pre-wrap"; m.style.width = "100%";
    f.style.fontSize = `${size}px`; f.style.height = "0px"; f.style.height = `${f.scrollHeight}px`;
    const origin = b.getBoundingClientRect();
    const at = [...m.querySelectorAll("[data-l]")].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - origin.left + r.width / 2, w: r.width, top: r.top }; });
    const lines = new Set(at.map((p) => Math.round(p.top))).size || 1;
    setGeo({ size, at, width, lines });
  }, []);
  useLayoutEffect(measure, [measure, expression]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    ro.observe(board.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  const wide = geo.width > 700;
  // Smaller letters get longer plumb lines, so the instrument keeps one height while typing.
  const depth = (wide ? 176 : 104) + Math.max(0, (wide ? LARGEST[1] : LARGEST[0]) - geo.size) * 0.665;
  const under = -0.2 * geo.size; // the plumb starts at the foot of the letters
  const bars = useMemo(() => {
    if (!trace) return [];
    if (trace.shape === "sum") return trace.atoms.map((a, i) => ({ id: `a${i}`, x: geo.width * (i ? 0.3 : 0.7), w: 130, value: a.value, top: a.label, letters: null }));
    if (geo.lines > 1 || geo.at.length !== letters.length) return [];
    if (trace.shape === "between") return trace.parts.map((p) => ({ id: `l${p.from}`, x: (geo.at[p.from].x + geo.at[p.to].x) / 2, w: geo.at[p.from].w, value: p.value, from: geo.at[p.from].x, to: geo.at[p.to].x, letters: [p.from, p.to], name: `בין ${letters[p.from].ch} ל־${letters[p.to].ch}` }));
    return trace.parts.map((p, i) => ({ id: `l${i}`, x: geo.at[i].x, w: geo.at[i].w, value: p.value, top: p.to || p.name || p.built || null, letters: [i, i], name: p.ch }));
  }, [trace, geo, letters]);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const dense = !wide && bars.length > 11;

  // A cut is made by dragging over the plumb lines, by the arrow keys, or by selecting text in the field itself.
  const drag = useRef(null);
  const letterAt = (clientX) => {
    const x = clientX - board.current.getBoundingClientRect().left;
    let best = 0;
    geo.at.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(geo.at[best].x - x)) best = i; });
    return best;
  };
  const makeCut = (a, b) => { const from = Math.min(a, b), to = Math.max(a, b); onCut(from === 0 && to === letters.length - 1 ? null : { from, to }); };
  const canCut = letters.length > 1 && geo.lines === 1 && trace?.shape !== "sum";
  const pointer = {
    onPointerDown: (e) => { if (!canCut || e.button) return; drag.current = { start: letterAt(e.clientX), moved: false }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e) => { if (!drag.current) return; const at = letterAt(e.clientX); if (at !== drag.current.start) drag.current.moved = true; if (drag.current.moved) makeCut(drag.current.start, at); },
    onPointerUp: () => { const d = drag.current; drag.current = null; if (!d || d.moved) return; if (cut && cut.from === d.start && cut.to === d.start) onCut(null); else makeCut(d.start, d.start); },
    onPointerCancel: () => { drag.current = null; },
  };
  const keys = (e) => {
    if (e.key === "Escape") return onCut(null);
    const at = Number(document.activeElement?.dataset?.at);
    if (!Number.isInteger(at)) return undefined;
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return undefined;
    e.preventDefault();
    const next = Math.max(0, Math.min(letters.length - 1, at + step));
    board.current.querySelector(`[data-at="${next}"]`)?.focus();
    if (e.shiftKey) makeCut(cut ? (step > 0 ? cut.from : cut.to) : at, next);
    return undefined;
  };
  const fromSelection = () => {
    const f = field.current;
    if (!f || document.activeElement !== f || f.selectionStart === f.selectionEnd) return;
    const isLetter = (c) => /[א-ת]/.test(c);
    const before = [...f.value.slice(0, f.selectionStart)].filter(isLetter).length;
    const inside = [...f.value.slice(f.selectionStart, f.selectionEnd)].filter(isLetter).length;
    if (inside) makeCut(before, before + inside - 1);
  };
  const selection = useRef(null);
  selection.current = fromSelection;
  useEffect(() => { const f = () => selection.current(); document.addEventListener("selectionchange", f); return () => document.removeEventListener("selectionchange", f); }, []);
  const piece = cut && letters[cut.to] ? cutOf(expression, cut.from, cut.to) : null;
  const inCut = (b) => !piece || (b.letters && b.letters[0] >= cut.from && b.letters[1] <= cut.to);
  const describe = trace?.parts?.length ? trace.parts.map((p) => `${p.ch || ""} ${p.value}`).join(", ") : "";
  const words = expression.trim().split(/\s+/).filter(Boolean);

  return (
    <section className="line" aria-label="חישוב הביטוי">
      <div className="over">
        <p className="how"><b>{labelOf(method)}</b> <span>{HOW[method]}</span></p>
        <output className="total" htmlFor="expression" aria-live="polite">
          {row?.value > 0 ? <NumberLink n={row.value} expression={expression.trim()} method={method} /> : <span className="none">{letters.length && row ? "…" : "0"}</span>}
        </output>
      </div>
      <div className="rule" ref={board} onKeyDown={keys}>
        <label className="sr" htmlFor="expression">מילה או משפט לחישוב</label>
        <textarea id="expression" ref={field} rows={1} value={expression} autoFocus={autoFocus} enterKeyHint="done" autoComplete="off" autoCorrect="off" spellCheck={false}
          placeholder="כתבו מילה" maxLength={120}
          onChange={(e) => { onCut(null); onExpression(e.target.value.replace(/\n/g, " ")); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
        <div className="mirror" ref={mirror} aria-hidden="true">
          {[...(expression || "כתבו מילה")].map((c, i) => <span key={i} data-l={/[א-ת]/.test(c) && expression ? i : undefined}>{c}</span>)}
        </div>
        <div className={`plumbs${dense ? " dense" : ""}${canCut ? " can" : ""}`} style={{ height: depth + 54, marginTop: under }} {...pointer}
          role="group" aria-label={`${labelOf(method)}: ${describe}`}>
          {bars.map((b, i) => {
            const len = Math.max(2, (b.value / max) * depth);
            return (
              <button key={b.id} type="button" tabIndex={canCut && (cut ? b.letters?.[0] === cut.from : i === 0) ? 0 : -1} disabled={!canCut} data-at={b.letters?.[0]}
                className={`plumb${inCut(b) ? "" : " off"}`} style={{ left: b.x, "--len": `${len}px`, "--k": len / depth, "--w": `${Math.max(24, b.w)}px`, "--d": `${depth}px` }}
                aria-label={`${b.name || b.top || ""} ${b.value}`} onClick={(e) => { if (e.detail === 0 && canCut) makeCut(b.letters[0], b.letters[1]); }}>
                {b.from != null ? <i className="arc" style={{ width: Math.abs(b.from - b.to) }} /> : null}
                <i className="cord" />
                <span className="bob">{b.top ? <em>{b.top}</em> : null}<b>{fmt(b.value)}</b></span>
              </button>
            );
          })}
          {geo.lines > 1 && trace && trace.shape !== "sum" ? (
            <ul className="words">{words.map((w, i) => { const v = profileOf(w).find((r) => r.key === method)?.value; return <li key={i}><ExpressionButton text={w} onPick={onExpression} />{v > 0 ? <NumberLink n={v} /> : null}</li>; })}</ul>
          ) : null}
          {!trace && letters.length ? <p className="wait">{labelOf(method)} מחושב רק במנוע השרת. בפריוויו הוא זמין לביטויי הדוגמה.</p> : null}
        </div>
      </div>
      <div className="cutrow" aria-live="polite">
        {piece ? <>
          <span>בחיתוך</span><ExpressionButton text={piece.phrase} onPick={(t) => { onCut(null); onExpression(t); }} /><NumberLink n={piece.value} expression={piece.phrase} />
          <span>{fmt(row?.value && method === "רגיל" ? row.value - piece.value : profileOf(expression)[0].value - piece.value)} נשארים</span>
          <button type="button" className="quiet" onClick={() => onCut(null)}>לבטל</button>
        </> : input.notice ? <span>{input.notice}</span>
          : letters.length ? <>{row ? <Status status={row.status} /> : null}{canCut ? <span className="tip">גררו על האותיות כדי לחתוך חלק מהמילה</span> : null}</> : <span>כתבו מילה בעברית, או התחילו מאחת מהדוגמאות.</span>}
      </div>
      <Tape expression={expression} method={method} onMethod={(k) => { onMethod(k); }} />
    </section>
  );
}

/** One stop for every calculation that is really different. Equivalent methods travel together. */
export function Tape({ expression, method, onMethod }) {
  const rows = useMemo(() => foldedProfile(expression).filter((r) => r.value > 0 || r.status === "waiting"), [expression]);
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const active = rows.find((r) => r.key === method || r.also.some((a) => a.key === method))?.key;
  useEffect(() => {
    const el = box.current?.querySelector("[aria-checked=true]");
    if (!el || open) return;
    const b = box.current;
    const x = el.offsetLeft - (b.clientWidth - el.offsetWidth) / 2;
    b.scrollTo({ left: x, behavior: "instant" });
  }, [active, open]);
  useEffect(() => {
    // A folded name follows its host when the letters change (for example when a final letter is removed).
    if (rows.length && !active) onMethod(equivalentBase(method, expression) || "רגיל");
  }, [rows, active, method, expression, onMethod]);
  if (!rows.length) return <div className="tape empty" aria-hidden="true" />;
  return (
    <div className={`tapebox${open ? " open" : ""}`}>
      <div className="tape" role="radiogroup" aria-label="שיטת החישוב" ref={box}
        onKeyDown={(e) => { const to = rovingKeys(e, "[role=radio]"); if (to >= 0) onMethod(rows[to].key); }}>
        {rows.map((r) => (
          <button key={r.key} type="button" role="radio" aria-checked={r.key === active} tabIndex={r.key === active ? 0 : -1} onClick={() => onMethod(r.key)}>
            <span>{r.label}</span><b>{r.value > 0 ? fmt(r.value) : "…"}</b>
            {r.also.length ? <small>וגם {r.also.map((a) => a.label.replace("–", "\u2060–\u2060")).join(", ")}</small> : null}
          </button>
        ))}
      </div>
      <button type="button" className="quiet all" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "לצמצם לשורה" : `כל ${rows.length} החישובים`}</button>
    </div>
  );
}

/** One worthwhile connection, once: verified and published expressions with the same number. */
export function Discovery({ expression, method, onExpression, onMeet }) {
  const row = profileOf(expression).find((r) => r.key === method);
  const n = row?.value;
  if (!(n > 0)) return <p className="discovery" />;
  const kin = kinOf(n, expression.trim(), 3, 25);
  if (!kin.known) return <p className="discovery"><span>לפריוויו נשמרו קשרים רק לביטויי הדוגמה. את הקשרים של {fmt(n)} רואים ב</span><NumberLink n={n}>דף המספר</NumberLink></p>;
  if (!kin.words.length) return <p className="discovery"><span>עדיין אין במאגר ביטוי נוסף ששווה</span><NumberLink n={n} /></p>;
  return (
    <p className="discovery">
      <NumberLink n={n} /><span>{method === "רגיל" ? "הוא גם" : "הוא ברגיל גם"}</span>
      {kin.words.map((w) => <ExpressionButton key={w} text={w} onPick={onMeet || onExpression} title={onMeet ? `להשוות אל ${w}` : undefined} />)}
      {kin.total > kin.words.length + 1 ? <span>ועוד {kin.total >= 200 ? "כ־200" : kin.total - kin.words.length - 1} במאגר</span> : null}
    </p>
  );
}
