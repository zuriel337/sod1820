import { useLocation, useNavigate } from "react-router-dom";
import { communityMessageShareUrl } from "../../lib/community/communityMessageShare.js";
import React, { useLayoutEffect, useEffect, useRef, useState } from "react";
import { fetchCommunityMessagePath, fetchPublicAuthorActivityPage, fetchCommunityAuthorSummary, VERIFIED_ARCHIVE_PROFILES, resolveCommunityAuthorIdentity } from "../../lib/community/communityArchive.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { PublicCommunityActivity2029 } from "../community2029/CommunityLive2029.jsx";
import { validCommunityAuthorKey, communityPersonHref } from "../../lib/community/communityPersonNavigation.js";
import "../../pages/community2029.css";

// This is only a connection to the existing community author reader/view.
// Source catalogue publications are never converted into community messages.
export default function ContributorCommunityActivity2029({ authorKey, portrait, enabled = true, filter = "all", sort = "newest", initial = null, onReply }) {
  const location = useLocation();
  const navigate = useNavigate();
  const scope = JSON.stringify([location.key, authorKey, filter, sort]);
  const [opening, setOpening] = useState(null);
  const busy = useRef(false);
  const [unavailable, setUnavailable] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: null, loading: true, rows: [], offset: 0 });
  const [summary, setSummary] = useState({ key: null });
  const pending = useRef(false);
  const retainAfterMutation = useRef(false);
  const valid = validCommunityAuthorKey(authorKey);
  const requestKey = `${authorKey || ""}:${enabled}:${filter}:${sort}:${attempt}`;
  const request = useRef(requestKey); request.current = requestKey;
  useEffect(() => {
    if (!enabled || !valid) return;
    let alive = true; pending.current = false;
    if (attempt === 0 && sort === "newest" && initial?.authorKey === authorKey && initial.filter === filter) {
      const page = initial.page;
      setState({ key: authorKey, loading: false, rows: page.rows, count: page.count, offset: page.nextOffset, lastPageSize: page.rows.length });
      setSummary({ key: authorKey, ...initial.summary });
      return () => { alive = false; };
    }
    const retain = retainAfterMutation.current; retainAfterMutation.current = false;
    setState(previous => retain && previous.key === authorKey ? { ...previous, loading: true, error: false } : { key: authorKey, loading: true, rows: [], offset: 0 });
    const client = getPublicResearchClient();
    const identityRead = resolveCommunityAuthorIdentity(authorKey, client);
    fetchPublicAuthorActivityPage(authorKey, { limit: 20, filter, sort, client, identityRead }).then(page => {
      if (alive) setState({ key: authorKey, loading: false, rows: page.rows, count: page.count, offset: page.nextOffset, lastPageSize: page.rows.length });
    }).catch(() => { if (alive) setState({ key: authorKey, loading: false, rows: [], offset: 0, error: true }); });
    fetchCommunityAuthorSummary(authorKey, { client, identityRead }).then(value => { if (alive) setSummary({ key: authorKey, ...value }); })
      .catch(() => { if (alive) setSummary({ key: authorKey }); });
    return () => { alive = false; };
  }, [authorKey, enabled, valid, filter, sort, initial, attempt]);
  // Keep only a public anchor and depth on this browser history entry.
  // Always re-read the pages under current permissions on POP and reload.
  const restored = useRef(null);
  const saved = typeof window !== "undefined" ? window.history?.state?.communityActivity : null;
  const resume = saved?.scope === scope && Number.isSafeInteger(saved.offset) && saved.offset > 0 ? saved : null;
  const listEntry = useRef(null);
  useEffect(() => {
    if (location.hash !== "#messages" || resume || listEntry.current === scope ||
        state.key !== authorKey || !state.rows.length) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("messages")?.scrollIntoView({ block: "start", behavior: "instant" });
      listEntry.current = scope;
    });
    return () => cancelAnimationFrame(frame);
  }, [location.hash, scope, state, authorKey]);
  useEffect(() => {
    if (!resume || restored.current === scope || state.loading || state.loadingMore || state.error || state.key !== authorKey) return;
    if (state.offset < resume.offset && state.lastPageSize && (state.count == null || state.offset < state.count)) {
      loadMore();
      return;
    }
    const target = document.getElementById("message-" + resume.id);
    if (!target || !target.closest(".sod29-community-profile")) return;
    const frame = requestAnimationFrame(() => {
      target.scrollIntoView({ block: "center", behavior: "instant" });
      restored.current = scope;
    });
    return () => cancelAnimationFrame(frame);
  }, [scope, state, resume, authorKey]);
  useLayoutEffect(() => () => { busy.current = false; }, [scope]);
  async function openMessage(row) {
    if (busy.current || pending.current) return;
    const key = request.current;
    busy.current = true;
    setOpening(row.id); setUnavailable(null);
    try {
      const path = await fetchCommunityMessagePath(row.id);
      if (!busy.current || request.current !== key) return;
      const href = communityMessageShareUrl(window.location.href, path);
      if (!href) throw new Error("unavailable");
      const url = new URL(href);
      window.history.replaceState({ ...window.history.state,
        communityActivity: { scope, offset: state.offset, id: row.id } }, "");
      navigate(url.pathname + url.search);
    } catch {
      if (busy.current && request.current === key) setUnavailable(row.id);
    } finally {
      busy.current = false;
      setOpening(null);
    }
  }
  function renderHistoryAction(row) {
    if (row.isDeleted || !["community_2029", "openweb"].includes(row.origin)) return null;
    return <><button type="button" className="sod29-community-secondary" data-open-thread={row.id}
      disabled={Boolean(opening || state.loadingMore)} onClick={() => openMessage(row)}>
      {opening === row.id ? "פותח…" : row.parentId ? "לתגובה בשרשור" : "לשרשור"}</button>
      {unavailable === row.id && <span role="alert">לא ניתן לפתוח את השיחה. אפשר לנסות שוב.</span>}</>;
  }
  async function loadMore() {
    if (pending.current || state.key !== authorKey || (state.count == null ? state.lastPageSize < 20 : state.offset >= state.count)) return;
    const key = request.current;
    pending.current = true;
    setState(value => ({ ...value, loadingMore: true, error: false }));
    try {
      const page = await fetchPublicAuthorActivityPage(authorKey, { offset: state.offset, limit: 20, filter, sort, client: getPublicResearchClient() });
      if (key === request.current) setState(value => ({ ...value, rows: [...new Map([...value.rows, ...page.rows].map(row => [row.id, row])).values()], count: page.count, offset: page.nextOffset, lastPageSize: page.rows.length, loadingMore: false }));
    } catch { if (key === request.current) setState(value => ({ ...value, loadingMore: false, error: true })); }
    finally { if (key === request.current) pending.current = false; }
  }
  if (!enabled) return null;
  const data = state.key === authorKey ? state : { loading: true, rows: [] };
  const detail = summary.key === authorKey ? summary : {};
  const baseline = VERIFIED_ARCHIVE_PROFILES[authorKey];
  const fullHref = valid && !initial ? communityPersonHref(authorKey) : null;
  return <PublicCommunityActivity2029 portrait={portrait} renderHistoryAction={renderHistoryAction} rows={data.rows} count={data.count} loading={valid && data.loading} error={!valid || data.error ? "לא הצלחנו לטעון את פעילות הכותב בקהילה." : ""}
    onMessagesChanged={() => { retainAfterMutation.current = true; setAttempt(value => value + 1); }}
    onRetry={() => setAttempt(value => value + 1)} hasMore={data.count == null ? data.lastPageSize === 20 : data.offset < data.count} onLoadMore={loadMore} loadingMore={data.loadingMore}
    fullHref={fullHref} firstAt={detail.firstAt} likesTotal={detail.archiveLikes ?? (baseline?.isPrivate === false ? baseline.likes : null)}
    likesSource={detail.archiveLikes != null ? "public_community_author_summary" : "verified_archive_profile_baseline"}
    itemLabel={filter === "chat" ? "הודעות" : "פריטי פעילות"} onReply={onReply} />;
}
