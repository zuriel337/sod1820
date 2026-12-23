// OWNER PREVIEW ONLY · Night today against the dark sapphire proposal, on the real rooms (ZURIEL 337, 23.12.2026). The pictures come with the private copy.
import React, { useState } from "react";
import { DESIGN_V2_PALETTES } from "../../lib/paletteTokens2029.js";
import { NIGHT_PROPOSAL, setNightProposal, useNightProposal } from "./nightProposal2029.js";
import { NIGHT_ROOMS } from "virtual:library-private";
import Picture from "./LibraryPicture.jsx";

const SURFACES = [["pageBg", "רקע הדף"], ["card", "משטח"], ["cardSoft", "משטח רך"], ["cardRaised", "משטח מורם"], ["frame", "מסגרת"], ["frameSoft", "מסגרת רכה"]];

export default function RoyalNight2029({ theme }) {
  const [room, setRoom] = useState(NIGHT_ROOMS[0]?.[0]), [phone, setPhone] = useState(() => window.innerWidth < 700), [cut, setCut] = useState(50), live = useNightProposal();
  const size = phone ? "m" : "d", name = (NIGHT_ROOMS.find(item => item[0] === room) || [])[1];
  return <>
    {room ? <div className="rfl-night">
      <div className="rfl-line"><div className="rfl-tabs" role="group" aria-label="חדר להשוואה">{NIGHT_ROOMS.map(([id, label]) =>
        <button key={id} type="button" aria-pressed={room === id} onClick={() => setRoom(id)}>{label}</button>)}</div>
        <div className="rfl-tabs" role="group" aria-label="גודל מסך">{[[false, "מחשב"], [true, "טלפון"]].map(([value, label]) =>
          <button key={label} type="button" aria-pressed={phone === value} onClick={() => setPhone(value)}>{label}</button>)}</div></div>
      <figure className="rfl-cut" data-size={size} style={{ "--cut": `${cut}%` }}>
        <Picture name={`night-${room}-today-${size}`} alt={`${name} בלילה, היום`} />
        <Picture className="is-new" name={`night-${room}-sapphire-${size}`} alt={`${name} בלילה, ספיר כהה`} />
        <span className="is-today">היום</span><span className="is-sapphire">ספיר כהה</span>
        <input type="range" min="0" max="100" value={cut} onChange={event => setCut(Number(event.target.value))} aria-label="גרירה בין היום לספיר" />
      </figure>
    </div> : null}
    <ul className="rfl-surfaces">{SURFACES.map(([key, label]) => <li key={key}>
      <i style={{ background: DESIGN_V2_PALETTES.dark[key] }} /><i style={{ background: NIGHT_PROPOSAL[key] }} /><span>{label}</span>
      <code dir="ltr">{String(DESIGN_V2_PALETTES.dark[key]).slice(0, 9)} → {NIGHT_PROPOSAL[key]}</code></li>)}</ul>
    <p className="rfl-measure">הזהב, המסגרות הדקות, יום וקלף לא משתנים. דף הבית, דף המספר, ההיכל והמחשבון כבר כמעט כולם כחולים. מטריצת הצופן נשארת כמו שהיא עד לעבודה עם GPT.</p>
    {theme === "dark" ? <div className="rfl-line is-start"><button type="button" className="r29-btn is-primary" aria-pressed={live} onClick={() => setNightProposal(!live)}>{live ? "להחזיר את הספרייה לחומר היום" : "לצבוע את כל הספרייה בספיר"}</button></div> : null}
  </>;
}
