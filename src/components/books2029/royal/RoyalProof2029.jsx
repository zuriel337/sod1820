import React, { useEffect, useMemo, useRef, useState } from "react";
import { BOOKS, number } from "./torahRoom2029.js";
import { demanded, proofSummary } from "./museumModel2029.js";
import { AHAVAT_MEGILLOT } from "../../../data/ahavatTorahMegillot2029.js";
import { MEGILLOT_PRINT_ERRORS } from "../../../data/ahavatTorahMegillotSecond2029.js";

const NAMES = Object.fromEntries(AHAVAT_MEGILLOT.map(item => [item.id, item.title]));
const WHY = {
  print: ["טעות סדר", "הסכומים שהמחבר עצמו הדפיס דורשים את המספר שבטקסט. האות או הספרה בתא הזה הוחלפו בדפוס."],
  yissachar: ["כלל יששכר", "המחבר מנה את השי״ן השותקת של יששכר כשי״ן שמאלית. לפי הכלל הזה התא מדויק."],
  spelling: ["מלא או חסר", "גם הסכום של הפרשה כולה גדול או קטן כאן באות אחת. כנראה בחומש שלפניו נכתבה כאן תיבה מלאה או חסרה."],
  count: ["מניין אחר", "הסכומים שלו מאשרים את המספר שהדפיס, והוא שונה מן הטקסט. הסיבה עוד לא התבררה."],
  open: ["פתוח", "שני הסכומים אינם מכריעים כאן. נדרש עותק נוסף של הספר."],
  same: ["זהה", "המספר שבספר והמספר שבטקסט שווים."],
};
const turnOf = off => Math.max(-13, Math.min(13, off === 0 ? 0 : Math.sign(off) * (4 + Math.log2(Math.abs(off)) * 1.6)));

export default function RoyalProof2029({ room, subject, parasha, go, yissachar, onSource, pageOf }) {
  const board = useRef(null), summary = useMemo(() => proofSummary(room, yissachar), [room, yissachar]), [width, setWidth] = useState(0), [tint, setTint] = useState(0), [load, setLoad] = useState("printed");
  const f = Math.max(0, room.forms.indexOf(subject)), form = room.forms[f], p = room.parashot[parasha], cell = summary.cells.find(item => item.parasha === parasha && item.f === f) || { why: "same", printed: p.author.counts[f], text: p.counts[f], form, parasha };
  const lookup = useMemo(() => new Map(summary.cells.map(item => [item.parasha * 28 + item.f, item.why])), [summary]);
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); watch.observe(board.current); const theme = new MutationObserver(() => setTint(n => n + 1)); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] }); return () => { watch.disconnect(); theme.disconnect(); }; }, []);
  useEffect(() => { setLoad("printed"); }, [parasha, f]);
  const wide = width > 760, cols = wide ? 54 : 28, rows = wide ? 28 : 54, cw = width / cols, ch = wide ? 21 : Math.max(14, cw * 1.15);
  useEffect(() => {
    if (!width) return;
    const canvas = board.current, g = canvas.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), h = rows * ch; canvas.style.height = `${h}px`; canvas.width = width * ratio; canvas.height = h * ratio;
    const style = getComputedStyle(canvas), get = name => style.getPropertyValue(name).trim(), tone = { print: get("--arb-print"), yissachar: get("--arb-fleck"), spelling: get("--arb-spell"), count: get("--arb-ink"), open: get("--arb-ink") };
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, h); g.textAlign = "center"; g.textBaseline = "middle"; const size = Math.min(cw, ch) * .84;
    room.parashot.forEach((_, i) => room.forms.forEach((letter, k) => {
      const c = wide ? i : k, r = wide ? k : i, x = width - (c + .5) * cw, y = (r + .5) * ch, why = lookup.get(i * 28 + k), glyph = letter;
      if (i === parasha || k === f) { g.fillStyle = get("--arb-cross"); g.fillRect(x - cw / 2, y - ch / 2, cw, ch); }
      if (!why) { g.globalAlpha = .34; g.fillStyle = get("--arb-soft"); g.font = `${size * .82}px Rubik,Arial,sans-serif`; g.fillText(glyph, x, y); g.globalAlpha = 1; return; }
      g.save(); g.translate(x, y); g.rotate(why === "print" ? .5 : 0); g.fillStyle = tone[why]; g.fillRect(-size / 2, -size / 2, size, size); if (why !== "open") { g.fillStyle = get("--arb-ground"); g.font = `700 ${size * .8}px Rubik,Arial,sans-serif`; g.fillText(glyph, 0, size * .03); } g.restore();
    }));
    const c = wide ? parasha : f, r = wide ? f : parasha; g.strokeStyle = get("--arb-ink"); g.lineWidth = 2; g.strokeRect(width - (c + 1) * cw + 1, r * ch + 1, cw - 2, ch - 2);
  }, [width, parasha, f, lookup, tint]); // eslint-disable-line react-hooks/exhaustive-deps
  const select = (i, k) => go({ subject: room.forms[Math.max(0, Math.min(27, k))], at: room.starts[room.parashot[Math.max(0, Math.min(53, i))].from] });
  const pick = event => { const box = board.current.getBoundingClientRect(), c = Math.floor((box.right - event.clientX) / cw), r = Math.floor((event.clientY - box.top) / ch); select(wide ? c : r, wide ? r : c); };
  const keys = event => { const by = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key]; if (!by) return; event.preventDefault(); const [c, r] = by; select(parasha + (wide ? c : r), f + (wide ? r : c)); };
  const wants = demanded(room, f, parasha), pan = load === "printed" ? cell.printed : cell.text, [title, text] = WHY[cell.why], a = turnOf(pan - wants.byLetter), level = a === 0;
  return <div className="arb29-proof">
    <p className="arb29-lead">המחבר סיכם כל אות לפי חומש, ובטבלה נפרדת סיכם את כל אותיות הפרשה. שני הסכומים שלו בודקים כל תא: מתוך {number(1512)} תאים, {number(summary.same)} זהים לטקסט, {summary.print} הם טעות סדר, {summary.yissachar} מוסברים בכלל יששכר, {summary.spelling} באות אחת מלאה או חסרה, {summary.count} שונים בלי הסבר ו{summary.open === 1 ? "אחד פתוח" : `־${summary.open} פתוחים`}.</p>
    <div className="arb29-proof-grid" tabIndex={0} role="group" aria-label="לוח 28 צורות האות על פני 54 הפרשיות. מקשי החצים עוברים בין תאים" onKeyDown={keys}><canvas ref={board} onClick={pick} /></div>
    <p className="arb29-key">{["print", "yissachar", "spelling", "count"].map(why => <span key={why} data-why={why}>{WHY[why][0]}</span>)}</p>
    <label className="arb29-select"><span>מעבר לתא שונה</span><select value={cell.why === "same" ? "" : `${parasha}|${f}`} onChange={event => { const [i, k] = event.target.value.split("|").map(Number); select(i, k); }}><option value="" disabled>76 תאים שונים</option>{summary.cells.map(item => <option key={`${item.parasha}|${item.f}`} value={`${item.parasha}|${item.f}`}>{room.parashot[item.parasha].name}, {item.form}: {WHY[item.why][0]}</option>)}</select></label>
    <section className="arb29-scale" aria-label={`בדיקת האות ${form} בפרשת ${p.name}`}>
      <svg viewBox="0 0 520 250" aria-hidden="true"><path className="post" d="M260 40V214M205 226Q260 196 315 226Z" /><g className="beam" style={{ transform: `rotate(${a}deg)` }}><path d="M90 56Q260 26 430 56" /><circle cx="260" cy="40" r="7" /></g>
        {[[90, -1, "הסכום שלו דורש", wants.byLetter], [430, 1, load === "printed" ? "מה שנדפס" : "מה שבטקסט", pan]].map(([x, side, name, value]) => { return <g className="pan" key={x} data-level={level || undefined} style={{ transform: `translateY(${(side * 170 * Math.sin(a * Math.PI / 180)).toFixed(1)}px)` }}><path d={`M${x} 56L${x - 56} 132H${x + 56}Z`} /><path className="dish" d={`M${x - 64} 132H${x + 64}Q${x} 176 ${x - 64} 132Z`} /><text x={x} y="122">{number(value)}</text><text className="small" x={x} y="196">{name}</text></g>; })}</svg>
      <div aria-live="polite"><h3><span className="arb29-display">{form}</span> בפרשת {p.name}: {title}</h3>
        <p>{text}</p>
        <div className="arb29-switch" role="group" aria-label="מה לשים על המאזניים"><button type="button" className="r29-btn" aria-pressed={load === "printed"} onClick={() => setLoad("printed")}>בספר {number(cell.printed)}</button><button type="button" className="r29-btn" aria-pressed={load === "text"} onClick={() => setLoad("text")}>בטקסט {number(cell.text)}</button></div>
        <p>{level ? "המאזניים מתיישרות." : `יש הפרש של ${number(Math.abs(pan - wants.byLetter))}.`} סיכום {form} עד סוף {BOOKS[p.book]} הוא {number(wants.printedTotal)}, ובניכוי שאר התאים נשארים לתא הזה {number(wants.byLetter)}. {wants.byParasha === wants.byLetter ? "גם סך אותיות הפרשה דורש אותו מספר." : `סך אותיות הפרשה דורש ${number(wants.byParasha)}.`}</p>
        <button type="button" className="r29-btn" onClick={() => onSource(pageOf(form))}>לראות את התא בספר</button></div>
    </section>
    <details className="arb29-megillot"><summary>חמש המגילות על אותו שולחן, עמ׳ 42–43</summary>
      <p className="arb29-note">המחבר ספר גם את אותיות המגילות. מתוך 130 שורות, 114 זהות לטקסט. בחמישה מקומות הסכומים שלו עצמו מגלים טעות סדר.</p>
      <ul className="arb29-rows">{MEGILLOT_PRINT_ERRORS.map(item => <li key={`${item.megillah}${item.form}`}><b>{NAMES[item.megillah]}, {item.form}</b> <span>נדפס {number(item.printed)}, בטקסט {number(item.text)}. {item.why}</span></li>)}</ul>
      <button type="button" className="r29-btn" onClick={() => onSource(42)}>הלוחות בספר</button></details>
  </div>;
}
