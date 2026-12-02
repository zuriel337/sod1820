import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { thumb } from "../../lib/img.js";
import { savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import { CIPHER_ACTIVITY_LABELS, cipherSourceLabel, fetchPublicLibrary2029 } from "../../lib/research/publicLibraryContinuity2029.js";
import { cipherMediaPreview } from "./elsCipherMedia2029.js";
import { homeCipherSplit } from "../../lib/homeCipherWindow2029.js";
import { readLatestCiphersShared2029 } from "../../lib/latestCiphersShared2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import "./latestCipherRow2029.css";

const activityPreview = import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true";
const unifiedWorkspace = activityPreview || import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true";

function CipherThumbnail({ item, compact }) {
  const [failed, setFailed] = useState([]);
  const width = compact ? 240 : 540;
  const review = unifiedWorkspace ? cipherMediaPreview({ id: item.id, visibility: "public", status: "published", saved_shape: item.matrixImage, image_url: item.image }, width) : null;
  const sources = [review, ...[item.matrixImage, item.image].flatMap(url => url ? [thumb(url, width), url] : [])].filter(Boolean);
  const source = sources.find(url => !failed.includes(url));
  if (!source) return <span className="cipher-latest-placeholder" aria-label="תמונת מטריצה אינה זמינה">
    <NavigationIcon2029 name="els" />
  </span>;
  return <img src={source} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onError={() => setFailed(previous => [...previous, source])} />;
}

// `exclude` (the Home only, ZURIEL 2.12.2026): the shelf continues AFTER the three ciphers of the Home's rolling window (and after anything shown in "עדכונים אחרונים"), from the one shared
// read, so no cipher is shown twice on the Home. Without it (the cipher library and everywhere else) the row reads its own six newest exactly as before.
export default function LatestCipherRow2029({ compact = false, revision = 0, workspaceHref, workspaceMode, onOpen, exclude = null }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { pathname, search, hash } = useLocation();
  const excludeKey = exclude ? exclude.map(value => value?.id).join("|") : null;
  const excludeRef = useRef(exclude);
  excludeRef.current = exclude;
  useEffect(() => {
    let request;
    const refresh = () => {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      setFailed(false);
      (excludeRef.current ? readLatestCiphersShared2029().then(all => ({ items: homeCipherSplit(all, excludeRef.current).rest.slice(0, 6) }))
        : fetchPublicLibrary2029({ kind: "codes", collection: "latest", limit: 6, signal: controller.signal })).then(result => {
        if (!controller.signal.aborted) setItems(result.items);
      }).catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    };
    const refreshOnReturn = () => { if (document.visibilityState === "visible") refresh(); };
    refresh();
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => {
      document.removeEventListener("visibilitychange", refreshOnReturn);
      request?.abort();
    };
  }, [attempt, revision, excludeKey]);
  if (!items?.length) {
    if (failed) return <p role="status">הצפנים האחרונים לא נטענו.{" "}
      <button type="button" className="sod29-action" onClick={() => setAttempt(value => value + 1)}>נסו שוב</button>
    </p>;
    return <p role="status">{items ? "אין צפנים חדשים להצגה." : "טוען את הצפנים האחרונים…"}</p>;
  }
  return <ul className={`cipher-latest-list${compact ? " is-compact" : ""}`}>
    {items.map(item => {
      const dated = item.activity?.date || item.createdAt;
      const date = dated && new Date(dated);
      const dateLabel = item.activity ? CIPHER_ACTIVITY_LABELS[item.activity.kind] : "נוצר";
      const source = cipherSourceLabel(item.authorType);
      return <li key={item.id} data-public-source-ref={item.sourceRef}>
        <Link className="cipher-latest-card" to={workspaceHref ? workspaceHref(item, workspaceMode) : unifiedWorkspace ? savedMatrixWorkspaceHref(item, "classic") : item.href}
          onClick={onOpen ? event => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); onOpen(item); }
          } : undefined}
          state={pathname === "/codes" ? { publicLibraryReturn: pathname + search + hash } : undefined}>
          <div className="cipher-latest-image"><CipherThumbnail item={item} compact={compact} /></div>
          <strong>{item.title}</strong>
          {!compact ? <span className="cipher-latest-meta">
            {item.skip != null ? <span>דילוג <bdi>{item.skip}</bdi></span> : null}
            {item.primaryAnchor != null && item.primaryAnchor !== item.skip ? <span>עוגן <bdi>{item.primaryAnchor}</bdi></span> : null}
            {item.quality ? <span aria-label={`איכות שמורה ${item.quality.stars} מתוך 5`}>★ <bdi>{item.quality.stars}/5</bdi></span> : null}
          </span> : null}
          <span className="cipher-latest-meta">
            {date && Number.isFinite(date.getTime()) ? <span className="cipher-latest-date" data-activity-kind={item.activity?.kind || "added"}>
              {dateLabel ? <span>{dateLabel}</span> : null}<time dateTime={dated}>{recordTimeLabel(dated, "relative")}</time>
            </span> : null}
            {source ? <span>{source}</span> : null}
          </span>
        </Link>
      </li>;
    })}
  </ul>;
}
