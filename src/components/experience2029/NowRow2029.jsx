// One "עדכונים אחרונים" row, shared by the Home strip and the end of a Post (ZURIEL 29.11.2026, restoring the reading flow: the old site's
// Post ended with the same "עדכונים אחרונים" list as its Home, LatestUpdatesPanel over LatestUpdatesRail). Moved here unchanged from
// HomeComposition2029.jsx so both surfaces draw the SAME row from the SAME models (nowPublications2029.js over the frame's one system feed):
// no second reader, no second row design. The thumbnail's image is the caller's (`media`): the Home passes its bounded copies (Media), the end of
// a Post draws the Now window's own thumbnail; so the row brings no image helper into the chunk the Home and "עכשיו" share (Speed Law).
import React from "react";
import { Link } from "react-router-dom";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import NowThumb2029 from "./NowThumb2029.jsx";
import "./nowRow2029.css";

export function HomeNowThumb({ model, media = null }) {
  const thumb = <NowThumb2029 model={model} className="h29-live-thumb">{media ? media(model) : null}</NowThumb2029>;
  return model.previewKind === "video" && (model.thumb || model.logo)
    ? <span className="h29-live-video">{thumb}<i aria-hidden="true">▶</i></span> : thumb;
}

// timeMode (date rule, Doc37 8.11.2026): "relative" ("לפני X") on the main Home only; every other surface shows the bilingual date.
export function HomeUpdateItem({ model, updates, onOpenNow, lead = false, timeMode = "bilingual", media = null }) {
  const body = <>
    <HomeNowThumb model={model} media={media} />
    <span className="rc29-rt"><strong>{model.row?.isNew ? <span className="r29-badge is-new rc29-new-badge">חדש</span> : model.updated ? <span className="r29-badge is-updated rc29-new-badge">עודכן</span> : null}{model.title}</strong>
      <small className="h29-live-meta"><b>{model.typeLabel}</b>{model.byline.length ? ` · ${model.byline.join(" · ")}` : ""}{model.at && Number.isFinite(new Date(model.at).getTime()) ? <> · <time dateTime={new Date(model.at).toISOString()}>{recordTimeLabel(model.at, timeMode)}</time></> : null}</small></span>
  </>;
  // ZURIEL 25.11.2026: the Home is brown and gold; every row's edge is the one gold hue (the source's own hue stays in "עכשיו" and elsewhere), so the list is not multi-coloured.
  return <li className={`h29-live-item rc29-row${lead ? " is-lead" : ""}`} data-tone="gold" data-home-update-item={model.id}>
    {model.href?.startsWith("/") ? <Link className="r29-card" to={model.href} onClick={() => updates.see?.(model.row)}>{body}</Link> : model.href ? <a className="r29-card" href={model.href} onClick={() => updates.see?.(model.row)}>{body}</a>
      : onOpenNow ? <button type="button" className="h29-live-open r29-card" onClick={onOpenNow} data-home-update-opens-now="true">{body}</button> : <div className="r29-card">{body}</div>}
  </li>;
}
