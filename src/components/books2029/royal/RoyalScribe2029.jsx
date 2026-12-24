import React, { useEffect, useMemo, useRef, useState } from "react";
import { AHAVAT_NOVELLAE_2029, AHAVAT_REFERENCE_SLIPS } from "../../../data/ahavatTorahNovellae2029.js";
import { BOOKS, number, printed as shown, reference } from "./torahRoom2029.js";
import { verseIndex } from "./museumModel2029.js";
import { gematria, runClaim, wordsOf } from "./scribeModel2029.js";

// When the whole search ends in one short passage, the passage itself is written out, from its first verse to its last.
function passage(room, { from, to, marks }) {
  if (to - from < 130 || !marks || marks.length < 2 || marks.at(-1) - marks[0] > 90) return null;
  const { first, verseOf } = wordsOf(room), a = first[verseOf[marks[0]]], b = first[verseOf[marks.at(-1)] + 1] - 1; return b - a < 130 ? { from: a, to: b } : null;
}
const RESULT = { exact: "יוצא בדיוק", near: "קרוב, לא מדויק", differs: "לא יוצא" };
// A passage as a column of a Torah scroll: every word one stroke of ink, as wide as its letters. A short passage is written out;
// a whole book becomes fine grain, still one mark to a word.
function column(list, from, to, width, g) {
  const n = to - from + 1, written = n <= 130, size = written ? (width < 520 ? 19 : 23) : 0;
  if (written) {
    g.font = `500 ${size}px "Noto Sans Hebrew",Rubik,Arial`;
    const line = size * 2, gap = size * .42, spots = []; let x = width, y = line * .8;
    for (let i = from; i <= to; i++) { const w = g.measureText(shown(list[i])).width; if (x - w < 0) { x = width; y += line; } spots.push([x - w, y, w, size]); x -= w + gap; }
    return { spots, written, size, height: y + size };
  }
  const limit = width < 520 ? 420 : 460, fit = unit => { const spots = [], tall = unit * 3, step = unit * 4.6; let x = width, y = 2; for (let i = from; i <= to; i++) { const w = Math.max(unit, list[i].length * unit * .92); if (x - w < 0) { x = width; y += step; } spots.push([x - w, y, w, tall]); x -= w + unit; } return { spots, written, size: unit, height: y + tall + 4 }; };
  let low = .28, high = 9; for (let i = 0; i < 9; i++) { const middle = (low + high) / 2; if (fit(middle).height > limit) high = middle; else low = middle; }
  return fit(low);
}

function Letters({ words, big }) {
  return <p className="arb29-sum">{words.map((word, i) => <React.Fragment key={i}>{i > 0 && <i aria-hidden="true">+</i>}<span><b>{word}</b><small>{number(gematria(word, big))}</small></span></React.Fragment>)}<i aria-hidden="true">=</i><strong>{number(words.reduce((n, word) => n + gematria(word, big), 0))}</strong></p>;
}

export default function RoyalScribe2029({ room, detail, go, calm, onSource }) {
  const all = useMemo(() => AHAVAT_NOVELLAE_2029.map(claim => runClaim(room, claim)), [room]);
  const claim = all.find(item => item.id === detail) || all[0], [picked, setPicked] = useState(null), [again, setAgain] = useState(0), [book, setBook] = useState(null);
  const index = picked?.id === claim.id ? picked.step : claim.first ?? Math.max(0, claim.steps.findIndex(step => step.found.from != null)), step = claim.steps[index], { found } = step, range = found.from != null, seen = useMemo(() => (range ? passage(room, found) || { from: found.from, to: found.to } : null), [room, found, range]);
  const board = useRef(null), counter = useRef(null), [width, setWidth] = useState(0), [tint, setTint] = useState(0), { list } = wordsOf(room);
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); if (board.current) watch.observe(board.current.parentElement); const theme = new MutationObserver(() => setTint(n => n + 1)); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] }); return () => { watch.disconnect(); theme.disconnect(); }; }, []);
  useEffect(() => {
    if (!width || !range) return undefined;
    const canvas = board.current, g = canvas.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), style = getComputedStyle(canvas), get = name => style.getPropertyValue(name).trim();
    const plan = column(list, seen.from, seen.to, width, g), marks = new Set(found.marks || []), whole = !marks.size && !step.check.list && !step.check.match && !step.check.phrase && !step.check.names, stop = found.pick ?? seen.to, all = stop - seen.from + 1;
    canvas.style.height = `${plan.height}px`; canvas.width = width * ratio; canvas.height = Math.round(plan.height * ratio);
    const ink = get("--arb-ink"), soft = get("--arb-line"), gold = get("--arb-pick"), began = performance.now(), time = calm ? 1 : Math.min(2600, 700 + all * 1.4); let frame;
    const paint = now => {
      const t = calm ? 1 : Math.min(1, (now - began) / time), done = Math.round((1 - (1 - t) ** 2) * all);
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, plan.height); g.direction = "rtl"; g.textAlign = "right"; if (plan.written) g.font = `500 ${plan.size}px "Noto Sans Hebrew",Rubik,Arial`;
      let counted = 0;
      plan.spots.forEach(([x, y, w, h], i) => {
        const at = seen.from + i, reached = i < done, lit = reached && (whole || marks.has(at)); if (lit) counted++;
        const target = at === found.pick;
        if (plan.written) { if (target && reached) { g.fillStyle = gold; g.fillRect(x - 5, y - h * 1.02, w + 10, h * 1.42); } g.fillStyle = target && reached ? get("--arb-pick-ink") : lit ? get("--arb-fleck") : ink; g.globalAlpha = reached ? 1 : .38; g.fillText(shown(list[at]), x + w, y); g.globalAlpha = 1; }
        else { g.fillStyle = lit ? get("--arb-fleck") : soft; g.globalAlpha = lit ? 1 : reached ? .8 : .42; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
      });
      // A lit word inside a sea of strokes is a speck: it gets a ring that can be found.
      if (!plan.written) { const ring = at => { const [x, y, w, h] = plan.spots[at - seen.from]; g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.max(7, h * 1.5), 0, 7); g.stroke(); }; g.strokeStyle = ink; g.lineWidth = 2; if (found.pick != null && done >= all) ring(found.pick); if (marks.size && marks.size <= 24) for (const at of marks) if (at - found.from < done && at !== found.pick) { g.lineWidth = 1.5; ring(at); } }
      if (counter.current) counter.current.textContent = number(t >= 1 ? found.value : found.pick != null && !step.check.list ? done : whole ? counted : Math.min(counted, found.value));
      if (t < 1) frame = requestAnimationFrame(paint);
    };
    document.fonts?.ready.then(() => { frame = requestAnimationFrame(paint); });
    return () => cancelAnimationFrame(frame);
  }, [width, claim.id, index, again, tint, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = item => { setPicked(null); go({ detail: item.id, at: room.starts[verseIndex(room, item.at)] }); };
  const count = verdict => all.filter(item => item.verdict === verdict).length, strong = all.filter(item => item.strong), place = room.verses[verseIndex(room, claim.at)] && reference(room, verseIndex(room, claim.at)), { verseOf } = wordsOf(room), listed = book == null ? all : all.filter(item => item.at[0] === book);
  return <div className="arb29-scribe">
    <p className="arb29-lead">המחבר מונה תיבות, שמות ופסוקים בתוך הפרשה. כאן סופרים איתו מחדש, מתוך הטקסט, בכל פתיחה: {number(count("exact"))} מן הטענות יוצאות בדיוק, {number(count("near"))} קרובות ו־{number(count("differs"))} אינן יוצאות.</p>
    <div className="arb29-build-list" role="group" aria-label="טענות בולטות">{strong.map(item => <button type="button" className="r29-btn" key={item.id} aria-pressed={item.id === claim.id} onClick={() => open(item)}>{item.title}</button>)}</div>
    <div className="arb29-build-now" aria-live="polite"><h3 className="arb29-display">{claim.title}</h3><p>{claim.says}</p></div>
    <ol className="arb29-steps">{claim.steps.map((item, i) => <li key={i}><button type="button" aria-pressed={i === index} onClick={() => { setPicked({ id: claim.id, step: i }); setAgain(n => n + 1); }}><span>{item.label}</span><b data-agrees={item.agrees}>{number(item.found.value)}</b><small>{item.implied ? "לפי דבריו" : "נדפס"} {number(item.printed)}</small></button></li>)}</ol>
    <div className="arb29-column">{range ? <p className="arb29-count"><strong ref={counter}>{number(found.value)}</strong><span>{step.label}. מ{reference(room, verseOf[found.from])} עד {reference(room, verseOf[found.to])}{seen.from !== found.from ? ". כאן הקטע שבו הם עומדים" : ""}</span></p> : step.check.gem ? <Letters words={step.check.gem} big={step.check.big} /> : <p className="arb29-count"><strong>{number(found.value)}</strong><span>{step.label}</span></p>}
      <canvas ref={board} hidden={!range} role="img" aria-label={`${step.label}: ${found.value}`} /></div>
    <p className="arb29-verdict" data-verdict={claim.verdict}><b>{RESULT[claim.verdict]}.</b> {claim.note}</p>
    <div className="arb29-actions">{range && <button type="button" className="r29-btn" onClick={() => setAgain(n => n + 1)}>לספור שוב</button>}<button type="button" className="r29-btn" onClick={() => onSource(claim.page)}>הטענה בספר, עמ׳ {claim.page}</button><span>{place}</span></div>
    <h3>כל הטענות שנבדקו</h3>
    <div className="arb29-quick" role="group" aria-label="לפי חומש"><button type="button" className="r29-btn" aria-pressed={book == null} onClick={() => setBook(null)}>הכול</button>{BOOKS.map((name, b) => <button type="button" className="r29-btn" key={name} aria-pressed={book === b} onClick={() => setBook(b)}>{name}</button>)}</div>
    <ul className="arb29-claims">{listed.map(item => <li key={item.id}><button type="button" aria-current={item.id === claim.id || undefined} onClick={() => { open(item); board.current?.closest(".arb29-stage")?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); }}>{item.title}</button><p><b data-verdict={item.verdict}>{RESULT[item.verdict]}</b>, עמ׳ {item.page}</p></li>)}</ul>
    <p className="arb29-note">המחבר בוחר מה למנות והיכן להתחיל. מניין שיוצא בדיוק אומר שהוא ספר היטב. הוא אינו אומר שההתאמה נדירה או מכוונת, וכשאפשר היה למדוד זאת, כתוב ליד הטענה.</p>
    <details className="arb29-slips"><summary>חמש הפניות בספר שמצביעות על פרק אחר</summary><ul>{AHAVAT_REFERENCE_SLIPS.map(item => <li key={item.page}><button type="button" onClick={() => onSource(item.page)}>עמ׳ {item.page}</button> נדפס {item.printed}. ״{item.quote}״ נמצא ב{item.found}.</li>)}</ul></details>
  </div>;
}
