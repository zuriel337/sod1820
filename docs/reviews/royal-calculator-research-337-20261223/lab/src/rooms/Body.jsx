import { useEffect, useMemo, useRef, useState } from "react";
import { fmt, lettersOf, traceOf, valueOf, GEM, onlyHeb, profileOf } from "../engine.js";
import { miluiLettersV, MILUI_VAR_DEFAULT } from "../../../../../../src/lib/gematria.js";
import { NumberLink, ExpressionButton, reducedMotion } from "../ui.jsx";

const ABC = [..."אבגדהוזחטיכלמנסעפצקרשת"];
const plain = (c) => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }[c] || c);
export const SHAPES = [
  { key: "רגיל", name: "שורה", say: "עמוד לכל אות. גובה העמוד הוא ערכה." },
  { key: "מילוי", name: "עומק", say: "מאחורי כל אות עומדות אותיות השם שלה." },
  { key: "קדמי", name: "מדרגות", say: "גרם מדרגות לכל אות. הוא מתחיל באל״ף ונגמר באות עצמה." },
  { key: "משולש מילה+משולש הפוך", name: "יהלום", say: "המילה נבנית אות אחר אות, ואז מתפרקת." },
  { key: "הכפלה", name: "לוחות", say: "כל אות היא ריבוע שהצלע שלו היא ערכה." },
];

/** Blocks whose total volume equals the value. Returns null when the blocks do not add up to the engine value. */
export function blocksOf(expression, key) {
  const letters = lettersOf(expression);
  const total = valueOf(expression, key);
  if (!letters.length || !total) return null;
  const g = (c) => valueOf(c, "רגיל");
  let blocks = [];
  if (key === "רגיל") blocks = letters.map((l, i) => ({ part: i, x: i, z: 0, v: g(l.ch), ch: l.ch }));
  else if (key === "מילוי") {
    const segs = miluiLettersV(expression, MILUI_VAR_DEFAULT)?.segs || [];
    blocks = segs.flatMap((s, i) => onlyHeb(s.name).map((ch, z) => ({ part: i, x: i, z, v: g(ch), ch, lead: z === 0 })));
  } else if (key === "קדמי") {
    blocks = letters.flatMap((l, i) => { const end = ABC.indexOf(plain(l.ch)); return ABC.slice(0, end + 1).map((ch, k) => ({ part: i, x: i, z: k, v: GEM[ch], ch, lead: k === end })); });
  } else if (key === "משולש מילה+משולש הפוך") {
    const n = letters.length;
    for (let r = 0; r < n; r += 1) for (let i = 0; i <= r; i += 1) blocks.push({ part: i, x: i - r / 2, z: r, v: g(letters[i].ch), ch: letters[i].ch, lead: r === n - 1 });
    for (let r = 0; r < n; r += 1) for (let i = r; i < n; i += 1) blocks.push({ part: i, x: i - r / 2 - (n - 1) / 2, z: n + r, v: g(letters[i].ch), ch: letters[i].ch });
  } else if (key === "הכפלה") blocks = letters.map((l, i) => ({ part: i, x: 0, z: 0, plate: g(l.ch), v: g(l.ch) ** 2, ch: l.ch }));
  if (blocks.reduce((s, b) => s + b.v, 0) !== total) return null;
  return { key, total, letters, blocks };
}

/** The word as a body. Drag turns it, the blade cuts it. */
export function Body({ expression, method, onMethod, onExpression }) {
  const host = useRef(null), scene = useRef(null);
  const shapeKey = SHAPES.some((s) => s.key === method) ? method : "רגיל";
  const model = useMemo(() => blocksOf(expression, shapeKey), [expression, shapeKey]);
  const [blade, setBlade] = useState(0);
  const [state, setState] = useState("loading");
  const n = model?.letters.length || 0;
  const at = Math.min(blade, Math.max(0, n - 1));
  useEffect(() => { setBlade(0); }, [expression]);
  useEffect(() => {
    let live = true;
    const el = host.current;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !scene.current) {
        import("./scene.js").then(({ createScene }) => {
          if (!live || scene.current) return;
          try { scene.current = createScene(el, { still: reducedMotion() }); setState("ready"); } catch { setState("none"); }
        }).catch(() => live && setState("none"));
      }
      scene.current?.setVisible(e.isIntersecting);
    }, { rootMargin: "200px" });
    io.observe(el);
    const theme = new MutationObserver(() => scene.current?.recolor());
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-palette"] });
    return () => { live = false; io.disconnect(); theme.disconnect(); scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { if (state === "ready") scene.current?.build(model); }, [state, model]);
  useEffect(() => { if (state === "ready") scene.current?.cut(at); }, [state, at, model]);
  const parts = useMemo(() => { if (!model) return []; return model.letters.map((l, i) => ({ ch: l.ch, v: model.blocks.filter((b) => b.part === i).reduce((s, b) => s + b.v, 0) })); }, [model]);
  const sum = (from, to) => parts.slice(from, to).reduce((s, p) => s + p.v, 0);
  const text = (from, to) => { let out = "", word = null; model.letters.slice(from, to).forEach((l) => { if (word != null && l.word !== word) out += " "; word = l.word; out += l.ch; }); return out; };
  const shape = SHAPES.find((s) => s.key === shapeKey);

  return (
    <section className="solid" aria-label="המילה כגוף">
      <div className="shapes" role="radiogroup" aria-label="צורת הגוף">
        {SHAPES.map((s) => { const v = valueOf(expression, s.key); return <button key={s.key} type="button" role="radio" aria-checked={s.key === shapeKey} onClick={() => onMethod(s.key)}><span>{s.name}</span><b>{v ? fmt(v) : ""}</b></button>; })}
      </div>
      <div className="stage" ref={host} role="img" aria-label={model ? `${shape.name} של ${expression}. נפח כולל ${model.total}. ${parts.map((p) => `${p.ch} ${p.v}`).join(", ")}` : "אין ביטוי"}>
        {state === "loading" ? <p className="wait" role="status">הגוף נבנה</p> : null}
        {state === "none" ? <div className="flat">{parts.map((p, i) => <span key={i} style={{ height: `${Math.max(4, (p.v / Math.max(...parts.map((q) => q.v))) * 100)}%` }}><b>{p.ch}</b></span>)}</div> : null}
      </div>
      <p className="say">{shape.say} הנפח כולו הוא {model ? <NumberLink n={model.total} expression={expression.trim()} method={shapeKey} /> : "0"}.</p>
      {n > 1 ? <div className="blade">
        <label htmlFor="blade">להב</label>
        <input id="blade" type="range" min={0} max={n - 1} step={1} value={at} onChange={(e) => setBlade(Number(e.target.value))} aria-valuetext={at ? `${text(0, at)} ${sum(0, at)}, ${text(at, n)} ${sum(at, n)}` : "הגוף שלם"} />
        <p aria-live="polite">{at ? <><span className="half"><ExpressionButton text={text(0, at)} onPick={onExpression} /><b>{fmt(sum(0, at))}</b></span><span className="half"><ExpressionButton text={text(at, n)} onPick={onExpression} /><b>{fmt(sum(at, n))}</b></span></> : <span>הזיזו את הלהב כדי לחתוך את הגוף</span>}</p>
      </div> : null}
    </section>
  );
}
export default Body;
