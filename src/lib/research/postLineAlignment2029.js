// Design V2 §14.14 item 4 (ZURIEL, 3.12.2026; owner decision 9.12.2026): alignment follows the RENDERED width, with no character or word threshold.
//   headings, numbers, gematria, equations and text of up to two actually rendered lines: centred;
//   continuous text above two rendered lines: the logical start (right in Hebrew, left in English);
//   verses and quotations: editorial judgement (a verse of up to two lines is centred, a longer verse keeps its own alignment);
//   a unit whose editor chose centring (data-sod-unit-align="center") keeps it: artistic freedom is not overridden.
// One function decides, and it runs in two places with the SAME source: in the page (watchRenderedLineAlignment), and in the first document of an
// article-first Post (earlyArticleAlignScript2029 inlines this very function), so the document and the page show the same alignment and nothing jumps.
// It marks a displayed block with data-sod-lines="center"|"start"; the CSS in post2029-reading.css does the rest. No stored text is changed.

// SELF-CONTAINED ON PURPOSE: its source is inlined into the first document (no outer names, no imports).
export function measureRenderedLineAlignment(root) {
  var MAX = 2;
  var BOTH = '[data-sod-role="short"],[data-sod-role="prose"],[data-sod-role="source"]';
  var VERSE = '[data-sod-role="verse"]';
  var LONG = '[data-sod-role="prose"],[data-sod-role="source"]';   // only continuous text goes to the start; a short line or an equation row never does
  var SKIP = "li,table,pre,svg,summary,[data-sod-skip],[data-post-voice='original'] *";
  var OWN = "img,video,iframe,figure,table,ul,ol,pre";
  if (!root || !root.querySelectorAll) return 0;
  var win = root.ownerDocument.defaultView, i, el, cs, lh, h, lines, rows = [], centred = 0;
  var all = root.querySelectorAll(BOTH + "," + VERSE);
  for (i = 0; i < all.length; i++) {
    el = all[i];
    if (!/^(P|DIV)$/.test(el.tagName) || el.closest(SKIP) || el.querySelector(OWN)) continue;
    cs = win.getComputedStyle(el);
    lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 16) * 1.5;
    h = el.getBoundingClientRect().height - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - (parseFloat(cs.borderTopWidth) || 0) - (parseFloat(cs.borderBottomWidth) || 0);
    lines = h > 0 && lh > 0 ? Math.max(1, Math.round(h / lh - 0.001)) : 0;
    rows.push([el, lines]);
  }
  for (i = 0; i < rows.length; i++) {            // writes only after all reads: one layout pass
    el = rows[i][0]; lines = rows[i][1];
    var mark = lines >= 1 && lines <= MAX ? "center"
      : lines > MAX && el.matches(LONG) && !el.closest('[data-sod-unit-align="center"]') ? "start" : null;
    if (mark === "center") centred++;
    if (mark) { if (el.getAttribute("data-sod-lines") !== mark) el.setAttribute("data-sod-lines", mark); }
    else if (el.hasAttribute("data-sod-lines")) el.removeAttribute("data-sod-lines");
  }
  var titles = root.querySelectorAll('[data-sod-role="title"]');   // headings are always centred, whatever their rendered length
  for (i = 0; i < titles.length; i++) if (!titles[i].closest(SKIP) && titles[i].getAttribute("data-sod-lines") !== "center") titles[i].setAttribute("data-sod-lines", "center");
  return centred;
}

// Re-runs when the width, the fonts or the content change. Returns a cleanup.
export function watchRenderedLineAlignment(root) {
  if (!root) return () => {};
  let frame = null, stopped = false;
  const run = () => { frame = null; if (!stopped) measureRenderedLineAlignment(root); };
  const schedule = () => { if (frame == null && !stopped) frame = requestAnimationFrame(run); };
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
  observer?.observe(root);
  document.fonts?.ready?.then(schedule);
  schedule();
  return () => { stopped = true; observer?.disconnect(); if (frame != null) cancelAnimationFrame(frame); };
}

// The first document's inline script: the same function, run once before the first paint (and again when the fonts arrive), so the article the reader
// sees before the app starts already has the alignment the page will give it. It touches only the article's body and nothing else.
export function earlyArticleAlignScript2029(articleId) {
  const id = JSON.stringify(String(articleId));
  return `<script data-sod-article-first-align>(function(){var m=${measureRenderedLineAlignment.toString()};function r(){try{var a=document.getElementById(${id}),b=a&&a.querySelector('[data-ssr-body="true"]');if(b)m(b)}catch(e){}}requestAnimationFrame(r);try{document.fonts&&document.fonts.ready.then(r)}catch(e){}})()</script>`;
}
