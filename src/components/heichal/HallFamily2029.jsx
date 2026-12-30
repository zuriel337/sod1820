// The calculators of the Hall as one family (ZURIEL 25.12.2026): the same line of doors stands over each of them, and every door is a page of its own that opens on
// the word that is being counted now. The members, their order and whether they are open are the ones of the map; nothing here keeps a list.
import React from "react";
import { Link } from "react-router-dom";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { labHref, openWings, roomLive } from "./royal20/destinations.js";

/** `at` is the calculator that is open, `counted` the word and the method that stand in it. The laboratories read the word from the research itself, and the
 * calculator of the site from its own address. */
export default function HallFamily2029({ at, counted, gate, state, locks }) {
  const family = openWings(locks).find(w => w.royal), rooms = family?.items || [];
  if (rooms.length < 2 || !rooms.some(r => r.id === at)) return null;
  const door = r => { const page = roomLive(r, gate)?.to; return !page ? labHref(r.id, gate) : counted?.expression ? `${page}?${new URLSearchParams({ q: counted.expression, ...(counted.method ? { m: counted.method } : {}) })}` : page; };
  return <nav className="hall-family" aria-label={family.title}>{rooms.map(r => <Link key={r.id} data-room-id={r.id} to={door(r)} state={state} aria-current={r.id === at ? "page" : undefined}>
    <Icon name={r.icon} size={24} /><span>{r.title.split(" · ")[0]}</span></Link>)}</nav>;
}
