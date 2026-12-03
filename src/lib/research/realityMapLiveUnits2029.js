// Live content units of a reality-map Post (ZURIEL 3.12.2026; Design V2 §14.14; publishing_conventions "LIVE CONTENT UNITS · REALITY-MAP SERIES").
//
// PRESENTATION ONLY, on the displayed copy. It is applied by Post2029Page only when the Post belongs to the reality-map series (realityMapExperienceFor),
// so no other Post, page or surface changes. It changes no stored word, number, source, locator, calculation, claim, image or access rule, and it computes
// nothing: every value shown is the value the Post (and the canonical engine behind it) already carries.
//
// What it does, in one pass over the displayed unit sections:
//   1. Number families. Numbers of one family (the number with its trailing zeros removed: 14, 140, 1,400, 14,000 -> "14") share ONE colour family through the
//      whole Post. Families are numbered in order of first appearance; the CSS (post2029-reality-map-units.css) maps a family index to a role of the Royal palette.
//      No colour is fixed to a number or a family across the site, and nothing is written inline.
//   2. Equal gematria, one expression per line. A calculation row (p.reading-calculation-row) and a gematria line (p.sod29-gematria-line) get their phrase and
//      their number as TWO independent links to the same canonical destination (/number/<N>?focus=<phrase>&method=<method>). The authored elements keep their
//      attributes, ids and annotation indexes (the in-page claim and number handlers keep working); nothing authored is deleted.
//   3. The method name only when it is not regular gematria, exactly as the display layer prints it, under the line.
//   4. No duplicate groups: the same expression with the same value and method is shown once per unit (the research calculation row, which carries the method,
//      is the primary record). A repeat is hidden (data-sod-dup), never removed, so every link, source and annotation index stays in the document.
//   5. Editorial emphasis: the first phrase of each result, and any phrase named in the unit's heading, is a key phrase (full family colour); the rest are calm.
//   6. Words of a unit that are tied to one of its gematria phrases become links to the same destination, in the family colour (first occurrence per paragraph).
import { numberExpressionFocusHref, isRegularMethodIdentity } from "./numberExpressionFocus.js";
import { TITLE_SEPARATOR_2029 } from "./realityMapHero2029.js";

const HEBREW = "א-ת";
const rootOf = (value) => String(value).replace(/,/g, "").replace(/0+$/, "") || "0";
const numberOf = (text) => /^\d[\d,]*$/.test(String(text || "").trim()) ? Number(String(text).replace(/,/g, "")) : null;
const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Families of the Post, in order of first appearance. A family index is 1-based; the palette repeats after SIX_ROLES.
export const LIVE_UNIT_FAMILY_ROLES = 6;

function familyIndexer() {
  const seen = new Map();
  return (value) => {
    const key = rootOf(value);
    if (!seen.has(key)) seen.set(key, (seen.size % LIVE_UNIT_FAMILY_ROLES) + 1);
    return String(seen.get(key));
  };
}

const carrierSelector = "a[data-gem], button[data-gem], [data-result]";
function carrierValue(node) {
  const declared = numberOf(node.getAttribute("data-result")) ?? numberOf(node.getAttribute("data-gem"));
  return declared ?? numberOf(node.textContent);
}

function methodOf(node) {
  const method = clean(node?.getAttribute?.("data-method"));
  return method;
}
const regularKey = (method) => (!method || isRegularMethodIdentity(method)) ? "רגיל" : method;

// A calculation row: <p class="reading-calculation-row"><a data-expression data-result ...><b>phrase</b><span>=</span><strong>N</strong><small>method</small></a></p>
function splitCalculationRow(p, doc) {
  const anchor = p.querySelector(":scope > a[data-expression][data-result]");
  if (!anchor || p.querySelector("[data-sod-live-row]")) return null;
  const phrase = anchor.querySelector("b"), strong = anchor.querySelector("strong");
  if (!phrase || !strong) return null;
  const value = numberOf(anchor.getAttribute("data-result")) ?? numberOf(strong.textContent);
  if (value == null) return null;
  const method = methodOf(anchor);
  const small = anchor.querySelector("small");
  const eq = anchor.querySelector("span");
  const line = doc.createElement("span");
  line.className = "sod29-gl"; line.setAttribute("data-sod-live-row", "");
  const number = doc.createElement("a");
  number.className = "sod29-gn sod-numlink";
  number.setAttribute("href", anchor.getAttribute("href") || numberExpressionFocusHref(value, { expression: anchor.getAttribute("data-expression"), method }) || "");
  number.setAttribute("data-gem", String(value));
  number.setAttribute("aria-label", `לדף המספר ${value}`);
  number.append(strong);
  const equals = eq || doc.createElement("span");
  equals.classList.add("sod29-geq"); equals.setAttribute("aria-hidden", "true");
  anchor.classList.add("sod29-gp");
  line.append(anchor, equals, number);
  p.prepend(line);
  if (small) {
    small.classList.add("sod29-gm");
    // Regular gematria shows no method name (the engine still names it in the row's accessible name).
    if (isRegularMethodIdentity(method) || isRegularMethodIdentity(small.textContent) || !clean(small.textContent)) small.hidden = true;
    p.append(small);
  }
  return { phrase: clean(phrase.textContent), value, method, line, row: p, primary: true };
}

// A gematria line is a p.sod29-gematria-line holding the phrase, an equals sign and one number control (data-result, data-method).
function splitGematriaLine(p, doc) {
  if (p.querySelector("[data-sod-live-row]")) return null;
  const button = [...p.children].find((child) => /^(BUTTON|A)$/.test(child.tagName) && carrierValue(child) != null);
  if (!button) return null;
  const first = p.firstChild;
  // The method name may be written in the content itself, after the number, as <small class="sod29-gm">method</small>: it stays readable and indexable on every
  // surface that does not use this layer, and this layer then shows that very element (never a second copy).
  const authored = [...p.children].find((child) => child.tagName === "SMALL" && child.classList.contains("sod29-gm")) || null;
  if (!first || first.nodeType !== 3 || [...p.childNodes].some((node) => node !== first && node !== button && node !== authored && !(node.nodeType === 3 && !clean(node.nodeValue)))) return null;
  const text = clean(first.nodeValue);
  if (!text.endsWith("=")) return null;
  const phrase = clean(text.slice(0, -1));
  if (!phrase) return null;
  const value = carrierValue(button);
  const method = methodOf(button) || clean(authored?.textContent);
  const href = numberExpressionFocusHref(value, { expression: phrase, method: method || null });
  const link = doc.createElement("a");
  link.className = "sod29-gp"; link.setAttribute("href", href); link.setAttribute("data-gem", String(value));
  link.textContent = phrase;
  const equals = doc.createElement("span");
  equals.className = "sod29-geq"; equals.setAttribute("aria-hidden", "true"); equals.textContent = "=";
  const line = doc.createElement("span");
  line.className = "sod29-gl"; line.setAttribute("data-sod-live-row", "");
  button.classList.add("sod29-gn");
  first.remove();
  line.append(link, equals, button);
  p.prepend(line);
  if (authored) {
    if (isRegularMethodIdentity(authored.textContent)) authored.hidden = true; // regular gematria shows no method name; the text stays in the content
    p.append(authored); // after the line, in the same place the generated label takes
  } else if (method && !isRegularMethodIdentity(method)) {
    const label = doc.createElement("small");
    label.className = "sod29-gm"; label.textContent = method;
    p.append(label);
  }
  return { phrase, value, method, line, row: p, primary: false };
}

function linkKeywords(unit, words, doc, familyOf) {
  if (!words.size) return;
  const list = [...words.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const pattern = new RegExp(`(?<![${HEBREW}])(${list.join("|")})(?![${HEBREW}])`);
  const skip = "a,button,h1,h2,h3,h4,h5,h6,summary,figcaption,small,blockquote,em,.research-calculations,[data-sod-live-row],.sod29-unit-tools,.sod29-unit-extras-host,script,style";
  const used = new Set(); // a phrase is linked once per unit, at its first occurrence
  for (const paragraph of unit.querySelectorAll("p")) {
    if (paragraph.closest("[data-sod-unit]") !== unit || paragraph.closest(skip) || paragraph.classList.contains("sod29-gematria-line") || paragraph.classList.contains("reading-calculation-row")) continue;
    const walker = doc.createTreeWalker(paragraph, 4);
    const nodes = [];
    while (walker.nextNode()) { const node = walker.currentNode; if (!node.parentElement?.closest(skip) && pattern.test(node.nodeValue)) nodes.push(node); }
    for (const node of nodes) {
      const text = node.nodeValue; const fragment = doc.createDocumentFragment(); let last = 0; let touched = false;
      const re = new RegExp(pattern.source, "g"); let match;
      while ((match = re.exec(text))) {
        const phrase = match[1]; if (used.has(phrase)) continue; used.add(phrase);
        const item = words.get(phrase);
        const href = numberExpressionFocusHref(item.value, { expression: phrase, method: item.method || null });
        if (!href) continue;
        fragment.append(text.slice(last, match.index));
        const link = doc.createElement("a");
        link.className = "sod29-kw"; link.setAttribute("href", href); link.setAttribute("data-gem", String(item.value));
        link.setAttribute("data-fam", familyOf(item.value)); link.textContent = phrase;
        fragment.append(link); last = match.index + phrase.length; touched = true;
      }
      if (!touched) continue;
      fragment.append(text.slice(last)); node.replaceWith(fragment);
    }
  }
}


// A unit title never uses a dash or bar as a separator: the first part stays the title and each later part becomes a subtitle line (CSS sets size, colour and spacing).
// The separator text stays in the document, hidden from the display and from assistive technology, so the title text itself is unchanged.
function splitTitleSeparators(heading, doc) {
  const separator = new RegExp(TITLE_SEPARATOR_2029.source);
  if (!separator.test(heading.textContent || "") || heading.querySelector(".sod29-title-sub")) return;
  let container = heading, split = false;
  for (const node of [...heading.childNodes]) {
    if (node.nodeType !== 3) { if (container !== heading) container.append(node); continue; }
    let rest = node.nodeValue;
    const hasNext = Boolean(node.nextSibling);
    node.remove();
    for (;;) {
      const match = separator.exec(rest);
      const before = match ? rest.slice(0, match.index) : rest;
      if (before) container.append(doc.createTextNode(before));
      if (!match) break;
      const after = rest.slice(match.index + match[0].length);
      if (container === heading && !clean(heading.textContent) || !clean(after) && !hasNext) { container.append(doc.createTextNode(match[0] + after)); break; }
      const sep = doc.createElement("span"); sep.className = "sod29-title-sep"; sep.setAttribute("aria-hidden", "true"); sep.textContent = match[0];
      const sub = doc.createElement("span"); sub.className = "sod29-title-sub";
      heading.append(sep, sub); container = sub; split = true; rest = after;
    }
  }
  if (split) heading.setAttribute("data-sod-title-split", "true");
}

// string -> string. Outside a browser (no DOM) the displayed copy passes through unchanged.
export function realityMapLiveUnitsHtml2029(html) {
  if (!globalThis.document?.createElement || typeof html !== "string" || !html.includes("data-sod-unit")) return html;
  const doc = document;
  const template = doc.createElement("template");
  template.innerHTML = html;
  const root = template.content;
  const units = [...root.querySelectorAll("[data-sod-unit]")];
  if (!units.length) return html;
  const familyOf = familyIndexer();
  // 1. families, in document order
  for (const node of root.querySelectorAll(carrierSelector)) {
    const value = carrierValue(node);
    if (value != null) node.setAttribute("data-fam", familyOf(value));
  }
  // innermost units first: a unit owns only what is not inside a unit nested in it
  const own = (unit, selector) => [...unit.querySelectorAll(selector)].filter((node) => node.closest("[data-sod-unit]") === unit);
  const words = new Map(); // gematria phrases of the whole Post, a phrase keeps the value of its first row
  for (const unit of [...units].reverse()) {
    const heading = unit.querySelector(":scope > :is(h2,h3)");
    const headingText = clean(heading?.textContent);
    for (const title of own(unit, ":is(h2,h3)[data-sod-role='title']")) splitTitleSeparators(title, doc);
    const lead = heading?.querySelector(carrierSelector) || own(unit, carrierSelector)[0];
    const leadValue = lead ? carrierValue(lead) : null;
    if (leadValue != null) unit.setAttribute("data-fam", familyOf(leadValue));
    // 2-4. rows: calculation rows first (they carry the method), then gematria lines; a repeat is hidden, never removed
    const rows = [];
    for (const p of own(unit, "p.reading-calculation-row")) { const row = splitCalculationRow(p, doc); if (row) rows.push(row); }
    for (const p of own(unit, "p.sod29-gematria-line")) { const row = splitGematriaLine(p, doc); if (row) rows.push(row); }
    const seen = new Set(), firstOfValue = new Set(), phrases = [];
    for (const row of rows) {
      const key = `${row.phrase}|${row.value}|${regularKey(row.method)}`;
      const fam = familyOf(row.value);
      row.row.setAttribute("data-fam", fam); row.line.setAttribute("data-fam", fam);
      if (seen.has(key)) { row.row.setAttribute("data-sod-dup", "true"); row.row.hidden = true; continue; }
      seen.add(key);
      const keyPhrase = headingText.includes(row.phrase) || !firstOfValue.has(row.value);
      firstOfValue.add(row.value);
      row.row.setAttribute("data-sod-emph", keyPhrase ? "key" : "calm");
      row.row.setAttribute("data-sod-live", "row");
      phrases.push(row);
    }
    // a summary line of links "phrase = N · phrase = N" that only repeats rows shown in this unit is a duplicate group: hidden, links stay in the document
    const shown = new Set(phrases.map((row) => `${row.phrase}|${row.value}`));
    for (const p of unit.querySelectorAll(":scope > p[data-sod-role='short']")) {
      const parts = [...p.children];
      if (!parts.length || p.querySelector("[data-sod-live-row]") || [...p.childNodes].some((node) => node.nodeType === 3 && clean(node.nodeValue).replace(/[·•|,]/g, "") !== "")) continue;
      const repeats = parts.every((node) => {
        if (node.tagName !== "A") return false;
        const m = clean(node.textContent).match(/^(.+?)\s*=\s*(\d[\d,]*)$/);
        return m && shown.has(`${clean(m[1])}|${numberOf(m[2])}`);
      });
      if (repeats) { p.setAttribute("data-sod-dup", "true"); p.hidden = true; }
    }
    // front text (a short statement) is centred: a stored inline !important that pushes it to an edge is dropped on the displayed copy only
    for (const p of unit.querySelectorAll(":scope > p[data-sod-role='short']")) {
      if (/text-align\s*:\s*(?:start|right|left|end|justify)\s*!important/i.test(p.getAttribute("style") || "")) { p.style.removeProperty("text-align"); if (!p.getAttribute("style")) p.removeAttribute("style"); }
    }
    // the writer's signature ("מאת יניב לוי", "By …") is a short byline, not a centred statement: it starts at the reading edge (CSS keys on this attribute)
    for (const p of unit.querySelectorAll(":scope > p")) {
      const text = clean(p.textContent);
      if (text.length <= 60 && /^(?:מאת|נכתב על ידי|By)(?::\s*|\s+)\S/.test(text) && !p.querySelector("[data-gem],[data-result]")) {
        p.setAttribute("data-sod-signature", "true");
        // the stored paragraph forces centring inline (an inline !important outranks any stylesheet): on the displayed copy only, the byline returns to the reading edge
        p.style.removeProperty("text-align");
        if (!p.getAttribute("style")) p.removeAttribute("style");
      }
    }
    for (const row of phrases) if (row.phrase.length >= 3 && !words.has(row.phrase)) words.set(row.phrase, row);
    unit.setAttribute("data-sod-live", "unit");
  }
  // 5-6. words tied to a gematria phrase of the Post become links, in each unit's own paragraphs
  for (const unit of units) linkKeywords(unit, words, doc, familyOf);
  return template.innerHTML;
}
