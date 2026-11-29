// One "עדכונים אחרונים" row, shared by the Home strip and the end of a Post (ZURIEL 29.11.2026, restoring the reading flow: the old site's
// Post ended with the same "עדכונים אחרונים" list as its Home, LatestUpdatesPanel over LatestUpdatesRail). Moved here unchanged from
// HomeComposition2029.jsx so both surfaces draw the SAME row from the SAME models (nowPublications2029.js over the frame's one system feed):
// no second reader, no second row design. The Home's bounded media copies (Media) live here too, as the row draws its thumbnail with them.
import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { thumb } from "../../lib/img.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { HomeLeadImageGate2029 } from "./homeLeadImageGate2029.js";
import NowThumb2029 from "./NowThumb2029.jsx";
import "./liveUpdates2029.css";

// Bounded copies for non-LCP Home media. Originals remain canonical in Storage and Posts.
const HOME_MEDIA_SLOTS_2029 = {
  compact: { widths: [96, 160], sizes: "64px", quality: 58 },
  series: { widths: [240, 480], sizes: "(max-width: 760px) calc(100vw - 48px), 360px", quality: 62 },
  tile: { widths: [160, 320], sizes: "150px", quality: 62 },
  poster: { widths: [240, 480], sizes: "(max-width: 760px) 150px, 180px", quality: 64 },
};
export const homeMediaProps2029 = (url, slot = "compact") => {
  const { widths, sizes, quality } = HOME_MEDIA_SLOTS_2029[slot] || HOME_MEDIA_SLOTS_2029.compact;
  const src = thumb(url, widths[0], quality);
  return !src || src === url ? { src: url || null, srcSet: null, sizes: null }
    : { src, srcSet: widths.map(width => `${thumb(url, width, quality)} ${width}w`).join(", "), sizes };
};
export function Media({ src, fallback, className = "", slot = "compact" }) {
  const [failed, setFailed] = useState(false);
  const open = useContext(HomeLeadImageGate2029);
  const media = homeMediaProps2029(src, slot);
  useEffect(() => { setFailed(false); }, [src]);
  return src && !failed && open
    ? <img className={`h29-media ${className}`} {...media} data-home-media={slot} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <div className={`h29-media is-empty ${className}`}><span>{fallback}</span></div>;
}

export function HomeNowThumb({ model }) {
  const thumb = <NowThumb2029 model={model} className="h29-live-thumb">
    <Media src={model.thumb} fallback={model.video ? "▶" : "◈"} className="h29-live-thumb" slot="compact" />
  </NowThumb2029>;
  return model.previewKind === "video" && (model.thumb || model.logo)
    ? <span className="h29-live-video">{thumb}<i aria-hidden="true">▶</i></span> : thumb;
}

// timeMode (date rule, Doc37 8.11.2026): "relative" ("לפני X") on the main Home only; every other surface shows the bilingual date.
export function HomeUpdateItem({ model, updates, onOpenNow, lead = false, timeMode = "bilingual" }) {
  const body = <>
    <HomeNowThumb model={model} />
    <span className="rc29-rt"><strong>{model.row?.isNew ? <span className="r29-badge is-new rc29-new-badge">חדש</span> : model.updated ? <span className="r29-badge is-updated rc29-new-badge">עודכן</span> : null}{model.title}</strong>
      <small className="h29-live-meta"><b>{model.typeLabel}</b>{model.byline.length ? ` · ${model.byline.join(" · ")}` : ""}{model.at && Number.isFinite(new Date(model.at).getTime()) ? <> · <time dateTime={new Date(model.at).toISOString()}>{recordTimeLabel(model.at, timeMode)}</time></> : null}</small></span>
  </>;
  // ZURIEL 25.11.2026: the Home is brown and gold; every row's edge is the one gold hue (the source's own hue stays in "עכשיו" and elsewhere), so the list is not multi-coloured.
  return <li className={`h29-live-item rc29-row${lead ? " is-lead" : ""}`} data-tone="gold" data-home-update-item={model.id}>
    {model.href?.startsWith("/") ? <Link className="r29-card" to={model.href} onClick={() => updates.see?.(model.row)}>{body}</Link> : model.href ? <a className="r29-card" href={model.href} onClick={() => updates.see?.(model.row)}>{body}</a>
      : onOpenNow ? <button type="button" className="h29-live-open r29-card" onClick={onOpenNow} data-home-update-opens-now="true">{body}</button> : <div className="r29-card">{body}</div>}
  </li>;
}
