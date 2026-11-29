import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";

const anchor = "world-weekly-connection";
const returnTo = `/world#${anchor}`;
const finding = "5f58e644-835c-425f-a722-4eb841a283ef";

export default function WorldWeeklyConnection2029() {
  const location = useLocation();
  const card = useRef(null);
  useEffect(() => {
    if (location.hash !== `#${anchor}` || !card.current) return undefined;
    card.current.open = true;
    const frame = window.requestAnimationFrame(() => {
      card.current?.querySelector("summary")?.focus({ preventScroll: true });
      card.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.key]);

  return <section className="sod29-section" aria-labelledby="world-weekly-title">
    <h2 id="world-weekly-title">חיבור השבוע</h2>
    <details ref={card} id={anchor} className="sod29-world-reading-target">
      <summary>הר הזיתים ומחזוריות · צבי</summary>
      <p>״הר הזיתים״ ו״מחזוריות״ שווים בגימטריה בשלוש שיטות. הממצא שלהלן מוביל להודעה המקורית של צבי.</p>
      <ContentCardDate2029 label="הנושא אושר לפרסום" value="2026-06-22T04:23:42.994395+00:00" />
      <div className="sod29-actions">
        <Link className="sod29-action" to="/topic/har-hazeitim-machzoriut">דף הנושא</Link>
        <Link className="sod29-action primary" to={`/world?${new URLSearchParams({ finding, returnTo })}`}>
          הממצא · הר הזיתים בגימטריה 677
        </Link>
      </div>
    </details>
  </section>;
}
