import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";
import { realityMapLiveUnitsHtml2029 } from "../src/lib/research/realityMapLiveUnits2029.js";

// Live content units of the reality-map series (ZURIEL 3.12.2026; Design V2 §14.14; publishing_conventions "LIVE CONTENT UNITS · REALITY-MAP SERIES").
// The transform is presentation only: it must keep every authored node, link and annotation index, and it must only ever be fed a reality-map Post.

const run = (html) => {
  const dom = new JSDOM("");
  globalThis.document = dom.window.document;
  try { return JSDOM.fragment(realityMapLiveUnitsHtml2029(html)); }
  finally { delete globalThis.document; }
};
const row = (phrase, value, method = "רגיל") =>
  `<p class="sod29-gematria-line" data-sod-role="short">${phrase} = <button type="button" class="sod-numlink" data-contextual-number-focus="true" data-result="${value}" data-method="${method}" data-expression="${phrase}">${value}</button></p>`;
const calcRow = (phrase, value, method) =>
  `<p class="reading-calculation-row"><a data-expression="${phrase}" data-result="${value}" data-method="${method}" href="/number/${value}?focus=${encodeURIComponent(phrase)}"><b>${phrase}</b><span>=</span><strong>${value}</strong><small>${method}</small></a></p>`;
const unit = (inner, extra = "") => `<section data-sod-unit="u1"><h2 data-sod-role="title">ברית מלח</h2>${inner}${extra}</section>`;

test("outside a browser, or without marked units, the displayed copy passes through untouched", () => {
  assert.equal(realityMapLiveUnitsHtml2029("<p>x</p>"), "<p>x</p>");
  assert.equal(globalThis.document, undefined);
  const dom = new JSDOM("");
  globalThis.document = dom.window.document;
  try {
    assert.equal(realityMapLiveUnitsHtml2029("<p>no units</p>"), "<p>no units</p>");
    assert.equal(realityMapLiveUnitsHtml2029(null), null);
  } finally { delete globalThis.document; }
});

test("a gematria line becomes two links to the same canonical destination, one expression per line", () => {
  const out = run(unit(row("ברית מלח", 690) + row("מלך ישראל", 631)));
  const lines = [...out.querySelectorAll("p[data-sod-live=row]")];
  assert.equal(lines.length, 2);
  for (const line of lines) {
    const [phrase, number] = [line.querySelector("a.sod29-gp"), line.querySelector(".sod29-gn")];
    assert.ok(phrase && number, "phrase and number are separate elements");
    assert.match(phrase.getAttribute("href"), /\/number\/(690|631)\?focus=/);
    assert.equal(phrase.getAttribute("data-gem"), number.getAttribute("data-result"));
    assert.equal(number.matches("button[data-contextual-number-focus], a"), true, "the authored number handler element is kept");
  }
});

test("regular gematria shows no method name; any other method shows its exact name", () => {
  const out = run(unit(row("ברית מלח", 690) + row("עופר וינטר", 1820, "מילוי")));
  const [regular, other] = out.querySelectorAll("p[data-sod-live=row]");
  assert.equal(regular.querySelector("small.sod29-gm"), null);
  assert.equal(other.querySelector("small.sod29-gm").textContent, "מילוי");
  const calc = run(unit(calcRow("ברית מלח", 690, "רגיל") + calcRow("עופר וינטר", 1820, "מילוי")));
  const [calcRegular, calcOther] = calc.querySelectorAll("p[data-sod-live=row]");
  assert.equal(calcRegular.querySelector("small.sod29-gm").hidden, true, "regular method name is hidden, not printed");
  assert.equal(calcOther.querySelector("small.sod29-gm").hidden, false);
  assert.equal(calcOther.querySelector("small.sod29-gm").textContent, "מילוי");
});

test("numbers of one family share one colour family through the Post; a different family gets another", () => {
  const out = run(unit(row("דוד", 14) + row("מאה ארבעים", 140) + row("אלף וארבע מאות", 1400) + row("ברית מלח", 690)));
  const fam = (value) => out.querySelector(`[data-result="${value}"]`).getAttribute("data-fam");
  assert.equal(fam(14), fam(140));
  assert.equal(fam(14), fam(1400));
  assert.notEqual(fam(14), fam(690));
});

test("the same expression, value and method is shown once; the repeat is hidden, never removed", () => {
  const out = run(unit(row("ברית מלח", 690) + row("ברית מלח", 690) + row("ברית מלח", 690, "מילוי")));
  const dups = out.querySelectorAll("[data-sod-dup]");
  assert.equal(dups.length, 1);
  assert.equal(dups[0].hidden, true);
  assert.equal(out.querySelectorAll("p.sod29-gematria-line").length, 3, "all three authored lines stay in the document");
  assert.equal(out.querySelectorAll("p[data-sod-live=row]").length, 2, "the same phrase under another method is a different record");
});

test("a summary line that only repeats the unit's rows is hidden but its links stay", () => {
  const summary = '<p data-sod-role="short"><a href="/number/631?focus=a" data-gem="631">נפתלי בנט = 631</a> · <a href="/number/631?focus=b" data-gem="631">מלך ישראל = 631</a></p>';
  const out = run(unit(summary + row("נפתלי בנט", 631) + row("מלך ישראל", 631)));
  const p = out.querySelector("section > p[data-sod-role=short]");
  assert.equal(p.hasAttribute("data-sod-dup"), true);
  assert.equal(p.querySelectorAll("a[data-gem]").length, 2);
  // a summary with something the rows do not carry is left visible
  const other = run(unit('<p data-sod-role="short"><a data-gem="14">דוד = 14</a></p>' + row("נפתלי בנט", 631)));
  assert.equal(other.querySelector("section > p[data-sod-role=short]").hasAttribute("data-sod-dup"), false);
});

test("words tied to a gematria phrase become links in the family colour, once per unit, never inside links or headings", () => {
  const body = '<p>כאן ברית מלח נפתחת, ושוב ברית מלח.</p><p>ושוב <a href="/x">ברית מלח</a> קישור קיים.</p>';
  const out = run(unit(row("ברית מלח", 690) + body));
  const links = [...out.querySelectorAll("a.sod29-kw")];
  assert.equal(links.length, 1);
  assert.equal(links[0].textContent, "ברית מלח");
  assert.match(links[0].getAttribute("href"), /\/number\/690\?focus=/);
  assert.equal(links[0].getAttribute("data-fam"), out.querySelector("[data-result='690']").getAttribute("data-fam"));
  assert.equal(out.querySelector("h2 a"), null);
  assert.equal(out.querySelector('a[href="/x"]').textContent, "ברית מלח", "an authored link is not touched");
});

test("a nested unit owns its own rows and the outer unit does not re-process them", () => {
  const inner = `<section data-sod-unit="inner"><h3 data-sod-role="title">פנימי</h3>${row("מלך ישראל", 631)}</section>`;
  const html = `<section data-sod-unit="outer"><h2 data-sod-role="title">חיצוני</h2>${row("ברית מלח", 690)}${inner}</section>`;
  const out = run(html);
  assert.equal(out.querySelectorAll("p[data-sod-live=row]").length, 2);
  assert.equal(out.querySelectorAll("[data-sod-live=unit]").length, 2);
});

test("nothing authored is deleted: every link, number carrier and annotation index survives", () => {
  const html = unit(row("ברית מלח", 690) + '<p data-claim-index="3"><span data-reading-calculation="x">14 × 100</span></p>');
  const before = JSDOM.fragment(html);
  const out = run(html);
  for (const selector of ["[data-result]", "[data-claim-index]", "[data-reading-calculation]", "h2[data-sod-role=title]", "section[data-sod-unit]"])
    assert.equal(out.querySelectorAll(selector).length, before.querySelectorAll(selector).length, selector);
  assert.equal(out.textContent.replace(/\s+/g, "").includes("14×100"), true);
});

test("it computes nothing: the displayed values are exactly the values the Post carried", () => {
  const out = run(unit(row("ברית מלח", 690)));
  assert.equal(out.querySelector("[data-result]").textContent, "690");
  assert.equal(out.querySelector(".sod29-gp").getAttribute("data-gem"), "690");
});

test("the writer's signature is marked as a byline; a statement that merely starts with the word or carries a number is not", () => {
  const f = run(unit('<p data-sod-role="short" style="text-align:center!important;font-weight:800">מאת: יניב לוי</p><p data-sod-role="short">By Dana Cohen</p><p data-sod-role="short">מאתיים שנה אחרי</p><p data-sod-role="short">מאת <span data-gem="631">631</span></p><p data-sod-role="prose">' + "מאת ".repeat(30) + "</p>"));
  const marked = [...f.querySelectorAll("[data-sod-signature]")].map((n) => n.textContent.trim());
  assert.deepEqual(marked, ["מאת: יניב לוי", "By Dana Cohen"]);
  assert.equal(f.querySelector("[data-sod-signature]").textContent.trim(), "מאת: יניב לוי", "the text itself is untouched");
  const sig = f.querySelector("[data-sod-signature]");
  assert.equal(sig.style.textAlign, "", "the forced inline centring is dropped on the displayed copy only");
  assert.equal(sig.style.fontWeight, "800", "every other authored style stays");
});

test("a unit title never keeps a dash or bar as a separator: the first part is the title, later parts are subtitle lines, the text itself is unchanged", () => {
  const html = (title) => `<section data-sod-unit="u1"><h2 data-sod-role="title">${title}</h2><p data-sod-role="short">x</p></section>`;
  const f = JSON.stringify;
  const heading = (title) => { const dom = new JSDOM(""); globalThis.document = dom.window.document; try { return JSDOM.fragment(realityMapLiveUnitsHtml2029(html(title))).querySelector("h2"); } finally { delete globalThis.document; } };
  const h = heading("ממשלת אייזנקוט — מושבעת | 5787");
  assert.equal(h.textContent, "ממשלת אייזנקוט — מושבעת | 5787", "the title text is unchanged");
  assert.deepEqual([...h.querySelectorAll(".sod29-title-sub")].map((n) => n.textContent), ["מושבעת", "5787"]);
  assert.equal(h.querySelectorAll(".sod29-title-sep[aria-hidden='true']").length, 2);
  assert.equal(h.firstChild.nodeValue, "ממשלת אייזנקוט");
  // in-word hyphens, maqaf, quotes and identifiers are original orthography and stay in the title
  for (const keep of ["משיח י-הוה", "בן־דוד ״ימין״", "FZ1073 - חדש".replace(" - ", "-")]) assert.equal(heading(keep).querySelector(".sod29-title-sub"), null, keep);
  // a dash at the edge is not a separator
  assert.equal(heading("— פתיחה").querySelector(".sod29-title-sub"), null);
  assert.equal(heading("שלום —").querySelector(".sod29-title-sub"), null);
  assert.ok(f(h.outerHTML));
});

test("front shorts are centred: a stored inline !important edge alignment is dropped on the displayed copy only", () => {
  const f = run(unit('<p data-sod-role="short" style="text-align:right!important;margin:0;font-weight:700">דוד = 14</p><p data-sod-role="short" style="text-align:center!important">מרכז</p>'));
  const [a, b] = [...f.querySelectorAll("p[data-sod-role='short']")];
  assert.equal(a.style.textAlign, "");
  assert.equal(a.style.fontWeight, "700");
  assert.equal(b.style.textAlign, "center");
});

test("scope: the transform is wired only to the reality-map series, and its CSS only answers to data-reality-map", () => {
  const page = fs.readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /protoOn && realityMap\.active \? realityMapLiveUnitsHtml2029\(arranged\) : arranged/);
  assert.equal((page.match(/realityMapLiveUnitsHtml2029\(/g) || []).length, 1);
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-units.css", import.meta.url), "utf8");
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").split("}").map((rule) => rule.split("{")[0].trim()).filter((s) => s && !s.startsWith("@"));
  assert.ok(selectors.length > 10);
  for (const selector of selectors) assert.match(selector, /data-reality-map/, `unscoped selector: ${selector.slice(0, 80)}`);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, "no literal colour: every colour is a role of the Royal palette");
});

test("a method name written in the content is kept as text and reused by the layer, never shown twice", () => {
  const authored = (phrase, value, method) =>
    `<p class="sod29-gematria-line" data-sod-role="short">${phrase} = <button type="button" class="sod-numlink" data-contextual-number-focus="true" data-result="${value}" data-method="${method}" data-expression="${phrase}">${value}</button> <small class="sod29-gm">${method}</small></p>`;
  const html = unit(authored("התגלות", 1237, "מסתתר") + authored("דוד", 14, "רגיל") + row("רוסיה איראן", 871, "מסתתר"));
  const out = run(html);
  const rows = [...out.querySelectorAll("p[data-sod-live=row]")];
  assert.equal(rows.length, 3, "the authored label does not stop the row from being built");
  const labels = (p) => [...p.querySelectorAll("small.sod29-gm")];
  assert.equal(labels(rows[0]).length, 1, "one label, the authored one, not a second generated copy");
  assert.equal(labels(rows[0])[0].textContent, "מסתתר");
  assert.equal(labels(rows[0])[0].hidden, false);
  assert.equal(labels(rows[0])[0].parentElement, rows[0], "the label sits in the row, after the line");
  assert.equal(labels(rows[1]).length, 1);
  assert.equal(labels(rows[1])[0].hidden, true, "regular gematria shows no method name; the text stays in the content");
  assert.equal(labels(rows[2]).length, 1, "a line with only data-method still gets its generated label (older content)");
  assert.match(rows[0].querySelector("a.sod29-gp").getAttribute("href"), /method=/, "the focus link carries the method");
  // the text is in the source whichever surface renders it: the words follow the number
  assert.match(html, /<\/button> <small class="sod29-gm">מסתתר<\/small>/);
});

test("rotating opening: the figure is plain content, the layer leaves it intact, and its CSS is scoped, still, and reduced-motion safe", () => {
  const slide = (id, n) => `<div data-sod-rotator-slide><a href="#${id}"><img src="https://x.test/${n}.jpg" alt="תמונה ${n}" width="10" height="6"></a><figcaption><b>${n}</b> קולות</figcaption></div>`;
  const rotator = `<figure data-sod-rotator="3" aria-label="שלוש התחנות">${slide("a", 1400)}${slide("b", 14)}${slide("c", 14000)}</figure>`;
  const out = run(rotator + unit(row("דוד", 14)));
  const figure = out.querySelector("figure[data-sod-rotator]");
  assert.ok(figure, "the figure stays in the displayed copy");
  assert.equal(figure.querySelectorAll("[data-sod-rotator-slide]").length, 3, "every slide stays in the document");
  assert.equal(figure.querySelectorAll("img[alt]").length, 3, "every image keeps its alt text");
  assert.deepEqual([...figure.querySelectorAll("a")].map((a) => a.getAttribute("href")), ["#a", "#b", "#c"], "links are untouched");
  assert.equal(figure.closest("section[data-sod-unit]"), null, "the rotator is not turned into a unit");
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-units.css", import.meta.url), "utf8");
  assert.match(css, /figure\[data-sod-rotator\]/);
  assert.match(css, /@keyframes sod29-rot-3/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[\s\S]*?figure\[data-sod-rotator\] \[data-sod-rotator-slide\]\{animation:none;opacity:1/, "no motion under reduced motion; the slides are listed");
  assert.match(css, /figure\[data-sod-rotator\]:is\(:hover,:focus-within\) \[data-sod-rotator-slide\]\{animation-play-state:paused\}/, "the motion pauses on hover and focus");
  assert.match(css, /aspect-ratio:16\/10/, "a fixed stage, so the layout does not shift");
});
