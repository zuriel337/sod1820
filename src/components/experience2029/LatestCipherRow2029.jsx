import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { thumb } from "../../lib/img.js";
import { savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import { cipherSourceLabel, fetchPublicLibrary2029 } from "../../lib/research/publicLibraryContinuity2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";

const dateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jerusalem" });

function CipherThumbnail({ item }) {
  const [failed, setFailed] = useState([]);
  const sources = [item.matrixImage, item.image].flatMap(url => url ? [thumb(url, 540), url] : []);
  const source = sources.find(url => !failed.includes(url));
  if (!source) return <span className="cipher-latest-placeholder" aria-label="תמונת מטריצה אינה זמינה">
    <NavigationIcon2029 name="els" />
  </span>;
  return <img src={source} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onError={() => setFailed(previous => [...previous, source])} />;
}

export default function LatestCipherRow2029() {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    let request;
    const refresh = () => {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      setFailed(false);
      fetchPublicLibrary2029({ kind: "codes", collection: "latest", limit: 6, signal: controller.signal }).then(result => {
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
  }, [attempt]);
  if (!items?.length) {
    if (failed) return <p role="status">הצפנים האחרונים לא נטענו.{" "}
      <button type="button" className="sod29-action" onClick={() => setAttempt(value => value + 1)}>נסו שוב</button>
    </p>;
    return <p role="status">{items ? "אין צפנים חדשים להצגה." : "טוען את הצפנים האחרונים…"}</p>;
  }
  return <ul className="cipher-latest-list">
    {items.map(item => {
      const date = item.createdAt && new Date(item.createdAt);
      const source = cipherSourceLabel(item.authorType);
      return <li key={item.id}>
        <Link className="cipher-latest-card" to={import.meta.env.VITE_ELS_MATRIX_FIRST_REVIEW === "true" ? savedMatrixWorkspaceHref(item, "classic") : item.href}
          state={pathname === "/codes" ? { publicLibraryReturn: pathname + search + hash } : undefined}>
          <div className="cipher-latest-image"><CipherThumbnail item={item} /></div>
          <strong>{item.title}</strong>
          <span className="cipher-latest-meta">
            {item.skip != null ? <span>דילוג <bdi>{item.skip}</bdi></span> : null}
            {item.primaryAnchor != null && item.primaryAnchor !== item.skip ? <span>עוגן <bdi>{item.primaryAnchor}</bdi></span> : null}
            {item.quality ? <span aria-label={`איכות שמורה ${item.quality.stars} מתוך 5`}>★ <bdi>{item.quality.stars}/5</bdi></span> : null}
          </span>
          <span className="cipher-latest-meta">
            {date && Number.isFinite(date.getTime()) ? <time dateTime={item.createdAt}>{dateFormat.format(date)}</time> : null}
            {source ? <span>{source}</span> : null}
          </span>
        </Link>
      </li>;
    })}
  </ul>;
}
