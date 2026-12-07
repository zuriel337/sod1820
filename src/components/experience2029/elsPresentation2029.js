import { parseElsHitKey } from "../../lib/elsJourney.js";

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
  markFirstAppearance(steps, earliest);
  return { steps, earliest, key: JSON.stringify([state.scope, state.axis?.hitId, steps]) };
}

function markFirstAppearance(steps, earliest = new Map()) {
  steps.forEach((step, order) => step.indices.forEach(index => { if (!earliest.has(index)) earliest.set(index, order); }));
  return earliest;
}

export function projectElsFindingOrder(plan, edits) {
  if (!edits || !plan.steps.length) return plan;
  const [axis, ...findings] = plan.steps;
  const remaining = new Map(findings.map(step => [step.label, step]));
  for (const label of edits.omitted) remaining.delete(label);
  const steps = [axis];
  for (const label of edits.order) {
    if (remaining.has(label)) steps.push(remaining.get(label));
    remaining.delete(label);
  }
  steps.push(...remaining.values());
  const earliest = markFirstAppearance(steps);
  const omitted = new Set();
  for (const step of findings) {
    if (!edits.omitted.includes(step.label)) continue;
    for (const index of step.indices) if (!earliest.has(index)) omitted.add(index);
  }
  return { steps, earliest, omitted, key: JSON.stringify([plan.key, edits.order, edits.omitted]) };
}

export function projectElsOpeningWords(plan, axisWords, axisKey, findingsPending, readWordsOnce = true) {
  const [axis, ...findings] = plan.steps;
  if (!axis) return plan;
  const steps = [...(readWordsOnce && axisWords.length ? axisWords : [axis, ...axisWords]), ...(findingsPending ? [] : findings)];
  return { steps, earliest: markFirstAppearance(steps), omitted: plan.omitted, key: JSON.stringify([axisKey, axis.label, "words"]) };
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
  return { steps, earliest, omitted: presentation.omitted, key: `${presentation.key}:film` };
}

function measureElsFrame(view, step) {
  if (!view || !step?.indices.length) return null;
  let cells;
  if (step.indices.length <= 32) {
    cells = step.indices.map(index => view.querySelector(`[data-els-index="${index}"]`)).filter(Boolean);
  } else {
    const indices = new Set(step.indices);
    cells = [...view.querySelectorAll(".is-axis[data-els-index],.is-finding[data-els-index],.is-source-text[data-els-index]")]
      .filter(cell => indices.has(Number(cell.dataset.elsIndex))).slice(0, 32);
  }
  const rects = cells.map(cell => cell.getBoundingClientRect());
  if (!rects.length) return null;
  const left = Math.min(...rects.map(rect => rect.left));
  const right = Math.max(...rects.map(rect => rect.right));
  const top = Math.min(...rects.map(rect => rect.top));
  const bottom = Math.max(...rects.map(rect => rect.bottom));
  const anchor = Number.isInteger(step.anchor) ? view.querySelector(`[data-els-index="${step.anchor}"]`)?.getBoundingClientRect() : null;
  return { left, right, top, bottom, first: anchor || rects[0] };
}

export function elsPresentationZoom(view, step, zoom) {
  const bounds = measureElsFrame(view, step);
  if (!bounds || view.clientWidth <= 24 || view.clientHeight <= 24) return zoom;
  const { left, right, top, bottom } = bounds;
  return zoom * Math.min(1, (view.clientWidth - 24) / (right - left), (view.clientHeight - 24) / (bottom - top));
}

// A camera frame is just a viewport change over the already-rendered occurrence.
function revealOffset(start, end, firstStart, firstEnd, viewStart, viewEnd) {
  if (start >= viewStart && end <= viewEnd) return 0;
  if (end - start <= viewEnd - viewStart) return start < viewStart ? start - viewStart : end - viewEnd;
  // This group cannot fit. Leave the view in place when its first letter is visible.
  return firstStart < viewStart ? firstStart - viewStart : Math.max(0, firstEnd - viewEnd);
}

export function focusElsPresentationStep(view, step, { smooth = false, nearest = false } = {}) {
  const bounds = measureElsFrame(view, step);
  if (!bounds) return false;
  const box = view.getBoundingClientRect();
  const viewportLeft = box.left + view.clientLeft, viewportTop = box.top + view.clientTop;
  const { left, right, top, bottom, first } = bounds;
  const dx = nearest ? revealOffset(left, right, first.left, first.right, viewportLeft, viewportLeft + view.clientWidth)
    : (right - left > view.clientWidth ? first.left + first.right : left + right) / 2 - viewportLeft - view.clientWidth / 2;
  const dy = nearest ? revealOffset(top, bottom, first.top, first.bottom, viewportTop, viewportTop + view.clientHeight)
    : (bottom - top > view.clientHeight ? first.top + first.bottom : top + bottom) / 2 - viewportTop - view.clientHeight / 2;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return true;
  const nextLeft = view.scrollLeft + dx;
  const nextTop = view.scrollTop + dy;
  // The folded view pages its existing corpus window at the edge on manual
  // scroll. A presentation stays inside the already-open window.
  if (view.classList.contains("els29-fold-scroll")) {
    const last = view.scrollHeight - view.clientHeight;
    const withinWindow = Math.abs(dy) >= 1 && last > 4 ? Math.max(2, Math.min(last - 2, nextTop)) : view.scrollTop;
    view.scrollTo({ left: nextLeft, top: withinWindow, behavior: smooth ? "smooth" : "instant" });
  } else {
    view.scrollTo({ left: nextLeft, top: nextTop, behavior: smooth ? "smooth" : "instant" });
  }
  return true;
}

export function projectElsDiscoveryScenes(scenes) {
  return scenes.map(({ item, kind, related, shared }) => {
    const label = item.label || item.term;
    const context = kind === "intersection" ? "הצטלבות עם הציר" : kind === "parallel" ? "מקבילה לציר"
      : kind === "phrase" ? "ביטוי" : null;
    const anchor = Number.isInteger(shared) ? [shared] : [];
    return {
      label: context ? `${context} · ${label}` : label,
      indices: item.positions,
      cameraIndices: related.length ? [...new Set([...anchor, ...item.positions, ...related])] : null,
      shared,
    };
  });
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
