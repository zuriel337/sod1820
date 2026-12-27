// The first frame of a room, made of the room itself (foundation 27, ZURIEL 26.12.2026: "רציפות תצוגה בכל הארמון ... טפל בשורש, במקום לתקן כל דף בנפרד").
// Pure tree work, no browser and no network: the same room rendered several times becomes ONE inert fragment.
//   - what differs between two renders at another time and another draw (a random finding, a date) is not known at build time: it keeps its place and is not shown;
//   - what differs between a phone and a desktop, or between the three themes, is written on the element; the document's small script keeps the reader's one.
const COMMENT = 8, TEXT = 3, ELEMENT = 1;
export const LATE = "data-ro-late", WHERE = "data-ro-at", BY = "data-ro-by";
const IGNORED = new Set(["id", "for", "aria-labelledby", "aria-describedby", "aria-controls"]);
const children = node => [...node.childNodes].filter(child => child.nodeType === ELEMENT || (child.nodeType === TEXT && child.data));
const attributes = node => Object.fromEntries([...node.attributes].map(({ name, value }) => [name, value]));
const key = node => node.nodeType === TEXT ? "#text" : `${node.tagName}.${node.getAttribute("data-action-id") || ""}.${(node.getAttribute("class") || "").split(/\s+/)[0]}`;

export function cleanTree(root) {
  const walk = node => { for (const child of [...node.childNodes]) { if (child.nodeType === COMMENT) child.remove(); else if (child.nodeType === ELEMENT) { if (/^(?:SCRIPT|LINK|TEMPLATE|IFRAME|VIDEO|AUDIO|NOSCRIPT)$/.test(child.tagName)) child.remove(); else walk(child); } } };
  walk(root); root.normalize(); return root;
}
function align(a, b) {
  const n = a.length, m = b.length, best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i][j] = key(a[i]) === key(b[j]) ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const pairs = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && key(a[i]) === key(b[j]) && best[i][j] === best[i + 1][j + 1] + 1) pairs.push([a[i++], b[j++]]);
    else if (j >= m || (i < n && best[i + 1][j] >= best[i][j + 1])) pairs.push([a[i++], null]); else pairs.push([null, b[j++]]);
  }
  return pairs;
}

/** `first` and `second` are the same room at another moment. Marks in `first` every element whose own words or attributes are not the same. */
export function hideUnsettled(first, second) {
  let hidden = 0;
  const hide = node => { if (!node.hasAttribute(LATE)) { node.setAttribute(LATE, ""); hidden++; } };
  const walk = (a, b) => {
    const mine = attributes(a), other = attributes(b);
    if (Object.keys({ ...mine, ...other }).some(name => !IGNORED.has(name) && name !== LATE && mine[name] !== other[name])) return hide(a);
    const pairs = align(children(a), children(b));
    if (pairs.some(([x, y]) => !x || !y || (x.nodeType === TEXT && x.data !== y.data))) return hide(a);
    for (const [x, y] of pairs) if (x.nodeType === ELEMENT) walk(x, y);
  };
  walk(first, second); return hidden;
}

/** Joins the wide render into the narrow one. An element that only one of them has carries where it belongs; other attributes are kept beside the narrow ones. */
export function joinWidths(narrow, wide) {
  const doc = narrow.ownerDocument;
  const walk = (a, b) => {
    if (a.hasAttribute(LATE) || b.hasAttribute(LATE)) { a.setAttribute(LATE, ""); return; }
    keepBy(a, b, "wide");
    const pairs = align(children(a), children(b));
    if (pairs.some(([x, y]) => (x || y).nodeType === TEXT && x?.data !== y?.data)) {   // words that differ: both elements, each at its own width
      const twin = doc.importNode(b, true); a.setAttribute(WHERE, "narrow"); twin.setAttribute(WHERE, "wide"); a.after(twin); return;
    }
    let last = null;
    for (const [x, y] of pairs) {
      if (x && y) { if (x.nodeType === ELEMENT) walk(x, y); last = x.nextSibling?.getAttribute?.(WHERE) === "wide" ? x.nextSibling : x; }
      else if (x) { x.setAttribute(WHERE, "narrow"); last = x; }
      else { const added = doc.importNode(y, true); added.setAttribute(WHERE, "wide"); if (last) last.after(added); else a.prepend(added); last = added; }
    }
  };
  walk(narrow, wide); return narrow;
}
// Each entry: [when, attribute, value or null]. Read by the document's script (public-reading-deploy/room-opening.js).
function keepBy(a, b, when) {
  const mine = attributes(a), other = attributes(b), rows = [];
  for (const name of new Set([...Object.keys(mine), ...Object.keys(other)])) if (![BY, WHERE, LATE].includes(name) && mine[name] !== other[name]) rows.push([when, name, other[name] ?? null]);
  if (rows.length) a.setAttribute(BY, JSON.stringify([...JSON.parse(a.getAttribute(BY) || "[]"), ...rows]));
}
/** The same room in another theme: only attributes may differ. Returns the number of places whose structure is not the same (must be 0). */
export function joinTheme(base, themed, preset) {
  let broken = 0;
  const walk = (a, b) => {
    if (a.hasAttribute(LATE)) return;
    keepBy(a, b, preset);
    const own = children(a).filter(child => child.nodeType === TEXT || child.getAttribute(WHERE) !== "wide");
    for (const [x, y] of align(own, children(b))) { if (!x || !y || (x.nodeType === TEXT && x.data !== y.data)) broken++; else if (x.nodeType === ELEMENT) walk(x, y); }
  };
  walk(base, themed); return broken;
}
