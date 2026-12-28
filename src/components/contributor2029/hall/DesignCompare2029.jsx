// A quiet line at the end of the page that opens the earlier designs beside the new one. It exists on the preview branch only (RESEARCHER_HALLS_REVIEW) and never ships.
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { HALL_DIRECTIONS, RESEARCHER_HALLS_REVIEW } from "./hallSwitch2029.js";

const LINE = { display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "0 18px", margin: "24px auto 0", maxWidth: 760, fontSize: 15, order: 9, color: "var(--s29-muted)" };
export default function DesignCompare2029({ world = false }) {
  const { pathname, search } = useLocation(), params = new URLSearchParams(search), at = world ? params.get("tree") ?? (params.get("scroll") === "0" ? "sky" : null) : params.get("hall");
  if (!RESEARCHER_HALLS_REVIEW) return null;
  const choices = world ? [[null, "העץ על המגילה"], ["sky", "העץ בלי המגילה"], ["0", "העיצוב הקודם"]] : [[null, "העץ האחד"], ["0", "העיצוב הקודם"], ...HALL_DIRECTIONS.map(([key, name]) => [key, name])];
  return <p style={LINE} data-design-compare>להשוואה בפריוויו בלבד: {choices.filter(([key]) => key !== at).map(([key, name]) => <Link key={name} to={key === null ? pathname : `${pathname}?${key === "sky" ? "scroll=0" : `${world ? "tree" : "hall"}=${key}`}`}
    style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "var(--s29-accent-text)" }}>{name}</Link>)}</p>;
}
