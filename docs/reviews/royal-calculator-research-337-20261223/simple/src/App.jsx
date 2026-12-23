// Three simple directions for the everyday calculator. Preview only; values come from the same adapter as the research lab.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { fmt, HOW, labelOf, profileOf, traceOf, valueOf, onlyHeb, SNAPSHOT } from "../../lab/src/engine.js";
import { kinOf, NumberLink, Status } from "../../lab/src/ui.jsx";

const METHODS = ["רגיל", "גדול", "סידורי", "אתבש", "מילוי", "מסתתר"];
const KEYS = [..."אבגדהוזחטיכלמנסעפצקרשתךםןףץ"];
const VIEWS = [["keys", "א · מקלדת"], ["tape", "ב · סרט חשבון"], ["list", "ג · רשימה"]];
const SAMPLES = ["משיח", "אהבה", "שלום עולם", "ביאת המשיח"];

const rowOf = (text, key) => profileOf(text).find((r) => r.key === key);

function Methods({ method, onMethod, expression }) {
  return (
    <div className="methods" role="radiogroup" aria-label="שיטת חישוב">
      {METHODS.map((k) => {
        const v = expression ? valueOf(expression, k) : null;
        return (
          <button key={k} type="button" role="radio" aria-checked={k === method} onClick={() => onMethod(k)}>
            <span>{labelOf(k)}</span><b>{v ? fmt(v) : "–"}</b>
          </button>
        );
      })}
    </div>
  );
}

function Same({ n, expression, onPick }) {
  if (!n) return <p className="same" />;
  const kin = kinOf(n, expression.trim(), 3, 24);
  if (!kin.known) return <p className="same"><span>ביטויים שווים ל־<NumberLink n={n} /> נמצאים בדף המספר</span></p>;
  if (!kin.words.length) return <p className="same"><span>אין עדיין ביטוי נוסף ששווה <NumberLink n={n} /></span></p>;
  return (
    <p className="same">
      <span>גם <NumberLink n={n} />:</span>
      {kin.words.map((w) => <button key={w} type="button" className="word" onClick={() => onPick(w)}>{w}</button>)}
    </p>
  );
}

function Share({ expression, method, value }) {
  const [said, setSaid] = useState("");
  useEffect(() => setSaid(""), [expression, method]);
  const send = async () => {
    const text = `${expression.trim()} = ${fmt(value)} (${labelOf(method)})`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setSaid("הועתק"); }
    } catch { setSaid(text); }
  };
  return <><button type="button" className="act" disabled={!value} onClick={send}>לשתף את התוצאה</button>{said && <span className="said" role="status">{said}</span>}</>;
}

/* ── A. a real calculator: the letters and their values are the keys ── */
function Keys({ expression, setExpression, method, setMethod }) {
  const [system, setSystem] = useState(false);
  const field = useRef(null);
  const row = rowOf(expression, method);
  const trace = useMemo(() => traceOf(expression, method), [expression, method]);
  const keyValue = (c) => (method === "מסתתר" ? "" : valueOf(c, method) || "");
  const press = (c) => setExpression((t) => (t + c).slice(0, 80));
  return (
    <section className="calc" aria-label="מחשבון עם מקלדת">
      <div className="screen">
        <div className="line1">
          <input ref={field} value={expression} onChange={(e) => setExpression(e.target.value)} inputMode={system ? "text" : "none"} aria-label="מילה או ביטוי" placeholder="הקישו אותיות" autoComplete="off" spellCheck={false} />
          <button type="button" className="icon" aria-label="ניקוי" disabled={!expression} onClick={() => setExpression("")}>✕</button>
        </div>
        <output className="big">{row?.value ? <NumberLink n={row.value} expression={expression.trim()} method={method} /> : <span>0</span>}</output>
        <p className="sum">{trace?.parts?.length ? trace.parts.map((p) => p.value).join(" + ") : trace?.atoms?.map((a) => a.value).join(" + ") || " "}</p>
      </div>
      <Methods method={method} onMethod={setMethod} expression={expression} />
      <Same n={row?.value} expression={expression} onPick={setExpression} />
      <div className="keys" role="group" aria-label="אותיות">
        {KEYS.map((c) => <button key={c} type="button" onClick={() => press(c)}><b>{c}</b><small>{keyValue(c)}</small></button>)}
        <button type="button" className="space" onClick={() => press(" ")}>רווח</button>
        <button type="button" className="del" aria-label="מחיקת אות" onClick={() => setExpression((t) => t.slice(0, -1))}>⌫</button>
      </div>
      <div className="foot">
        <button type="button" className="act" aria-pressed={system} onClick={() => { setSystem(!system); setTimeout(() => field.current?.focus(), 0); }}>{system ? "מקלדת אותיות" : "מקלדת הטלפון"}</button>
        <Share expression={expression} method={method} value={row?.value} />
      </div>
    </section>
  );
}

/* ── B. adding-machine tape: the calculation is what you read ── */
function Tape({ expression, setExpression, method, setMethod }) {
  const row = rowOf(expression, method);
  const trace = useMemo(() => traceOf(expression, method), [expression, method]);
  const words = [];
  if (trace?.parts?.length && trace.shape !== "between") {
    for (const p of trace.parts) (words[p.word] ||= []).push(p);
  }
  let run = 0;
  return (
    <section className="tapeview" aria-label="סרט חשבון">
      <input className="field" value={expression} onChange={(e) => setExpression(e.target.value)} aria-label="מילה או ביטוי" placeholder="כתבו מילה" autoComplete="off" spellCheck={false} />
      <Methods method={method} onMethod={setMethod} expression={expression} />
      <div className="paper">
        <p className="head">{HOW[method]}</p>
        {trace?.parts?.length > 0 && trace.shape !== "between" && <p className="cols" aria-hidden="true"><span>אות</span><span /><span>ערך</span><span>מצטבר</span></p>}
        {words.filter(Boolean).map((parts, w) => (
          <ol key={w}>
            {parts.map((p, i) => {
              run += p.value;
              return <li key={i}><b>{p.ch}</b><span>{p.to ? `נעשית ${p.to}` : p.name || p.built || ""}</span><em>{fmt(p.value)}</em><small>{fmt(run)}</small></li>;
            })}
            {words.length > 1 && <li className="sub"><span>{parts.map((p) => p.ch).join("")}</span><em>{fmt(parts.reduce((s, p) => s + p.value, 0))}</em></li>}
          </ol>
        ))}
        {trace?.shape === "between" && <ol>{trace.parts.map((p, i) => <li key={i}><b /><span>הפרש {i + 1}</span><em>{fmt(p.value)}</em><small /></li>)}</ol>}
        {!onlyHeb(expression).length && <p className="empty">כל אות שתכתבו תופיע כאן בשורה משלה.</p>}
        <p className="total"><span>סך הכול</span><output>{row?.value ? <NumberLink n={row.value} expression={expression.trim()} method={method} /> : "0"}</output></p>
      </div>
      <Same n={row?.value} expression={expression} onPick={setExpression} />
      <div className="foot"><Share expression={expression} method={method} value={row?.value} />{row && <Status status={row.status} />}</div>
    </section>
  );
}

/* ── C. one field, one list: everything answered without choosing first ── */
function List({ expression, setExpression, method, setMethod }) {
  const has = onlyHeb(expression).length > 0;
  return (
    <section className="listview" aria-label="רשימת שיטות">
      <input className="field" value={expression} onChange={(e) => setExpression(e.target.value)} aria-label="מילה או ביטוי" placeholder="כתבו מילה" autoComplete="off" spellCheck={false} />
      <ul>
        {METHODS.map((k) => {
          const row = rowOf(expression, k);
          const open = k === method && has;
          const trace = open ? traceOf(expression, k) : null;
          return (
            <li key={k} className={open ? "open" : ""}>
              <div className="r">
                <button type="button" aria-expanded={open} onClick={() => setMethod(open ? "" : k)}><span>{labelOf(k)}</span><small>{HOW[k]}</small></button>
                <output>{row?.value ? <NumberLink n={row.value} expression={expression.trim()} method={k} /> : "–"}</output>
              </div>
              {open && (
                <div className="more">
                  <ol aria-label="ערכי האותיות">
                    {(trace?.parts || []).map((p, i) => <li key={i} className={i && p.word !== trace.parts[i - 1].word ? "gap" : ""}><b>{p.ch ? (p.to || p.ch) : "↔"}</b><small>{fmt(p.value)}</small></li>)}
                  </ol>
                  <Same n={row?.value} expression={expression} onPick={setExpression} />
                  <Share expression={expression} method={k} value={row?.value} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const PAGES = { keys: Keys, tape: Tape, list: List };
const WHY = {
  keys: "מחשבון ממש: על כל מקש כתוב הערך של האות, והוא מתחלף לפי השיטה.",
  tape: "כמו סרט של מכונת חישוב: כל אות בשורה, סכום רץ, וסך הכול בתחתית.",
  list: "שדה אחד, וכל השיטות מתחתיו. נוגעים בשיטה כדי לראות איך יצא המספר.",
};

export default function App({ restored }) {
  const viewFromHash = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : null);
  const [view, setView] = useState(() => viewFromHash() || restored.view || "keys");
  const [expression, setExpression] = useState(restored.expression ?? "משיח");
  const [method, setMethod] = useState(restored.method ?? "רגיל");
  const [palette, setPalette] = useState(restored.palette ?? "night");
  useEffect(() => { document.documentElement.dataset.palette = palette; }, [palette]);
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ({ view, expression, method, palette })); }, [view, expression, method, palette]);
  useEffect(() => { const f = () => { const v = viewFromHash(); if (v) setView(v); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const Page = PAGES[view];
  return (
    <>
      <nav aria-label="אפשרויות">
        {VIEWS.map(([k, label]) => <a key={k} href={`#${k}`} aria-current={view === k ? "page" : undefined} onClick={() => setView(k)}>{label}</a>)}
      </nav>
      <main>
        <Page expression={expression} setExpression={setExpression} method={method || (view === "list" ? "" : "רגיל")} setMethod={setMethod} />
      </main>
      <footer>
        <p>{WHY[view]}</p>
        <div className="samples">{SAMPLES.map((s) => <button key={s} type="button" className="word" onClick={() => setExpression(s)}>{s}</button>)}</div>
        <div className="palettes" role="radiogroup" aria-label="צבעים">
          {[["night", "לילה"], ["light", "בהיר"], ["parchment", "קלף"]].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={palette === k} onClick={() => setPalette(k)}>{l}</button>)}
        </div>
        <p className="note">תצוגה לניסוי, לא האתר החי. ביטויים שווים מוצגים לביטויי הדוגמה בלבד.</p>
      </footer>
    </>
  );
}
