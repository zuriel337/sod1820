import React, { useId } from "react";
import { calcGem, cleanHebrew, letterValues } from "../../lib/guide2029/letters.js";

// The one signature of the guidance system: letters stand as stones, each letter's value flows as a thread of light into
// the number. Two words with the same value meet in the same number from both sides. Regular method only (gematriaCore).
const STONE = 44, GAP = 8, PAD = 14, SPACE = 18, ROW = 64, NUM = 96;
const MAX_STONES = 11;

function layout(word) {
  const chars = [...cleanHebrew(word)];
  const letters = chars.filter(ch => ch !== " ");
  if (letters.length > MAX_STONES) return { phrase: cleanHebrew(word), stones: [], width: 420 };
  let x = 0;
  const stones = [];
  // Hebrew reads right to left: the first letter is the rightmost stone.
  for (const ch of chars) {
    if (ch === " ") { x += SPACE; continue; }
    stones.push({ ch, value: letterValues(ch)[0].value, x });
    x += STONE + GAP;
  }
  const width = Math.max(x - GAP, STONE);
  stones.forEach(s => { s.x = width - s.x - STONE; });
  return { stones, width };
}

function thread(x1, y1, x2, y2) {
  const mid = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
}

const weight = value => 1 + Math.log10(Math.max(1, value)) * 1.6;

function Row({ row, y, offset, center, numberY, side }) {
  if (row.phrase) {
    return <g>
      <rect className="g29-stone" x={offset} y={y} width={row.width} height={ROW - 8} rx="14" />
      <text className="g29-phrase" x={center} y={y + 34} textAnchor="middle">{row.phrase}</text>
      <path className={`g29-thread is-${side}`} strokeWidth="2.5" d={thread(center, side === "top" ? y + ROW - 8 : y, center, numberY)} />
    </g>;
  }
  return <g>
    {row.stones.map((s, i) => {
      const cx = offset + s.x + STONE / 2;
      return <g key={i} style={{ "--g29-i": i }}>
        <path className={`g29-thread is-${side}`} strokeWidth={weight(s.value)} pathLength="1"
          d={thread(cx, side === "top" ? y + ROW : y - 2, center, numberY)} />
        <rect className="g29-stone" x={offset + s.x} y={y} width={STONE} height={ROW - 8} rx="14" />
        <text className="g29-letter" x={cx} y={y + 27} textAnchor="middle">{s.ch}</text>
        <text className="g29-value" x={cx} y={y + 47} textAnchor="middle">{s.value}</text>
      </g>;
    })}
  </g>;
}

export default function Stones2029({ words, label }) {
  const id = useId();
  const clean = words.map(cleanHebrew).filter(Boolean).slice(0, 2);
  if (!clean.length) return null;
  const values = clean.map(calcGem);
  const rows = clean.map(layout);
  const width = Math.max(260, ...rows.map(r => r.width)) + PAD * 2;
  const center = width / 2;
  const two = rows.length === 2;
  const same = two && values[0] === values[1];
  const topY = 6, numTop = topY + ROW + 30, bottomY = numTop + NUM + 30;
  const height = two && same ? bottomY + ROW : numTop + NUM;
  const description = label || clean.map((w, i) => `${w} שווה ${values[i]}`).join(", ");
  return <figure className="g29-stones" data-same={same}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={id} style={{ maxInlineSize: `min(100%, ${width * 1.15}px)` }} key={clean.join("|")}>
      <title id={id}>{description}</title>
      <Row row={rows[0]} y={topY} offset={center - rows[0].width / 2} center={center} numberY={numTop + 16} side="top" />
      {same ? <Row row={rows[1]} y={bottomY} offset={center - rows[1].width / 2} center={center} numberY={numTop + NUM - 16} side="bottom" /> : null}
      <g className="g29-sum">
        <circle cx={center} cy={numTop + NUM / 2} r={NUM / 2 - 6} />
        <text x={center} y={numTop + NUM / 2 + 13} textAnchor="middle">{values[0]}</text>
      </g>
    </svg>
    {two && !same ? <figcaption>{clean[1]} שווה {values[1]}, ואינה שווה ל{clean[0]} בשיטה הרגילה.</figcaption> : null}
  </figure>;
}
