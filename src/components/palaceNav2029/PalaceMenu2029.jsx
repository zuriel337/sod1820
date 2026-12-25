import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { levelOf, levelRows, upOf } from "../../lib/palaceNav2029/palaceMap.js";
import { Down } from "./Down2029.jsx";
import "./palaceMenu2029.css";

/** The small menu: one level of the map, the one we stand in. The head of it takes the place of the line, so nothing is said twice. A name is a door; the
 *  arrow beside it looks inside without leaving; the arrow above goes up one level. */
export default function PalaceMenu2029({ kingdom, place, go, shut, close }) {
  const name = n => (n.same && n.short) || n.title, [level, look] = useState(null), at = (level === kingdom.gate.id ? kingdom.gate : kingdom.all.get(level)) || levelOf(kingdom, place.node), stand = node => look(node.id), box = useRef(null), up = upOf(kingdom, at), list = levelRows(kingdom, at, place);
  useEffect(() => { box.current?.querySelector(".is-lit")?.scrollIntoView({ block: "nearest" }); }, [level]);
  useEffect(() => { box.current?.querySelector(".kg-close")?.focus({ preventScroll: true }); }, []);
  return <div className="kg-drop" id="kg-drop" ref={box} data-shut={shut || undefined}><div className="kg-head">
    {up ? <button type="button" className="kg-up" aria-label={`לעלות אל ${up.title}`} title={up.title} onClick={() => stand(up)}><Down /></button> : <i />}
    {at.href ? <Link {...go(at.href)} aria-label={`${name(at)}. כניסה`}>{name(at)}</Link> : <strong>{at.title}</strong>}<button type="button" className="kg-close" aria-label="סגירת התפריט הקטן" onClick={close}><Down /></button></div>
    <ul key={at.id} data-many={list.length > 3 ? (list.length > 8 ? "long" : "two") : undefined}>{list.map(({ node: n, title, lit, inside }) => <li key={`${n.kind}:${n.id}`} className={lit ? "is-lit" : undefined}><Link {...go(n.href)} aria-current={lit === "here" ? "location" : undefined}><i aria-hidden="true" />{title}</Link>
      {inside && <button type="button" aria-label={`מה יש בתוך ${title}`} onClick={() => stand(n)}><Down /></button>}</li>)}</ul></div>;
}
