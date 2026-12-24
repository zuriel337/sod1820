// 2 · The open letter. Typography as a building: the letter is the gate, and its white is the way in.
import React, { useMemo, useRef } from "react";
import { data, FOOT, hallOf, HEAD, mix, Names, shutOff, smooth, usePassage } from "./kit.jsx";
import letters from "./letters.json";
import ink from "../../../src/components/books2029/royal/walk/art/page-40-ink.webp";
import close from "../../../src/components/books2029/royal/walk/art/lines-40.webp";
// The way in, in the letter's own units: where its white opens. Through the ה it is the small gap at the side; the wide opening below is the way out (Menachot 29b).
const WAY = { section: { c: "ס", x: 333, y: -290, w: 214, h: 274 }, hall: { c: "ה", x: 150, y: -374, w: 0, h: 87 }, book: { c: "ת", x: 360, y: -286, w: 0, h: 0 }, research: { c: "פ", x: 262, y: -59, w: 60, h: 148 } };
// פ is drawn from its own ב: a black block, less a white ב whose foot runs out to the left.
// The white of the scribal pe, one path: a bet whose foot runs out through the mouth of the letter.
const BET = letters["ב"].d.replace(/^.*?H301/, "M-155 0V-153H301");
const PEH = `M-155 -690H480Q705 -690 705 -465V-60Q705 120 525 120H-155Z${BET}`;
const BOX = { ס: [48, -571, 570, 581], ה: [54, -571, 555, 571], ת: [39, -571, 643, 571], פ: [-155, -690, 860, 810] };
const DEPTH = 34;
// The two words of the name, crossed on the one letter they share: where each letter stands, in units from the centre of the ת.
const CROSS = [...["ב", "ה", "א"].reduce((all, c) => { const [a, , b] = letters[c].box; return [...all, { c, x: all.at(-1).end + 58 - a, y: 0, end: all.at(-1).end + 58 + b - a }]; }, [{ end: 322 }]).slice(1), ...["ו", "ר", "ה"].map((c, i) => { const [a, , b] = letters[c].box; return { c, x: -(a + b) / 2, y: (i + 1) * 656 }; })];
export default function OpenLetter({ gate, light, open, setOpen, calm, w, h, onBook }) {
  const host = useRef(null), stack = useRef([]), inside = useRef(null), words = useRef(null), sheet = useRef(null), way = WAY[gate], box = BOX[way.c], d = way.c === "פ" ? PEH : letters[way.c].d;
  const near = Math.min(w * (w > 700 ? .62 : way.c === "פ" ? .95 : 1.02) / box[2], (h - 210) * 1 / box[3]), cx = w / 2, cy = Math.min(h * .43, h - 330), room = h - HEAD - FOOT, cross = gate === "book", unit = Math.min(w * .84 / 2440, room * .96 / 2540), gone = cross ? unit : gate === "hall" ? room * .86 / way.h : w > 700 ? room / way.h : Math.min(w * .98 / way.w, room * 1.12 / way.h), end = HEAD + room / 2;
  const start = useMemo(() => ({ x: cx + (way.x - box[0] - box[2] / 2) * near, y: cy + (way.y - box[1] - box[3] / 2) * near }), [cx, cy, near, gate]); // eslint-disable-line
  const paint = p => {
    const s = near * (gone / near) ** (p ** 1.25), k = smooth(p, 0, cross ? 1 : .7), goalX = cross ? cx - unit * 900 : cx, goalY = cross ? HEAD + room / 2 - unit * 970 : end, x = mix(start.x, goalX, k), y = mix(start.y, goalY, k), deepen = mix(.56, cross ? 0 : .08, smooth(p, .3, 1));
    stack.current.forEach((node, i) => { if (!node) return; const deep = i >= DEPTH ? 1 : (DEPTH - 1 - i) / (DEPTH - 1), size = s * (1 - deep * deepen); node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(4)}) translate(${-way.x} ${-way.y})`); });
    const q = smooth(p, .12, .92); inside.current.style.transform = `translate(${mix(start.x - cx, 0, k)}px,${mix(start.y - end, 0, k)}px) scale(${mix(gate === "research" ? .2 : .3, 1, q)})`; inside.current.style.opacity = gate === "research" ? smooth(p, .6, .95) : cross ? smooth(p, .6, .95) : mix(.55, 1, q);
    if (sheet.current) { const f = smooth(p, .1, .95), z = mix(near * .62, Math.min(w, 560) * .94 / 468, f), px = mix(560, 266, f), py = mix(560, 1013, f); sheet.current.setAttribute("transform", `translate(${mix(x, cx, f).toFixed(1)} ${mix(y, HEAD + room * .27, f).toFixed(1)}) scale(${z.toFixed(4)}) translate(${-px.toFixed(1)} ${-py.toFixed(1)})`); sheet.current.children[0].style.opacity = 1 - smooth(p, .7, .95); sheet.current.children[1].style.opacity = sheet.current.children[2].style.opacity = smooth(p, .7, .95); }
    if (words.current) { words.current.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})`); words.current.style.opacity = smooth(p, .55, .95); }
    host.current.style.setProperty("--p", p.toFixed(3));
  };
  usePassage({ host, name: `letter/${gate}`, open, setOpen, calm, paint, deps: [gate, w, h], drag: ({ dy, from, h: tall }) => from.p - dy / (tall * .5) });
  return <div ref={host} className="rg-scene rg-letter" data-gate={gate}>
    {gate === "hall" && <div className="rg-hall" style={{ backgroundImage: `url(${hallOf(light, w > 700).src})` }} />}
    <div ref={inside} {...shutOff(open)} className="rg-letter-inside" style={{ top: HEAD, height: room }}>
      {gate === "section" ? <Names className="by-pages" onBook={onBook} /> : gate === "hall" ? <svg viewBox="0 -620 660 700" className="rg-next"><path d={letters["ס"].d} /></svg>
        : cross ? <div className="rg-by" style={{ width: Math.min(w, 760) * .46 }}><p>פנחס זלמן הורוויץ</p><p>תרס״ה, 1905</p><p>{data.books.find(b => b.slug === "ahavat-torah").pages} עמודים בסריקה</p></div>
          : <div className="rg-fell"><b><i>ר</i>פ״ז</b><p>200 + 80 + 7 = 287</p></div>}
    </div>
    <svg className="rg-letter-stack" width={w} height={h} aria-hidden="true">
      {gate === "research" && <><clipPath id="rg-bet"><path ref={n => { stack.current[DEPTH] = n; }} d={BET} /></clipPath><g clipPath="url(#rg-bet)"><rect width={w} height={h} className="white" /><g ref={sheet} className="print"><image href={ink} width="1020" height="1310" /><image href={close} x="32" y="968" width="468" height="96" /><path className="mark" d="M368 1034H504" /></g></g></>}
      {Array.from({ length: DEPTH }, (_, i) => <path key={i} ref={n => { stack.current[i] = n; }} d={d} fillRule={way.c === "פ" ? "evenodd" : "nonzero"} style={{ "--deep": (DEPTH - 1 - i) / (DEPTH - 1) }} className={i === DEPTH - 1 ? "face" : "wall"} />)}
      {cross && <g ref={words} className="rg-cross">{CROSS.map((l, i) => <path key={i} d={letters[l.c].d} transform={`translate(${l.x} ${l.y + 286})`} style={{ "--i": i }} />)}</g>}
    </svg>
  </div>;
}
