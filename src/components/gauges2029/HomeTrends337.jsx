// What people research, on the Home (ZURIEL 337, 29.12.2026): one open strip instead of the gauge that changed at every visit. Three looks for his choice; one of them stays.
// The facts are of the one hook and the public reader: numbers and published expressions that three different visitors or more researched, by place, never with a count or a name.
import React from "react";
import { Link } from "react-router-dom";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { he } from "./gaugeModels2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import "./royalGauges2029.css";
import "./homeTrends337.css";

/** One list by place. A number whose published expression was researched too stands once, with its name. A single letter and a single digit are a trial of the calculator and not a research. */
export function trendItems(trends) {
  if (!trends) return [];
  const names = new Map(trends.phrases.filter(x => x.phrase.length > 1).map(x => [x.value, x])), used = new Set();
  const numbers = trends.numbers.filter(x => x.n > 9).map(x => { const p = names.get(x.n); if (p) used.add(x.n); return { n: x.n, name: p?.phrase || null, place: x.place, turn: x.turn || p?.turn || null }; });
  return [...numbers, ...[...names].filter(([n]) => !used.has(n)).map(([n, x]) => ({ n, name: x.phrase, place: Math.max(x.place, 2), turn: x.turn }))].sort((a, b) => (a.place - b.place) || (b.name ? 1 : 0) - (a.name ? 1 : 0));
}
const to = x => (x.name ? numberExpressionFocusHref(x.n, { expression: x.name }) : `/number/${x.n}`);
const Turn = ({ turn }) => (turn ? <em className="ht-turn" data-way={turn}><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d={turn > 0 ? "M6 1l5 9H1z" : "M6 11L1 2h10z"} /></svg><span>{turn > 0 ? "מתחזק" : "נחלש"}</span></em> : null);
const Item = ({ x, turn = true, ...rest }) => <li {...rest}><Link to={to(x)}><bdi>{he(x.n)}</bdi>{x.name ? <small>{x.name}</small> : null}{turn ? <Turn turn={x.turn} /> : null}</Link></li>;

/** 1 · the leader: one large number in its light, and the others on a thread that goes away from it. */
const Lead = ({ list }) => { const [first, ...rest] = list;
  return <><Link className="ht-lead" to={to(first)}><bdi>{he(first.n)}</bdi><span><b>{first.name || "הנחקר ביותר"}</b><Turn turn={first.turn} /></span></Link>
    <ol className="ht-thread" start={2} aria-label="ואחריו">{rest.slice(0, 5).map((x, i) => <Item key={x.n} x={x} style={{ "--i": i }} />)}</ol></>; };

/** 2 · the crown: every number stands on a point of one gold crown. The most researched is the middle point, and a lower place is a lower point. */
const SEATS = [50, 30, 70, 11, 89], WIDE = [50, 36.5, 63.5, 23, 77, 9, 91], TIP = [4, 30, 30, 42, 42, 52, 52];
export function crownPath(seats, base = 84) {
  const tips = seats.map((x, i) => [x, TIP[i]]).sort((a, b) => a[0] - b[0]), first = tips[0], last = tips.at(-1), low = x => base - 10 + 10 * (1 - ((x - 50) / 50) ** 2);
  const points = tips.flatMap(([x, y], i) => (i ? [[(tips[i - 1][0] + x) / 2, 66], [x, y]] : [[x, y]]));
  return `M${first[0] + 3} ${low(first[0])}L${points.map(q => q.join(" ")).join("L")}L${last[0] - 3} ${low(last[0])}Q50 ${base + 12} ${first[0] + 3} ${low(first[0])}Z`;
}
const Drawn = ({ seats, className }) => <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><linearGradient id={className + "-ht"} x1="0" y1="0" x2="0" y2="1"><stop className="is-top" /><stop className="is-low" offset="1" /></linearGradient>
  <path className="is-body" fill={`url(#${className}-ht)`} d={crownPath(seats)} /><path d={crownPath(seats)} /><path className="is-band" d={`M${Math.min(...seats) + 2.4} 67Q50 88 ${Math.max(...seats) - 2.4} 67`} /></svg>;
const Crown = ({ list }) => <div className="ht-crown"><Drawn seats={SEATS} className="is-phone" /><Drawn seats={WIDE} className="is-wide" />
  <ol aria-label="מהנחקר ביותר ומטה">{list.slice(0, 7).map((x, i) => <Item key={x.n} x={x} data-first={i ? undefined : ""} style={{ "--p": SEATS[i], "--w": WIDE[i], "--y": TIP[i] }} />)}</ol></div>;

/** 3 · the words: what grows, which numbers, which expressions. Nothing but type on the ground of the page. */
const Words = ({ list }) => { const up = list.filter(x => x.turn > 0), rest = list.filter(x => !(x.turn > 0)), groups = [["up", "מתחזק", up.slice(0, 3)], ["n", "מספרים", rest.filter(x => !x.name).slice(0, 5)], ["w", "ביטויים", rest.filter(x => x.name).slice(0, 3)]].filter(g => g[2].length);
  return <div className="ht-words">{groups.map(([id, title, items]) => <section key={id} className={`is-${id}`} aria-labelledby={"ht-" + id}><h3 id={"ht-" + id}>{title}</h3><ul>{items.map(x => <Item key={x.n} x={x} turn={false} />)}</ul></section>)}</div>; };

const LOOKS = { lead: Lead, crown: Crown, words: Words };
export default function HomeTrends337({ readers, look = "lead" }) {
  const { facts } = useGaugeFacts("home", { readers }), list = trendItems(facts?.trends), Look = LOOKS[look] || Lead;
  if (list.length < 3) return null;   // a strip of one or two says nothing about what people research
  return <section className="rg29 ht337" data-look={look} aria-labelledby="ht-title">
    <header><h2 id="ht-title">מה חוקרים</h2><small>בשבועיים האחרונים</small><Link className="ht-all" to="/stats" data-action-id="home.trends">לכל המגמות</Link></header>
    <Look list={list} />
  </section>;
}
