// An open leaf of the real book: the letter on one page and the author's own table on the other, at the row that meets the number.
// The printed Hebrew numeral opens into its letters, and their sum is the number itself.
import { el } from "./material.js";
import { clean, shape } from "../journeyReading2029.js";

export async function create(host, { calm }) {
  let box = null, timer = 0;
  const stop = () => clearTimeout(timer);
  return {
    show(c) {
      stop(); box?.remove();
      const whole = !c.form, hit = (r) => !whole && r[0] === c.hit;
      const at = Math.max(0, Math.min(c.rows.length - 7, c.rows.findIndex(hit) - 3));
      const rows = c.rows.length < 8 ? c.rows : c.rows.slice(at, at + 7);
      const s = c.printed ? shape("רגיל", clean(c.printed.replace(/[^א-ת]/g, ""))) : null;
      const sum = whole
        ? el("p", { class: "sumr" }, el("u", { text: "יחד" }), el("strong", { text: c.v.toLocaleString("en") }))
        : s?.ok && s.total === c.v
          ? el("p", { class: "sumr" }, s.groups.flatMap((g, i) => [i ? el("u", { text: "+" }) : null, el("span", {}, el("b", { text: g.c }), el("i", { text: String(g.v) }))]), el("u", { text: "=" }), el("strong", { text: String(c.v) }))
          : null;
      box = el("div", { class: "spread" },
        el("div", { class: "lp" }, el("span", { class: whole ? "big nm" : "big", text: whole ? "השם" : c.form }), el("small", { text: whole ? "כמה פעמים בכל חומש" : c.title === "חמש המגילות" ? "כמה פעמים בכל מגילה" : "כמה פעמים בכל פרשה" })),
        el("div", { class: "lt" }, el("h3", { text: c.title }), el("ul", {}, rows.map((r) => el("li", { class: whole || hit(r) ? "on" : "" }, el("span", { text: r[0] }), el("b", { text: r[2] || "" }), el("i", { text: Number.isFinite(r[1]) ? r[1].toLocaleString("en") : "" })))), sum));
      host.append(box);
      if (!calm.matches) { box.classList.add("shut"); timer = setTimeout(() => box?.classList.remove("shut"), 60); }
    },
    destroy() { stop(); box?.remove(); box = null; },
  };
}
