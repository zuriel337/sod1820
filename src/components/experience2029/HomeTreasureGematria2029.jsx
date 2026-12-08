import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchHomeTreasureGematria2029 } from "../../lib/research/homeTreasureGematria2029.js";
import { GemValue2029, CoverText2029 } from "./GemOperand2029.jsx";

// The latest gematria images of the gallery inside "אוצר המלוכה" (ZURIEL 2.12.2026). Brown, dense, one scrolling row: the prepared thumbnail only (image law), the value and the name, a link to the
// exact image. It reads when the treasury approaches the screen, holds its place meanwhile, and draws nothing when there is nothing to show.
export default function HomeTreasureGematria2029({ enabled = true }) {
  const [state, setState] = useState({ items: [], loading: true });
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    fetchHomeTreasureGematria2029({ signal: controller.signal })
      .then(items => { if (!controller.signal.aborted) setState({ items, loading: false }); })
      .catch(() => { if (!controller.signal.aborted) setState({ items: [], loading: false }); });
    return () => controller.abort();
  }, [enabled]);
  if (!state.loading && !state.items.length) return null;
  return <div className="h29-treasure-gem" data-home-treasure-gematria={state.loading ? "loading" : state.items.length} aria-busy={state.loading}>
    <h3 className="h29-treasure-gem-title">גימטריות אחרונות מהגלריה</h3>
    <div className="h29-strip-row h29-treasure-gem-row">
      {state.items.map(item => <div key={item.id} className="h29-tile h29-treasure-gem-card" data-home-treasure-item={item.id}>
        <Link className="h29-tile-cover" to={item.href}><CoverText2029>{item.title}</CoverText2029></Link>
        <img src={item.thumb} alt="" width="150" height="150" loading="lazy" decoding="async" />
        <span>{item.value != null ? <bdi className="h29-treasure-gem-n"><GemValue2029 value={item.value}>{item.value.toLocaleString("he-IL")}</GemValue2029> · </bdi> : null}{item.title}</span>
      </div>)}
    </div>
  </div>;
}
