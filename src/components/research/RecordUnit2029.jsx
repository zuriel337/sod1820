// 337 · "איפה זה מחובר": יחידת התוכן והמקומות שלה באתר. אותה יחידה ואותה כתובת בכולם.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { recordUnit2029, readUnitPosts2029 } from "../../lib/research/recordUnit2029.js";
import "./recordContext2029.css";

const map = new Map();
/** יחידות המפה שמסבירות את המספר, מהקורא הקיים של המפה, ורק כשהמספר נמצא שם */
const readMap = (value) => { if (!map.has(value)) map.set(value, import("../../lib/research/mapUnitCatalog2029.js").then(async (m) => (m.MAP_NUMBERS_2029.includes(value) ? (await m.readTreasuryPostCalculations(new AbortController().signal)).filter((one) => one.value === value).flatMap((one) => one.sources) : [])).catch((error) => { map.delete(value); throw error; })); return map.get(value); };

export default function RecordUnit2029({ doc, value = null, routes = null, draft = false, layered = false, onLeave, children = null }) {
  const [posts, setPosts] = useState(null), [units, setUnits] = useState(null);
  useEffect(() => { let alive = true; setPosts(null); readUnitPosts2029(getPublicResearchClient(), doc).then((list) => { if (alive) setPosts(list); }, () => { if (alive) setPosts([]); }); return () => { alive = false; }; }, [doc.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = useMemo(() => recordUnit2029(doc, { value, routes, posts, map: units, draft, layered }), [doc, value, routes, posts, units, draft, layered]);
  const center = value ?? rows.find((one) => one.key === "axis")?.links[0].value ?? null;
  useEffect(() => { let alive = true; setUnits(null); (center == null ? Promise.resolve([]) : readMap(center)).then((list) => { if (alive) setUnits(list); }, () => { if (alive) setUnits([]); }); return () => { alive = false; }; }, [center]);
  // יותר משבעה חוטים נחלקים לשתי שורות שוות, ולא לשורה מלאה ושארית
  const count = rows.length + React.Children.toArray(children).length, per = count > 7 ? Math.ceil(count / 2) : 7;
  return (
    <section className="rc29-unit" style={{ "--rc29-per": per }} aria-label="איפה זה מחובר">
      <h4>איפה זה מחובר</h4>
      <ul>
        {rows.map((row) => <li key={row.key} data-key={row.key}><b>{row.name}</b><div aria-live={row.wait ? "polite" : undefined}>
          {row.numbers && <span className="rc29-numbers">{row.numbers.map((n) => <NumberLink2029 key={n} value={n} />)}</span>}
          {row.links.map((one) => <Link key={one.to} to={one.to} onClick={onLeave}><span>{one.text}{one.value != null && <bdi>{one.value}</bdi>}</span></Link>)}
          {row.say && <span>{row.say}</span>}
        </div></li>)}
        {children}
      </ul>
    </section>
  );
}
