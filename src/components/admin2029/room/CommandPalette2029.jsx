// "כל הפעולות": one search over everything the administration can do — quick actions, the twelve domains, the gates, the tools of
// the room, the old tools' new homes and the capability census, plus what is waiting now and the day's figures. It is the direct
// path: everything opens at once, with no animation. It only navigates; nothing here performs an outward action.
import React, { useEffect, useMemo, useRef, useState } from "react";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { CAPABILITIES, GATES, STATE, gateById } from "../../../lib/admin2029/adminTree2029.js";
import { DOMAINS } from "../../../lib/admin2029/adminRoom2029.js";
import { OLD_TOOLS, TOOL_STATES } from "./toolsMap2029.js";

export const ROOM_TOOLS = Object.freeze([
  { id: "journal", label: "יומן ומשימות", icon: "journal" },
  { id: "agents", label: "סוכנים ועלויות", icon: "spark" },
  { id: "utm", label: "בונה קישור למדידה (UTM)", icon: "share" },
  { id: "map", label: "מפת כל הכלים", icon: "layers" },
]);

export function paletteItems(waiting = [], facts = []) {
  const items = [
    ...waiting.map(item => ({ group: "ממתין עכשיו", id: `p-${item.id}`, label: item.title, hint: item.why, icon: DOMAINS.find(d => d.id === item.domain)?.icon || "signal", run: item.action })),
    { group: "פעולות מהירות", id: "q-refresh", label: "רענון כל הנתונים", icon: "signal", run: { refresh: true } },
    { group: "פעולות מהירות", id: "q-decide", label: "הודעות ואישורים: כל מה שמחכה", icon: "conversation", run: { gate: "inbox" } },
    { group: "פעולות מהירות", id: "q-campaign", label: "קמפיין דיוור חדש", icon: "mail", run: { gate: "mail" } },
    { group: "פעולות מהירות", id: "q-raziel", label: "לשאול את רזיאל", icon: "raziel", run: { ask: "" } },
    { group: "פעולות מהירות", id: "q-control", label: "חדר הבקרה הטכני", icon: "depth", run: { to: "/2029/control" } },
    ...ROOM_TOOLS.map(t => ({ group: "כלי החדר", id: `t-${t.id}`, label: t.label, icon: t.icon, run: { tool: t.id } })),
    { group: "כלי החדר", id: "t-sources", label: "כל המקורות: וואטסאפ, ערוצים ומועמדים", icon: "conversation", run: { gate: "inbox", type: "sources" } },
    ...DOMAINS.map(d => ({ group: "תחומים (המספר והמקור)", id: `d-${d.id}`, label: d.label, icon: d.icon, run: { domain: d.id } })),
    ...facts.map(f => ({ group: "המספרים של היום (והמקור)", id: `f-${f.id}`, label: f.label, icon: f.icon, run: { fact: f.id } })),
    ...GATES.map(g => ({ group: "שערי ניהול", id: `g-${g.id}`, label: g.label, icon: g.icon, run: { gate: g.id } })),
    ...Object.entries(CAPABILITIES).flatMap(([gate, rows]) => rows.map(row => ({
      group: "כל היכולות", id: `c-${gate}-${row.id}`, label: row.label, hint: `${STATE[row.state].label} · ${row.backend}`,
      icon: gateById(gate).icon, run: row.where ? { to: row.where } : { gate },
    }))),
    ...OLD_TOOLS.filter(t => t.home).map(t => ({
      group: "כלי הניהול הישן (המקום החדש)", id: `o-${t.key}`, label: t.label, hint: `${TOOL_STATES[t.status].label} · ${t.backend}`, icon: "install",
      run: t.home,
    })),
  ];
  return items;
}

export function matchItems(items, query) {
  const words = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter(item => item.group !== "כל היכולות" && !item.group.startsWith("כלי הניהול"));
  return items.filter(item => {
    const hay = `${item.label} ${item.hint || ""} ${item.group}`.toLowerCase();
    return words.every(word => hay.includes(word));
  });
}

export default function CommandPalette2029({ waiting, facts, onClose, onRun }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const all = useMemo(() => paletteItems(waiting, facts), [waiting, facts]);
  const list = useMemo(() => matchItems(all, query).slice(0, 80), [all, query]);
  const box = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    box.current?.querySelector("input")?.focus();
    return () => { if (before?.isConnected) before.focus?.(); };
  }, []);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }); }, [active]);

  const run = item => { onClose(); onRun(item.run); };
  const key = event => {
    if (event.key === "Escape") { event.preventDefault(); onClose(); }
    else if (event.key === "ArrowDown") { event.preventDefault(); setActive(v => Math.min(list.length - 1, v + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive(v => Math.max(0, v - 1)); }
    else if (event.key === "Enter" && list[active]) { event.preventDefault(); run(list[active]); }
    else if (event.key === "Tab") event.preventDefault();
  };
  let group = null;
  return <div className="cr-veil is-center" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="cr-palette" role="dialog" aria-modal="true" aria-label="כל הפעולות" ref={box} onKeyDown={key}>
      <div className="cr-palette-head">
        <input className="r29-input" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="חיפוש פעולה, תחום או כלי…"
          role="combobox" aria-expanded="true" aria-controls="cr-palette-list" aria-activedescendant={list[active] ? `cr-opt-${list[active].id}` : undefined} />
        <button type="button" className="r29-btn is-quiet is-icon" onClick={onClose} aria-label="סגירה">✕</button>
      </div>
      <ul id="cr-palette-list" className="cr-palette-list" role="listbox" aria-label="תוצאות">
        {list.map((item, index) => {
          const header = item.group !== group ? (group = item.group) : null;
          return <React.Fragment key={item.id}>
            {header ? <li className="cr-palette-group" role="presentation">{header}</li> : null}
            <li id={`cr-opt-${item.id}`} role="option" aria-selected={index === active} className="cr-palette-item"
              onPointerMove={() => setActive(index)} onClick={() => run(item)}>
              <NavigationIcon2029 name={item.icon} size={18} />
              <span><bdi>{item.label}</bdi>{item.hint ? <small><bdi>{item.hint}</bdi></small> : null}</span>
            </li>
          </React.Fragment>;
        })}
        {!list.length ? <li className="cr-muted" role="presentation">אין תוצאה. אפשר לשאול את רזיאל.</li> : null}
      </ul>
    </div>
  </div>;
}
