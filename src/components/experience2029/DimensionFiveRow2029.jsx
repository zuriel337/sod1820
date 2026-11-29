// The footer's "מימד חמש" row (ZURIEL 29.11.2026, 337: restoring the reading flow), rebuilt from the old footer's DimensionFiveRail compact
// (623b8d38a^: src/components/DimensionFiveRail.jsx, shown first in the footer on every page but the Home): a header "🌀 מימד חמש" with a link to
// all of it, then a sideways row of the newest videos as small 3:4 cards with a play mark and a short title. A card opens the vertical
// player (DimensionFiveFeed2029.jsx, the old DimensionFiveFeed) at that video; a card the player cannot play opens its Post.
// 2029 form: "מימד חמש" is a SERIES (Doc37 DEC-SERIES-003/006: a consciousness series of the publisher בדרך לנצח, text, audio and video), so
// the row is a view of that series like the Home's series floor: its members through the existing series reader (contentSeries2029Identity.js
// owns the membership), its name linking to the series page (/2029/posts?series=dimension-five, the one series address), its publisher and
// its follow bell (SeriesBell2029). Colours, type and radius are the Royal layer's tokens in the three display modes.
// Loaded on approach by the footer (Footer2029.jsx), never with the page. Measured in the existing public action family entry_2029.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchContentSeriesMembers2029 } from "../../lib/research/contentSeries2029Projection.js";
import { contentSeriesByKey } from "../../lib/research/contentSeries2029Identity.js";
import SeriesBell2029 from "./SeriesBell2029.jsx";
import { thumb } from "../../lib/img.js";
import { emit } from "../../lib/events.js";
import "./royal2029.css";
import "./dimensionFive2029.css";

export const D5_SERIES_KEY = "dimension-five";
export const D5_ROW_LIMIT = 12;   // the old rail: the newest 16, drafts and forum Posts dropped, 12 shown
const FeedLazy = React.lazy(() => import("./DimensionFiveFeed2029.jsx"));

// entry_2029 (traffic_intelligence_law; postUnitActions2029.js does the same for a Post's actions): the action and the position only.
export const measureDimensionFive2029 = (eventType, props = {}) => emit("entry_2029", eventType, { props: { entry_surface: "footer", action_id: "dimension_five", ...props } });

export default function DimensionFiveRow2029() {
  const [state, setState] = useState({ loading: true, items: [] });
  const [open, setOpen] = useState(null);   // { index } while the player is open
  const rootRef = useRef(null);
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  const seriesHref = `/2029/posts?series=${encodeURIComponent(D5_SERIES_KEY)}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchContentSeriesMembers2029(D5_SERIES_KEY, { limit: D5_ROW_LIMIT, signal: controller.signal })
      .then(items => setState({ loading: false, items }))
      .catch(() => { if (!controller.signal.aborted) setState({ loading: false, items: [] }); });
    return () => controller.abort();
  }, []);

  // Impression: at least half of the row on screen for one second, once per page.
  const ready = !state.loading && state.items.length > 0;
  useEffect(() => {
    const el = rootRef.current;
    if (!ready || !el || typeof IntersectionObserver === "undefined") return undefined;
    let timer = null, done = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        timer ||= setTimeout(() => { if (done) return; done = true; observer.disconnect(); measureDimensionFive2029("d5_row_impression", { step_index: state.items.length }); }, 1000);
      } else if (timer) { clearTimeout(timer); timer = null; }
    }, { threshold: [0, 0.5, 1] });
    observer.observe(el);
    return () => { done = true; if (timer) clearTimeout(timer); observer.disconnect(); };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // The old rail returned nothing once it knew there were no videos; the footer keeps the row's place while it loads (no shift).
  if (!state.loading && !state.items.length) return null;
  const openAt = (event, index) => {
    event.preventDefault();
    measureDimensionFive2029("d5_open", { target_surface: "video", step_index: index + 1 });
    setOpen({ index });
  };
  return <section ref={rootRef} className="d5r29 r29" data-tone="violet" aria-label="מימד חמש — סרטונים" aria-busy={state.loading} data-dimension-five-row={state.loading ? "loading" : "ready"}>
    <div className="d5r29-head">
      <span className="d5r29-name"><Link className="d5r29-series" to={seriesHref}><span aria-hidden="true">🌀</span> {spec?.label || "מימד חמש"}</Link>
        {spec?.publisherLabel ? <small>סדרה · {spec.publisherLabel}</small> : <small>סדרה</small>}
        <SeriesBell2029 seriesKey={D5_SERIES_KEY} label={spec?.label || "מימד חמש"} source="dim5_footer_2029" /></span>
      <Link className="d5r29-all" to={seriesHref}>לכל הפוסטים בסדרה <span aria-hidden="true">←</span></Link>
    </div>
    <ul className="d5r29-row">
      {state.loading
        ? Array.from({ length: 6 }, (_, i) => <li key={i} className="d5r29-card is-skel" aria-hidden={i ? "true" : undefined}>
          <span className="d5r29-media" />{i === 0 ? <span className="d5r29-status" role="status">טוען את סרטוני מימד חמש…</span> : null}</li>)
        : state.items.map((item, index) => <li key={item.id} className="d5r29-card">
          <a href={item.href} onClick={event => openAt(event, index)} data-dimension-five-card={item.id}>
            <span className="d5r29-media">
              {item.imageUrl ? <img src={thumb(item.imageUrl, 200) || item.imageUrl} alt="" loading="lazy" decoding="async" /> : <span className="d5r29-glyph" aria-hidden="true">🌀</span>}
              <i aria-hidden="true">▶</i>
            </span>
            <span className="d5r29-title">{item.title}</span>
          </a>
        </li>)}
    </ul>
    {open ? <React.Suspense fallback={null}>
      <FeedLazy items={state.items} startIndex={open.index} onClose={() => setOpen(null)} />
    </React.Suspense> : null}
  </section>;
}
