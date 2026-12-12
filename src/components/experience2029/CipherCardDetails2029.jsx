import React, { useEffect, useRef, useState } from "react";
import { thumb } from "../../lib/img.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { cipherMediaPreview, deferredCipherKey, readDeferredCipherImage } from "./elsCipherMedia2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import "./cipherCardDetails2029.css";

export function CipherCardImage2029({ row, width, className, fallbackText }) {
  const [failed, setFailed] = useState([]);
  const frame = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const key = deferredCipherKey(row);
  useEffect(() => {
    if (!key) return;
    let active = true;
    const load = () => readDeferredCipherImage(key).then(src => {
      if (active) setLoaded({ key, src });
    }).catch(() => { if (active) setLoaded({ key, src: null }); });
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
      if (active && entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }) : null;
    if (observer) observer.observe(frame.current);
    else load();
    return () => { active = false; observer?.disconnect(); };
  }, [key]);
  const sources = [key && loaded?.key === key ? loaded.src : null, cipherMediaPreview(row, width)];
  if (row.visibility === "public") {
    // Cards fetch a bounded rendition. The full saved matrix belongs to its opening.
    sources.push(thumb(row.saved_shape || row.positions?.shapeUrl, width), thumb(row.image_url, width));
  }
  const source = key && loaded?.key !== key ? null : sources.find(url => url && !failed.includes(url));
  return <div ref={frame} className={`cipher-card-art ${className}`}>
    {source ? <img src={source} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
      onError={() => setFailed(previous => [...previous, source])} />
      : <span className="cipher-card-art-placeholder" aria-hidden="true">
        <NavigationIcon2029 name="els" />{fallbackText ? <span>{fallbackText}</span> : null}
      </span>}
  </div>;
}

export function CipherCardTitle2029({ as: Title, children }) {
  return <Title className="cipher-card-title">{children}</Title>;
}

export function CipherCardDate2029({ value, label, activityKind }) {
  const date = formatFullContentCardDate(value);
  if (!date) return null;
  return <time className="cipher-card-date" dateTime={date.dateTime} data-activity-kind={activityKind}>
    {label ? <span className="cipher-card-date-label">{label}</span> : null}
    <span lang="he">{date.hebrew}</span>
    <bdi dir="ltr">{date.gregorian}</bdi>
  </time>;
}
