import { WorldBranchTrail } from "./WorldBranchTrail2029.jsx";
import { messageTarget } from "../../lib/research/worldReaderActions2029.js";
import WorldResearchActions2029 from "./WorldResearchActions2029.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { supabase } from "../../lib/supabase.js";
import { useReturnPlace } from "../../lib/returnPlace2029.js";
import { wasReturnedEntry } from "../../lib/historyEntryMemory2029.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { exactSourceGapLabels, worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";
import { readWorldExactSources } from "../../lib/research/worldExactSourceReader2029.js";
import { saveWorldOrbitReading, worldOrbitSourcePoint } from "../../lib/research/worldOrbitReading2029.js";
import { WorldExactReturn2029 } from "./WorldExactReturn2029.jsx";
import WorldZviSourceFindings2029 from "./WorldZviSourceFindings2029.jsx";

const PAGE_SIZE = 8;

function useExactSources(refs, admin) {
  const key = refs.join("|");
  const [state, setState] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const seen = useRef({ admin, attempt, rows: new Map() });
  useEffect(() => {
    let active = true;
    const requested = key ? key.split("|") : [];
    if (seen.current.admin !== admin || seen.current.attempt !== attempt) seen.current = { admin, attempt, rows: new Map() };
    const cached = seen.current.rows;
    const missing = requested.filter((ref) => !cached.has(ref) || Date.now() - cached.get(ref).at > 30000);
    readWorldExactSources(missing, { adminClient: admin ? supabase : null })
      .then((rows) => {
        if (!active) return;
        rows.forEach((data, ref) => cached.set(ref, { data, at: Date.now() }));
        setState({ key, admin, rows: new Map(requested.filter((ref) => cached.has(ref)).map((ref) => [ref, cached.get(ref).data])) });
      })
      .catch(() => {
        if (active) setState({ key, admin, rows: new Map(requested.map((ref) => [ref, { state: "read_failed" }])) });
      });
    return () => { active = false; };
  }, [key, admin, attempt]);
  return [state?.key === key && state.admin === admin ? state.rows : null, () => { setState(null); setAttempt((value) => value + 1); }];
}

function WorldExactSourcePage2029() {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const params = new URLSearchParams(location.search);
  const ref = params.get("sourceRef");
  const href = worldExactSourceHref(ref);
  const [records, retry] = useExactSources(href ? [ref] : [], isAdmin);
  const result = records?.get(ref);
  const source = result?.source;
  const media = source?.media;
  const returnTo = params.get("returnTo") || location.state?.returnTo;
  const resumeOffset = location.state?.worldOrbitReadingOffset;
  useReturnPlace({ entryKey: location.key, ready: !href || Boolean(records) });

  useEffect(() => {
    if (!result) return;
    const anchor = document.getElementById(location.hash.slice(1));
    if (!wasReturnedEntry()) anchor?.scrollIntoView({ block: "start" });
    if (!anchor || !source || result.state !== "ready") return;
    const point = worldOrbitSourcePoint(ref, returnTo, resumeOffset);
    if (!point) return;

    const readOffset = () => Math.max(0, Math.round(-anchor.getBoundingClientRect().top));
    if (point.offset && !wasReturnedEntry()) window.scrollBy({ top: anchor.getBoundingClientRect().top + point.offset, behavior: "instant" });
    let offset = readOffset();
    let timer;
    const save = () => {
      window.clearTimeout(timer);
      timer = undefined;
      saveWorldOrbitReading({ ...point, offset });
    };
    const track = () => {
      offset = readOffset();
      timer ??= window.setTimeout(save, 250);
    };
    save();
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("scroll", track);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [result, source, ref, returnTo, location.hash, resumeOffset]);

  return <section className="sod29-section" id={href?.split("#")[1]} tabIndex={-1}
    data-world-return-pending={href && !records ? true : undefined} data-world-return-anchor
    data-exact-source-state={result?.state || "loading"} data-world-reader-source={source?.ref} data-world-reader-href={source ? href : undefined}>
    <WorldBranchTrail branch="sources" />
    <header className="sod29-section-head"><h2>הודעת המקור</h2></header>
    <div className="sod29-actions">
      <WorldExactReturn2029 href={returnTo} />
      {source?.ref === ref && result?.state === "ready" ? <WorldResearchActions2029 target={messageTarget(ref, result)} /> : null}
      <Link className="sod29-action" to="/world?view=sources">מקורות בעולם</Link>
    </div>
    {!href ? <p role="status">מזהה המקור אינו תקין.</p> : !records ? <p role="status">פותח את ההודעה לפי המזהה שלה…</p> : null}
    {source ? <>
      <p className="ws29-credit">{[source.attribution, source.createdAt && bilingualDateLabel(source.createdAt)].filter(Boolean).join(" · ")}</p>
      {source.text ? <p className="ws29-original" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{source.text}</p> : null}
      {media?.kind === "image" ? <img src={media.href} alt="תמונה מהודעת המקור" loading="lazy" style={{ maxWidth: "100%" }} /> : null}
      {media?.kind === "video" ? <video src={media.href} controls playsInline preload="none" style={{ maxWidth: "100%" }} /> : null}
      {media?.kind === "audio" ? <audio src={media.href} controls preload="none" /> : null}
      {media?.kind === "file" || media?.kind === "caption" ? <a href={media.href}>פתח את הקובץ מהודעת המקור</a> : null}
      {source.href ? <p><a href={source.href}>הקישור שבהודעת המקור</a></p> : null}
      {source.mediaUnavailable && result.state === "ready" ? <p>{exactSourceGapLabels.media_unavailable}</p> : null}
      {result.state === "ready" ? <WorldZviSourceFindings2029 sourceRef={ref} scope="all"
        autoOpen={import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true"} returnTo={location.pathname + location.search + location.hash} /> : null}
    </> : null}
    {result && result.state !== "ready" ? <p role="status">{exactSourceGapLabels[result.state]}
      {result.state === "read_failed" ? <> · <button type="button" onClick={retry}>נסה שוב</button></> : null}</p> : null}
    {isAdmin && result ? <p><small>מזהה שנבדק לפי הרשאות הקריאה</small> <code dir="ltr">{ref}</code></p> : null}
  </section>;
}

export default function WorldExactSources2029({ exact = false, ...props }) {
  return exact ? <WorldExactSourcePage2029 /> : <AnchoredSources {...props} />;
}

function AnchoredSources({ rows, labelForRow, backHref }) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const [limit, setLimit] = useState(() => {
    const index = rows.findIndex((row) => worldExactSourceHref(row.ref)?.split("#")[1] === location.hash.slice(7));
    return index < 0 ? PAGE_SIZE : Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE;
  });
  const visible = rows.slice(0, limit);
  const [records, retry] = useExactSources(visible.filter((row) => typeof row.ref === "string").map((row) => row.ref), isAdmin);
  useEffect(() => {
    if (!records || wasReturnedEntry() || !location.hash.startsWith("#world-source-occurrence-")) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [location.hash, records]);

  return <>
    <div className="sod29-list">{visible.map((row, index) => {
      const exact = worldExactSourceHref(row.ref);
      const anchor = exact ? `world-${exact.split("#")[1]}` : undefined;
      const result = records?.get(row.ref);
      const source = result?.source;
      const gap = result?.state || (records && !exact && row.type !== "verse" && !row.href ? "unsupported_reference" : null);
      return <article id={anchor} key={row.ref || index} className="sod29-row sod29-world-source-row" data-source-state={gap || "loading"}>
        <div>
          <strong>{source?.attribution || labelForRow(row)}</strong>
          {source?.createdAt ? <small>{bilingualDateLabel(source.createdAt)}</small> : null}
          {source?.text ? <p className="sod29-muted" data-source-excerpt>{source.text.length > 160 ? source.text.slice(0, 160) + "…" : source.text}</p> : null}
          {!records && row.ref && row.type !== "verse" ? <small role="status">בודק את המקור…</small> : null}
          {gap && gap !== "ready" ? <small>{exactSourceGapLabels[gap]}</small> : null}
          {isAdmin && gap && gap !== "ready" && row.ref ? <small><code dir="ltr">{row.ref}</code></small> : null}
        </div>
        {exact ? <Link className="sod29-action" to={exact} state={{ returnTo: `${backHref}#${anchor}` }}>פתח את הודעת המקור</Link>
          : source?.destination || row.href ? <a className="sod29-action" href={source?.destination || row.href} target="_blank" rel="noreferrer">פתח מקור ↗</a> : null}
      </article>;
    })}</div>
    {[...(records?.values() || [])].some((row) => row.state === "read_failed") ? <button type="button" className="sod29-action" onClick={retry}>נסה שוב לקרוא מקורות</button> : null}
    {rows.length > limit ? <button type="button" className="sod29-action" onClick={() => setLimit((value) => value + PAGE_SIZE)}>עוד מקורות ({rows.length - limit})</button> : null}
  </>;
}
