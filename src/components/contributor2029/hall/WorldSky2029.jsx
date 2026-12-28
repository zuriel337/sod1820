// The way out of a researcher's firmament: the whole world as one sky. A name enters its hall; a gold line is a number that two researchers both hold.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CanonicalProgress from "../../CanonicalProgress.jsx";
import { NUMBER_PAGE_BASE } from "../../../lib/research/numberPageAddress.js";
import { Equals } from "./HallParts2029.jsx";
import { loadWorldSky2029, placeWorldSky2029 } from "./worldSky2029.js";
import "./worldSky2029.css";

export default function WorldSky2029({ onBack, hall = "5" }) {
  const [people, setPeople] = useState(null), [failed, setFailed] = useState(false), [value, setValue] = useState(null);
  useEffect(() => { document.querySelector(".rh")?.scrollIntoView({ block: "start" }); }, []);
  useEffect(() => { let live = true; loadWorldSky2029().then((read) => { if (live) setPeople(read); }).catch(() => { if (live) setFailed(true); }); return () => { live = false; }; }, []);
  const sky = useMemo(() => people ? placeWorldSky2029(people) : null, [people]);
  if (failed) return <p className="rh-quiet">שמי העולם לא נקראו עכשיו. <button data-action-id="sky.back" type="button" className="r29-btn is-quiet rh-more" onClick={onBack}>חזרה לחוקר</button></p>;
  if (!sky) return <div className="rh-reading"><CanonicalProgress compact title="קורא את הכוכבים של כל החוקרים" /></div>;
  const chosen = sky.shared.find((item) => item.value === value) || sky.shared[0], name = (slug) => sky.groups.find((group) => group.slug === slug).name;
  return <div className="rh-world">
    <header><h1 id="public-contributor-title">שמי העולם</h1><p>כל כוכב הוא מספר של חוקר. קו זהב נמתח כששני חוקרים הגיעו לאותו מספר.</p></header>
    <div className="rh-world-sky">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        {sky.shared.map(({ value: number, stars }) => stars.slice(1).map((star, index) => <line key={`${number}${star.slug}${index}`} data-on={number === chosen?.value || undefined} x1={stars[index].x * 1000} y1={stars[index].y * 1000} x2={star.x * 1000} y2={star.y * 1000} />))}</svg>
      {sky.groups.map((group) => <div key={group.slug} className="rh-world-group rh-tone" data-tone={group.tone}>
        {group.stars.map((star) => <i key={star.value} aria-hidden="true" data-on={star.value === chosen?.value || undefined} style={{ left: `${star.x * 100}%`, top: `${star.y * 100}%`, "--size": `${3 + Math.min(6, star.rows.length * 1.6)}px` }} />)}
        <Link to={`/community/researcher/${group.slug}?hall=${hall}`} style={{ left: `${group.cx * 100}%`, top: `${(group.cy - group.reach * 1.15) * 100 - 2}%` }}>{group.name}</Link></div>)}
    </div>
    <div className="rh-world-shared">
      {sky.shared.length ? <><ul className="rh-world-numbers" aria-label="מספרים משותפים">{sky.shared.map((item) => <li key={item.value}><button data-action-id="sky.number" type="button" aria-pressed={item.value === chosen.value} onClick={() => setValue(item.value)}><bdi>{item.value}</bdi></button></li>)}</ul>
        <div aria-live="polite" className="rh-world-meet">{[...new Set(chosen.stars.map((star) => star.slug))].map((slug) => <div key={slug}><h2>{name(slug)}</h2><ul className="rh-equations">{chosen.stars.filter((star) => star.slug === slug).flatMap((star) => star.rows).slice(0, 3).map((row) => <Equals key={row.id} row={row} />)}</ul></div>)}
          <Link className="rh-go" to={`${NUMBER_PAGE_BASE}/${chosen.value}`}>דף המספר {chosen.value}</Link></div></> : null}
      <button data-action-id="sky.return" type="button" className="r29-btn is-quiet rh-more" onClick={onBack}>חזרה לשמי החוקר</button>
    </div>
  </div>;
}
