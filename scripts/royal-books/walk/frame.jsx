// The preview's own frame: the rooms of one private page. It is not the product's navigation.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LIGHTS } from "../gates/kit.jsx";
import "../gates/gates.css";
import "./walk.css";
const SURFACE = { walk: "books-royal-walk", gates: "books-royal-gates", models: "books-royal-models", index: "books-royal-index", world: "books-royal-world", methods: "books-royal-methods", museum: "books-royal", hall: "books-royal-hall" };
export const to = (name, more = "") => ({ pathname: window.__royalHome || window.location.pathname, search: `?surface=${SURFACE[name]}${more ? `&${more}` : ""}` });
const LAMPS = { dark: "M19 14.5A7.5 7.5 0 1 1 9.5 5A6 6 0 0 0 19 14.5Z", parchment: "M7 4H17Q19 4 19 6V18Q19 20 17 20H8Q5 20 5 17.5H15M9 9H15M9 13H15", light: "M12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7" };
export const Lights = ({ light, setLight }) => <div className="rg-lights" role="group" aria-label="ערכת תאורה">{LIGHTS.map(l => <button key={l.id} type="button" aria-pressed={light === l.id} onClick={() => setLight(l.id)} aria-label={l.label} title={l.label}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={LAMPS[l.id]} /></svg></button>)}</div>;
const ROOMS = [["walk", "המעבר", "M5 21V10Q5 3 12 3Q19 3 19 10V21M9 21V12Q9 9 12 9Q15 9 15 12V21"], ["world", "אל העולם", "M12 21V11M12 15L7 11M12 13L17 9M12 4A3 3 0 1 1 12 10A3 3 0 1 1 12 4M6 7.5A2.2 2.2 0 1 1 6 11.9A2.2 2.2 0 1 1 6 7.5M18 5.5A2.2 2.2 0 1 1 18 9.9A2.2 2.2 0 1 1 18 5.5"], ["gates", "החלופות", "M4 4H9V20H4ZM15 4H20V20H15Z"], ["models", "תלת־ממד", "M12 3L20 7.5V16.5L12 21L4 16.5V7.5ZM4 7.5L12 12L20 7.5M12 12V21"], ["index", "הכול", "M4 6H20M4 12H20M4 18H14"]];
export const Dock = ({ now, inside }) => { const Tag = inside ? "div" : "nav"; return <Tag className={inside ? "rw-dock" : "rg-dock rw-dock"} {...(inside ? { role: "group" } : {})} aria-label="חלקי הפריוויו"><div className="rg-ways">{ROOMS.map(([id, name, d]) => <Link key={id} to={to(id)} aria-current={now === id ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{name}</Link>)}</div></Tag>; };
export function useCalm() { const [calm, set] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches); useEffect(() => { const q = window.matchMedia("(prefers-reduced-motion: reduce)"), on = () => set(q.matches); q.addEventListener("change", on); return () => q.removeEventListener("change", on); }, []); return calm; }
