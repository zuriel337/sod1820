// Every take-apart is a plan: which parts exist, and where each one sits at every step. The scene only
// moves them. Values come from the frozen engine reading; a plan never calculates a result of its own.
import { GEM } from "../../../src/lib/gematriaCore.js";
import { ALEF, KADMI, MORE, WORDS, base, letter } from "./data.js";

export const he = n => Number(n).toLocaleString("he-IL");
const st = (x, y, z = 0, s = 1, a = 1) => ({ p: [x, y, z], s: Array.isArray(s) ? s : [s, s, s], a });
const flatX = (i, n) => ((n - 1) / 2 - i) * 1.14;
const chip = (text, cls = "") => `<span class="chip ${cls}">${text}</span>`;
const line = (head, body, total, cls = "") => `<li>${chip(head, "c0")}<span class="chips">${body}</span><b class="sum ${cls}">${total}</b></li>`;

/* ── מילוי: a letter opens into its name, the letter itself falls away, and the name opens again ── */
const miluy = {
  id: "miluy", name: "מילוי", lead: "כל אות נפתחת לשם שלה",
  steps: ["המילה", "מילוי", "רק הנסתר", "מילוי דמילוי"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [WORDS[w].miluy, "מילוי"], [MORE[w].hidden, "מילוי בלבד: מה שהתגלה בלי האותיות עצמן"], [WORDS[w].demiluy, "מילוי דמילוי"]][k],
  plan(word, tall) {
    const chars = [...word], n = chars.length, parts = [], links = [], tags = [];
    const open = chars.map(c => { const name = [...letter(c)[0]]; return { name, subs: name.map(x => [...letter(x)[0]]) }; });
    const rowH = 2.5, leaf = .66, gap = .3, step = .92, pad = .85;
    const widths = open.map(o => (tall ? o.subs.reduce((a, s) => a + s.length * leaf, 0) + gap * (o.name.length - 1) : o.name.length * step));
    let right = (widths.reduce((a, b) => a + b, 0) + pad * (n - 1)) / 2;
    open.forEach(({ name, subs }, i) => {
      const ch = chars[i], [spelled, m, d] = letter(ch);
      const rowY = ((n - 1) / 2 - i) * rowH, mid = tall ? 0 : right - widths[i] / 2;
      const top = tall ? [0, rowY, -1.1] : [mid, 1.35, -.5], up = tall ? [0, rowY, -1.6] : [mid, 2.3, -.8];
      const root = { look: "navy", glyph: ch, info: `${ch} שווה ${GEM[ch]}, ובמילוי ${spelled} = ${he(m)}.`,
        keys: [st(flatX(i, n), 0), st(...top, 1, .2), st(...top, 1, .1), st(...up, 1, tall ? 0 : .12)] };
      parts.push(root);
      let edge = tall ? widths[i] / 2 : right;
      name.forEach((nl, k) => {
        const w = tall ? subs[k].length * leaf : step, x = edge - w / 2;
        edge -= w + (tall ? gap : 0);
        const y = tall ? rowY : -.35, shown = [x, y, .1], opened = tall ? [x, rowY + .34, -.5] : [x, .75, -.3];
        const kid = { look: "blue", glyph: nl, info: k ? `${nl} = ${GEM[nl]}, אות נסתרת בתוך ״${spelled}״.` : `${nl} = ${GEM[nl]}, היא ה־${ch} שרואים. בלעדיה נשאר הנסתר.`,
          keys: [st(flatX(i, n), 0, 0, .3, 0), st(...shown, .8), k ? st(shown[0], shown[1], .45, .84) : st(shown[0], shown[1], -.8, .7, .13), st(...opened, .8, .2)] };
        parts.push(kid); links.push([root, kid]);
        subs[k].forEach((s, j) => {
          const to = tall ? [x + w / 2 - leaf / 2 - j * leaf, rowY - .6, .25] : [x, -.45 - j * .72, .25];
          const grand = { look: "amber", glyph: s, info: `${s} = ${GEM[s]}, מתוך ״${letter(nl)[0]}״, שנולדה מתוך ״${spelled}״.`,
            keys: [st(...shown, .2, 0), st(...shown, .2, 0), st(...shown, .2, 0), st(...to, .6)] };
          parts.push(grand); links.push([kid, grand]);
        });
      });
      right -= widths[i] + pad;
      const hidden = spelled.slice(1), text = [`${GEM[ch]}`, `${spelled} ${he(m)}`, `${hidden} ${he(m - GEM[ch])}`, `${spelled} ${he(d)}`];
      tags.push({ keys: [[flatX(i, n), -.95, 0], tall ? [0, rowY + .9, .2] : [mid, 2.35, 0], tall ? [0, rowY + .9, .2] : [mid, 2.35, 0], tall ? [0, rowY + 1.1, .2] : [mid, 3.25, 0]], text: k => text[k] });
    });
    return { parts, links, tags };
  },
  ledger: (w, k) => [...w].map(ch => {
    const [name, m, d] = letter(ch), letters = [...name];
    if (k === 0) return line(ch, "", GEM[ch]);
    if (k === 1) return line(ch, letters.map(x => chip(`${x} <b>${GEM[x]}</b>`, "c1")).join(""), `= ${he(m)}`);
    if (k === 2) return line(ch, letters.map((x, i) => chip(`${x} <b>${GEM[x]}</b>`, i ? "c1" : "gone")).join(""), `= ${he(m - GEM[ch])}`);
    return line(ch, letters.map(x => chip(`${letter(x)[0]} <b>${he(letter(x)[1])}</b>`, "c2")).join(""), `= ${he(d)}`);
  }).join(""),
};

/* ── מסתתר: letters grow into columns, what two neighbours do not share slides out, and it all stacks ── */
const misratar = {
  id: "misratar", name: "מסתתר", lead: "מה ששתי שכנות לא חולקות",
  steps: ["המילה", "לגובה", "ההפרשים", "יחד"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [WORDS[w].ragil, "כל עמוד בגובה הערך של האות"], [WORDS[w].steps.map(he).join(" · "), "ההפרשים בין שכנות"], [WORDS[w].misratar, "מסתתר"]][k],
  plan(word) {
    const chars = [...word], n = chars.length, v = chars.map(c => GEM[c]), s = 5.6 / Math.max(...v);
    const X = i => ((n - 1) / 2 - i) * 1.9, towerX = X(n - 1) - 2.6, diffs = WORDS[word].steps;
    const parts = [], tags = [];
    chars.forEach((ch, i) => {
      const h = Math.max(v[i] * s, .07), x = X(i), info = `${ch} שווה ${he(v[i])}. העמוד שלה בגובה הזה.`;
      parts.push({ look: "navy", glyph: ch, info, keys: [st(flatX(i, n), 0), st(x, -.72, 0, .8), st(x, -.72, 0, .8), st(x, -.72, 0, .8, .45)] });
      parts.push({ look: "blue", shape: "bar", info, keys: [st(x, 0, -.1, [.9, .05, .5], 0), st(x, h / 2, -.1, [.9, h, .5]), st(x, h / 2, -.1, [.9, h, .5], .26), st(x, h / 2, -.1, [.9, h, .5], .12)] });
      tags.push({ keys: [[flatX(i, n), -.95, 0], [x, -1.5, .2], [x, -1.5, .2], [x, -1.5, .2]], text: () => he(v[i]) });
    });
    let stack = 0;
    diffs.forEach((diff, i) => {
      const up = v[i + 1] >= v[i], mid = (X(i) + X(i + 1)) / 2, low = Math.min(v[i], v[i + 1]) * s, H = Math.max(diff * s, .08);
      const at = low + H / 2, y = stack + H / 2;
      parts.push({ look: up ? "amber" : "teal", shape: "bar", order: diffs.length > 1 ? i / (diffs.length - 1) : 0, stagger: .7,
        info: `בין ${chars[i]} ל־${chars[i + 1]}: ${he(diff)}. ${up ? "עולים" : "יורדים"}.`,
        keys: [st(mid, at, .55, [.62, H, .62], 0), st(mid, at, .55, [.62, H, .62], 0), st(mid, at, .55, [.62, H, .62]), st(towerX, y, .3, [1.15, H, .8])] });
      tags.push({ cls: up ? "up" : "down", keys: [[mid, low + H + .34, .6], [mid, low + H + .34, .6], [mid, low + H + .34, .6], [towerX - 1.35, y, .4]], text: k => (k < 2 ? null : he(diff)) });
      stack += H;
    });
    tags.push({ cls: "total", keys: Array(4).fill([towerX, stack + .6, .4]), text: k => (k < 3 ? null : he(WORDS[word].misratar)) });
    return { parts, tags };
  },
  ledger: (w, k) => {
    const L = [...w];
    if (k < 2) return L.map(c => line(c, "", GEM[c])).join("");
    return WORDS[w].steps.map((d, i) => line(L[i], `${chip(`${L[i]} <b>${GEM[L[i]]}</b>`)}<span class="to">אל</span>${chip(`${L[i + 1]} <b>${GEM[L[i + 1]]}</b>`)}`, he(d), GEM[L[i + 1]] >= GEM[L[i]] ? "gold" : "sea")).join("");
  },
};

/* ── משולש: a letter unfolds into every letter that comes before it ── */
const kadmi = {
  id: "kadmi", name: "משולש", lead: "כל האותיות שקדמו לאות",
  steps: ["המילה", "כל מה שלפניה"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [MORE[w].kadmi, "משולש (קדמי)"]][k],
  plan(word, tall) {
    const chars = [...word], n = chars.length, parts = [], tags = [];
    const longest = Math.max(...chars.map(c => ALEF.indexOf(base(c))));
    chars.forEach((ch, i) => {
      const c = base(ch), last = ALEF.indexOf(c), x = ((n - 1) / 2 - i) * .86, row = ((n - 1) / 2 - i) * 1.05;
      const place = m => (tall ? [x, -(last - m) * .64] : [(longest / 2 - m) * .7, row]);
      for (let m = last; m >= 0; m--) {
        const own = m === last, [px, py] = place(m);
        parts.push({ look: own ? "navy" : m > 17 ? "amber" : m > 8 ? "teal" : "blue", glyph: own ? ch : ALEF[m], order: (last - m) / 22, stagger: 1.4,
          info: own ? `${ch}: כל האותיות מ־א עד ${c} יחד = ${he(KADMI[c])}.` : `${ALEF[m]} = ${GEM[ALEF[m]]}, אחת מאלה שקדמו ל־${c}.`,
          keys: [own ? st(flatX(i, n), 0) : st(flatX(i, n), 0, -.1, .3, 0), st(px, py, 0, tall ? .62 : .66)] });
      }
      tags.push({ keys: [[flatX(i, n), -.95, 0], tall ? [x, -last * .64 - .66, .3] : [place(last)[0] - 1.05, row, .3]], text: k => he(k ? KADMI[c] : GEM[ch]) });
    });
    return { parts, tags };
  },
  ledger: (w, k) => [...w].map(ch => {
    const c = base(ch), last = ALEF.indexOf(c);
    return k ? line(ch, chip(last ? `א עד ${c}: ${last + 1} אותיות` : "רק א עצמה", "c1"), `= ${he(KADMI[c])}`) : line(ch, "", GEM[ch]);
  }).join(""),
};

/* ── ריבוע: the word drops its own beginnings, one row each, into a pyramid ── */
const ribua = {
  id: "ribua", name: "ריבוע", lead: "המילה בונה את עצמה מחדש",
  steps: ["המילה", "המדרגות"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [MORE[w].ribua, "ריבוע"]][k],
  plan(word) {
    const chars = [...word], n = chars.length, parts = [], tags = [];
    for (let r = 1; r <= n; r++) {
      const y = ((n - 1) / 2 - (r - 1)) * 1.12, full = r === n;
      for (let j = 0; j < r; j++) {
        const x = ((r - 1) / 2 - j) * 1.08;
        parts.push({ look: full ? "navy" : "blue", glyph: chars[j], order: (r - 1) / n, stagger: 1,
          info: `שורה ${r}: ${chars.slice(0, r).join("")} = ${he(MORE[word].rows[r - 1])}.`,
          keys: [full ? st(flatX(j, n), 0) : st(flatX(j, n), 0, -.1, .4, 0), st(x, y, 0, .96)] });
      }
      tags.push({ keys: [[0, y, 0], [-((r - 1) / 2) * 1.08 - 1.25, y, .2]], text: k => (k ? he(MORE[word].rows[r - 1]) : null) });
    }
    return { parts, tags };
  },
  ledger: (w, k) => (k ? MORE[w].rows.map((sum, i) => line(String(i + 1), [...w].slice(0, i + 1).map(c => chip(`${c} <b>${GEM[c]}</b>`, "c1")).join(""), `= ${he(sum)}`)).join("") : [...w].map(c => line(c, "", GEM[c])).join("")),
};

/* ── משולש מדרגות: a letter repeats as many times as its place ── */
const stair = {
  id: "stair", name: "מדרגות", lead: "כל אות כמספר מקומה",
  steps: ["המילה", "המדרגות"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [MORE[w].stair, "משולש מדרגות"]][k],
  plan(word) {
    const chars = [...word], n = chars.length, parts = [], tags = [];
    chars.forEach((ch, i) => {
      const x = ((n - 1) / 2 - i) * 1.3;
      for (let c = 0; c <= i; c++) parts.push({ look: c ? (c % 2 ? "amber" : "blue") : "navy", glyph: ch, order: c / n, stagger: 1,
        info: `${ch} עומדת במקום ה־${i + 1}, ולכן נספרת ${i + 1} פעמים.`,
        keys: [c ? st(flatX(i, n), 0, -.1, .4, 0) : st(flatX(i, n), 0), st(x, c * 1.04, 0, .96)] });
      tags.push({ keys: [[flatX(i, n), -.95, 0], [x, -.95, .2]], text: k => (k ? `\u2066${he(GEM[ch])}×${i + 1}\u2069` : `${GEM[ch]}`) });
    });
    return { parts, tags };
  },
  ledger: (w, k) => [...w].map((c, i) => (k ? line(c, chip(`${he(GEM[c])} כפול ${i + 1}`, "c1"), "") : line(c, "", GEM[c]))).join(""),
};

/* ── הכל: the word comes apart into every method at once ── */
const all = {
  id: "all", name: "הכל בבת אחת", lead: "מילה אחת, שתים־עשרה שיטות",
  steps: ["המילה", "כל השיטות"],
  value: (w, k) => [[WORDS[w].ragil, "רגיל"], [12, "שיטות למילה אחת. נוגעים בשיטה כדי לפרק אותה"]][k],
  plan(word, tall) {
    const chars = [...word], n = chars.length, D = WORDS[word], M = MORE[word], parts = [], tags = [], links = [];
    const methods = [["רגיל", D.ragil, "navy"], ["מילוי", D.miluy, "blue", "miluy"], ["מילוי דמילוי", D.demiluy, "blue", "miluy"], ["מילוי בלבד", M.hidden, "blue", "miluy"],
      ["מסתתר", D.misratar, "amber", "misratar"], ["משולש", M.kadmi, "teal", "kadmi"], ["ריבוע", M.ribua, "teal", "ribua"], ["מדרגות", M.stair, "teal", "stair"],
      ["אתבש", D.atbash, "rose"], ["אלבם", D.albam, "rose"], ["גדול", M.gadol, "navy"], ["סידורי", M.siduri, "navy"]];
    const core = { p: null };
    chars.forEach((ch, i) => parts.push({ look: "navy", glyph: ch, info: `${word}: המילה עצמה.`, keys: [st(flatX(i, n), 0), st(((n - 1) / 2 - i) * .86, 0, 0, .74)] }));
    methods.forEach(([name, value, look, target], m) => {
      let x, y;
      if (tall) { x = m % 2 ? -1.45 : 1.45; y = (m < 6 ? 1 : -1) * (1.55 + (2 - Math.floor((m % 6) / 2)) * 1.3); }
      else { const a = Math.PI / 2 - (m + .5) / 12 * Math.PI * 2; x = Math.cos(a) * Math.max(8, n * 1.5); y = Math.sin(a) * 4.1; }
      const slab = { look, shape: "slab", order: m / 12, stagger: .9, target, info: target ? `${name}: ${he(value)}. נוגעים כדי לפרק.` : `${name}: ${he(value)}.`,
        keys: [st(0, 0, -.8, .15, 0), st(x, y, 0, 1)] };
      parts.push(slab); links.push([core, slab]);
      tags.push({ cls: `slab ${look}`, target, keys: [[0, 0, .3], [x, y, .3]], text: k => (k ? `<small>${name}</small><b>${he(value)}</b>` : null) });
    });
    return { parts, tags, links };
  },
  ledger: () => "",
};

export const PLANS = [miluy, misratar, kadmi, ribua, stair, all];
