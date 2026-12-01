import { parseElsHitKey } from "../../lib/elsJourney.js";
import { elsOccurrenceId, elsStateAxisOccurrenceId, parseElsOccurrenceId } from "../../lib/research/elsOccurrenceIdentity.js";

// Read-only projection of the canonical lens. Never guess a word boundary when
// the supplied source text and inclusive corpus range disagree.
export function projectVerseWords(verse) {
  if (!Number.isInteger(verse?.from) || !Number.isInteger(verse?.to) || verse.from < 0 || verse.to < verse.from) return null;
  const words = String(verse.text || "").split(/[\s־–-]+/u).map((text) => ({ text, count: (text.match(/[א-ת]/gu) || []).length })).filter((word) => word.count);
  if (!words.length || words.reduce((n, word) => n + word.count, 0) !== verse.to - verse.from + 1) return null;
  const parity = new Map();let index = verse.from;
  words.forEach((word, wordIndex) => { for (let i = 0; i < word.count; i++) parity.set(index++, wordIndex % 2); });
  return { ...verse, words, parity };
}

// Same presenter order as Classic: primary axis, then each currently shown word.
// Coordinates come only from admitted occurrences; crossings reveal at the first step.
export function projectPresentation(state) {
  const steps = [], earliest = new Map();
  if (state?.status !== "ok" || state?.verification?.state !== "MATCH") return { steps, earliest, key: "" };
  const main = (state.matrix?.marks || []).filter((mark) => mark.type === "main").map((mark) => Number(mark.i));
  if (state.axis?.direction === "back") main.sort((a, b) => b - a);
  else main.sort((a, b) => a - b);
  if (main.length) steps.push({ label: state.termRaw || state.term, indices: main });
  for (const finding of state.findings || []) {
    const indices = new Set();
    for (const hit of [...(finding.hits || []), ...(finding.sourceHits || [])]) {
      if (!hit.shown || hit.withinRadius === false || !(hit.verified || hit.kind === "source-sequence")) continue;
      const anchor = parseElsHitKey(hit.hitId);
      if (!anchor || !Number.isInteger(anchor.start) || !Number.isInteger(anchor.skip) || anchor.skip < 1) continue;
      Array.from(finding.t).forEach((_, i) => indices.add(anchor.start + anchor.dir * anchor.skip * i));
    }
    if (indices.size) steps.push({ label: finding.t, indices: [...indices] });
  }
  steps.forEach((step, order) => step.indices.forEach((index) => { if (!earliest.has(index)) earliest.set(index, order); }));
  return { steps, earliest, key: JSON.stringify([state.scope, state.axis?.hitId, steps]) };
}

// Only an explicitly spaced label that reduces to the exact occurrence can
// project word boundaries. The word order follows the verified reading direction.
export function projectElsAxisWords(state, title) {
  const occurrence = parseElsOccurrenceId(elsStateAxisOccurrenceId(state));
  if (!occurrence || state?.ui?.hideMain) return [];
  for (const label of [state.termRaw, title]) {
    if (elsOccurrenceId({ ...occurrence, term: label }) !== occurrence.occurrenceId) continue;
    const words = String(label).trim().split(/[\s־]+/u)
      .map(text => ({ text, length: (text.match(/[א-ת]/gu) || []).length }))
      .filter(word => word.length);
    if (words.length < 2) continue;
    let offset = 0;
    return words.map(({ text, length }) => ({
      label: text, axisWord: true,
      indices: Array.from({ length }, () => occurrence.start + occurrence.dir * occurrence.skip * offset++),
    }));
  }
  return [];
}

export function projectElsOpeningWords(plan, axisWords, axisKey, findingsPending) {
  const [axis, ...findings] = plan.steps;
  if (!axis) return plan;
  const steps = [axis, ...axisWords, ...(findingsPending ? [] : findings)];
  const earliest = new Map();
  steps.forEach((step, n) => step.indices.forEach(index => { if (!earliest.has(index)) earliest.set(index, n); }));
  return { steps, earliest, key: JSON.stringify([axisKey, axis.label, "words"]) };
}

// The film is the same sequence of already admitted marks, advancing one cell
// at a time. An intersection stays lit after the first word that reveals it.
export function projectElsFilm(presentation, matrix) {
  const visible = matrix ? new Set([...(matrix.marks || []), ...(matrix.sourceMarks || [])].map(mark => mark.i)) : null;
  const steps = [], earliest = new Map();
  for (const word of presentation.steps) {
    for (const index of word.indices) {
      if (earliest.has(index) || visible && !visible.has(index)) continue;
      earliest.set(index, steps.length);
      steps.push({ label: word.label, indices: [index] });
    }
  }
  return { steps, earliest, key: `${presentation.key}:film` };
}

// A camera frame is just a viewport change over the already-rendered occurrence.
export function focusElsPresentationStep(view, step, { smooth = false, nearest = false } = {}) {
  if (!view || !step?.indices.length) return false;
  const viewport = view.getBoundingClientRect();
  let cells;
  if (step.indices.length <= 32) {
    cells = step.indices.map(index => view.querySelector(`[data-els-index="${index}"]`)).filter(Boolean);
  } else {
    const indices = new Set(step.indices);
    cells = [...view.querySelectorAll(".is-axis[data-els-index],.is-finding[data-els-index],.is-source-text[data-els-index]")]
      .filter(cell => indices.has(Number(cell.dataset.elsIndex))).slice(0, 32);
  }
  const rects = cells.map(cell => cell.getBoundingClientRect());
  if (!rects.length) return false;
  const left = Math.min(...rects.map(rect => rect.left));
  const right = Math.max(...rects.map(rect => rect.right));
  const top = Math.min(...rects.map(rect => rect.top));
  const bottom = Math.max(...rects.map(rect => rect.bottom));
  if (nearest && left >= viewport.left && right <= viewport.right && top >= viewport.top && bottom <= viewport.bottom) return false;

  const first = rects[0];
  const x = right - left > view.clientWidth ? (first.left + first.right) / 2 : (left + right) / 2;
  const y = bottom - top > view.clientHeight ? (first.top + first.bottom) / 2 : (top + bottom) / 2;
  const nextLeft = view.scrollLeft + x - viewport.left - view.clientWidth / 2;
  const nextTop = view.scrollTop + y - viewport.top - view.clientHeight / 2;
  // The folded view pages its existing corpus window at the edge on manual
  // scroll. A presentation stays inside the already-open window.
  if (view.classList.contains("els29-fold-scroll")) {
    const last = view.scrollHeight - view.clientHeight;
    const withinWindow = last > 4 ? Math.max(2, Math.min(last - 2, nextTop)) : view.scrollTop;
    view.scrollTo({ left: nextLeft, top: withinWindow, behavior: smooth ? "smooth" : "instant" });
  } else {
    view.scrollTo({ left: nextLeft, top: nextTop, behavior: smooth ? "smooth" : "instant" });
  }
  return true;
}

// Prefer the longest displayed secondary finding sharing a cell with the axis.
export function elsOpeningIntersection(plan) {
  const [axis, ...findings] = plan.steps;
  if (!axis) return null;
  const axisIndices = new Set(axis.indices);
  let intersection = null;
  let longest = 0;
  for (const finding of findings) {
    if (finding.label.length <= longest) continue;
    const shared = finding.indices.find(index => axisIndices.has(index));
    if (shared !== undefined) {
      intersection = shared;
      longest = finding.label.length;
    }
  }
  return intersection;
}

// Replay a single shown occurrence. A word can have several hits in the grid;
// merging them would make their apparent crossing and reading order ambiguous.
export function projectElsMeeting(presentation, state) {
  const main = presentation.steps[0];
  const matrix = state?.matrix;
  if (!main || main.indices.length < 2 || !matrix?.S) return null;
  const visible = new Set([...(matrix.marks || []), ...(matrix.sourceMarks || [])].map(mark => Number(mark.i)));
  const axis = new Set(main.indices);
  const direction = indices => {
    const [a, b] = indices;
    return [Math.floor(b / matrix.S) - Math.floor(a / matrix.S), b % matrix.S - a % matrix.S];
  };
  const [axisRow, axisCol] = direction(main.indices);
  let meeting = null;
  for (const finding of state.findings || []) {
    const length = Array.from(finding.t || "").length;
    if (length < 2 || length <= (meeting?.indices.length || 0)) continue;
    for (const hit of [...(finding.hits || []), ...(finding.sourceHits || [])]) {
      if (!hit.shown || hit.withinRadius === false || !(hit.verified || hit.kind === "source-sequence")) continue;
      const anchor = parseElsHitKey(hit.hitId);
      if (!anchor) continue;
      const indices = Array.from({ length }, (_, i) => anchor.start + anchor.dir * anchor.skip * i);
      if (!indices.every(index => visible.has(index))) continue;
      const crossings = indices.filter(index => axis.has(index));
      const [row, col] = direction(indices);
      if (crossings.length !== 1 || axisRow * col === axisCol * row) continue;
      meeting = { index: crossings[0], label: finding.t, color: finding.color, indices };
      break;
    }
  }
  if (!meeting) return null;

  const approach = indices => {
    const at = indices.indexOf(meeting.index);
    const before = indices.slice(0, at), after = indices.slice(at + 1).reverse();
    return before.length >= after.length ? before : after;
  };
  const paths = [approach(main.indices), approach(meeting.indices)];
  const approachFrames = 5;
  const earliest = new Map();
  for (const path of paths) {
    path.forEach((index, i) => earliest.set(index, Math.floor(i * approachFrames / path.length)));
  }
  const combined = [...new Set([...main.indices, ...meeting.indices])];
  combined.forEach(index => { if (!earliest.has(index)) earliest.set(index, approachFrames); });
  const steps = [
    ...Array.from({ length: approachFrames }, () => ({ phase: "approach", indices: [meeting.index], seconds: .24 })),
    { phase: "meeting", indices: [meeting.index], seconds: 1.45 },
    { phase: "overview", indices: combined },
  ];
  return { key: `${presentation.key}:meeting`, steps, earliest, crossing: meeting.index,
    axisLabel: main.label, findingLabel: meeting.label, findingColor: meeting.color };
}
