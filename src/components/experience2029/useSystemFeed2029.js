// One watcher of the EXISTING world discovery stream for the whole frame (panel, phone chip). Visibility-bound polling
// is owned by watchWorldDiscoveryStream. Tiers (Gold/Diamond) are read lazily for the first three convergences.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// The feed's row helpers (systemFeed2029.js) and the Gold/Diamond tier readers load with the feed's own data instead of with the
// System Frame every page downloads (shell weight 3/8, SHELL_WEIGHT_REDUCTION_20261118). Every path that delivers feed data (the
// stream, the featured Post, the Now details) waits for the helpers first, so rows exist exactly when they did before; with no data
// the helpers return empty lists, which is also what the hook returns while they load.
let systemFeedHelpers2029 = null;
let systemFeedHelpersLoad2029 = null;
const loadSystemFeedHelpers2029 = () => systemFeedHelpers2029 ? Promise.resolve(systemFeedHelpers2029)
  : (systemFeedHelpersLoad2029 ||= import("../../lib/systemFeed2029.js")
    .then((module) => (systemFeedHelpers2029 = module))
    .catch((error) => { systemFeedHelpersLoad2029 = null; throw error; }));
// The series-latest seen key lives with the publications model (nowPublications2029.js), which the publications window and the Home strip
// already load. A static import here would put that whole model into the System Frame every page pays for (shell budget, 16.11.2026: +20 KB
// gzip), so it is read when a row is entered.
let seriesLatestSeenKeyOf = null;
const loadSeriesLatestSeenKey = () => seriesLatestSeenKeyOf ? Promise.resolve(seriesLatestSeenKeyOf)
  : import("../../lib/nowPublications2029.js").then((module) => (seriesLatestSeenKeyOf = module.seriesLatestSeenKey));
import { readSeen, markSeen } from "../../lib/homeMotion2029.js";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";

// `homeStrip`: the shared site list requests bounded gallery/series details. Channel threads and their refresh belong to an open Now panel.
const DETAILS_FRESH_MS = 60 * 1000;
// `afterContent`: readable content first (ZURIEL 16.11.2026). Away from the Home, where the feed is not the page's content, the frame's two
// background reads (the public stream and the featured Post) start once the page's readable content is on screen (afterReadableContent2029);
// opening Now starts them at once. Once started they keep running across navigation, as before.
export function useSystemFeed2029({ enabled: frameEnabled = true, nowOpen = false, homeStrip = false, afterContent = false } = {}) {
  const [contentShown, setContentShown] = useState(false);
  const waiting = frameEnabled && afterContent && !contentShown && !nowOpen;
  useEffect(() => {
    if (!waiting) return undefined;
    return afterReadableContent2029(window.location.pathname, () => setContentShown(true));
  }, [waiting]);
  const enabled = frameEnabled && !waiting;
  const [state, setState] = useState({ loading: true, items: [], error: false, unavailableSources: [], groupArrivals: null });
  const [seen, setSeen] = useState(readSeen);
  const [strongIds, setStrongIds] = useState({});
  const asked = useRef(new Set());
  const nowActive = useRef(false);
  nowActive.current = enabled && nowOpen;
  const detailsWanted = useRef(false);
  detailsWanted.current = enabled && (nowOpen || homeStrip);
  const nowEpoch = useRef(0), nowController = useRef(null), nowPending = useRef(false), streamResults = useRef(0);
  const [nowSources, setNowSources] = useState({ requested: false, loading: false, items: [], sourceStates: [], error: false });
  const detailsAt = useRef(0), detailsFromHome = useRef(false), detailsWereFull = useRef(false);
  // `force` (retry buttons, poll refresh while Now is open) always re-reads. The ONLY reuse: the first time Now opens after the Home strip
  // loaded the details less than a minute ago (one read instead of two); closing and reopening Now re-reads exactly as before.
  const loadNowDetails = useCallback((force, requested = false) => {
    if ((!detailsWanted.current && !requested) || nowPending.current) return;
    const full = nowActive.current;
    if (!force && detailsFromHome.current && (detailsWereFull.current || !full) && Date.now() - detailsAt.current < DETAILS_FRESH_MS) return;
    detailsFromHome.current = !nowActive.current;
    nowPending.current = true;
    const epoch = ++nowEpoch.current;nowController.current?.abort();
    const controller = new AbortController();nowController.current = controller;
    setNowSources(current => ({ ...current, requested: true, loading: true, error: false }));
    Promise.all([import("../../lib/research/systemFeedPublicSources2029.js"), loadSystemFeedHelpers2029()])
      .then(([{ fetchSystemFeedPublicSources2029 }]) => {
        // Closing while the chunk is still loading must not start a detached read.
        if (epoch !== nowEpoch.current || (!detailsWanted.current && !requested) || controller.signal.aborted) { controller.abort(); return null; }
        return fetchSystemFeedPublicSources2029({ signal: controller.signal, siteUpdatesOnly: !full });
      })
      .then(result => { if (epoch === nowEpoch.current && !controller.signal.aborted) { detailsAt.current = Date.now(); detailsWereFull.current = full; setNowSources({ ...result, requested: true, loading: false, error: false }); } })
      .catch(() => { if (epoch === nowEpoch.current && !controller.signal.aborted) setNowSources({ requested: true, items: [], sourceStates: [], loading: false, error: true }); })
      .finally(() => { if (epoch === nowEpoch.current) nowPending.current = false; });
  }, []);
  // Closing Now consumes the Home-loaded details: a later reopen re-reads exactly as before.
  useEffect(() => { if (!nowOpen) return undefined; return () => { detailsFromHome.current = false; }; }, [nowOpen]);
  const refreshNowDetails = useCallback(() => loadNowDetails(true), [loadNowDetails]);
  const requestNowDetails = useCallback(() => loadNowDetails(false, true), [loadNowDetails]);
  useEffect(() => {
    if (enabled && (nowOpen || homeStrip)) loadNowDetails(false);
    else setNowSources(current => current.loading ? { ...current, loading: false } : current);
    return () => {
      nowEpoch.current += 1;
      nowController.current?.abort();
      nowPending.current = false;
    };
  }, [enabled, nowOpen, homeStrip, loadNowDetails]);


  useEffect(() => {
    if (!enabled) return undefined;
    let live = true; let stop;
    Promise.all([import("../../lib/research/worldDiscoveryStream.js"), loadSystemFeedHelpers2029()]).then(([{ watchWorldDiscoveryStream }]) => {
      if (!live) return;
      stop = watchWorldDiscoveryStream({
        limit: 40, includeResearch: false,
        onResult: (result) => {
          if (!live) return;
          // Share the public stream's availability with BOTH the desktop left rail and
          // the mobile Now sheet. One subscription, no second reader or private payload.
          if (streamResults.current++ > 0 && nowActive.current) refreshNowDetails();
          setState({
            loading: false,
            items: Array.isArray(result?.items) ? result.items : [],
            error: false,
            unavailableSources: Array.isArray(result?.unavailableSources) ? result.unavailableSources : [],
            groupArrivals: result?.groupArrivals || null,
          });
        },
        onError: () => { if (live) setState((current) => ({ ...current, loading: false, error: current.items.length === 0 })); },
      });
    }).catch(() => { if (live) setState({ loading: false, items: [], error: true }); });
    return () => { live = false; stop?.(); };
  }, [enabled, refreshNowDetails]);

  useEffect(() => {
    if (!nowOpen) return;
    const pending = state.items.filter((item) => item.kind === "convergence").slice(0, 3).filter((item) => !asked.current.has(item.id));
    if (!pending.length) return;
    // the tier readers load only when a convergence row is there to rate
    Promise.all([import("../../lib/ratings2029.js"), import("../../lib/research/numberTierSignals.js")])
      .then(([{ tierLookupNumbers }, { fetchNumberTierSignals }]) => pending.forEach((item) => {
        if (asked.current.has(item.id)) return;
        asked.current.add(item.id);
        const numbers = tierLookupNumbers(item.numbers, item.numbers);
        if (!numbers.length) return;
        fetchNumberTierSignals(numbers).then((tiers) => {
          if (tiers?.loaded) setStrongIds((current) => ({ ...current, [item.id]: (tiers.diamond || 0) > 0 || (tiers.gold || 0) > 0 }));
        });
      }))
      .catch(() => {});
  }, [state.items, nowOpen]);

  // The featured Post's whole message (ZURIEL 8.11.2026) is ONE more item of this same feed: identity `post:<id>`, listed first so it is the
  // single enriched row even if the stream also carries that Post. Read once (shared with Home); nothing here reads anything else.
  const [featuredItem, setFeaturedItem] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    Promise.all([import("../../lib/research/homeFeaturedPost2029.js"), import("../../lib/research/worldDiscoveryStream.js"), loadSystemFeedHelpers2029()])
      .then(([featured, stream]) => featured.getFeaturedPostRow2029().then(row => featured.featuredFeedItem(row, stream.postRowToWorldUpdate)))
      .then(item => { if (live) setFeaturedItem(item); }).catch(() => { if (live) setFeaturedItem(null); });
    return () => { live = false; };
  }, [enabled]);
  const feed = systemFeedHelpers2029;
  const items = useMemo(() => feed ? feed.mergeSystemFeedItems(featuredItem ? [featuredItem] : [], feed.mergeNowDiscussionItems(state.items, nowSources.items)) : [], [feed, featuredItem, state.items, nowSources.items]);
  const rows = useMemo(() => feed ? feed.feedRows(items, { seen, strongIds }) : [], [feed, items, seen, strongIds]);
  const expandedRows = useMemo(() => !feed ? [] : feed.feedRows(items, { seen, strongIds, limit: 160,
    caps: { group: 40, post: 40, convergence: 40, finding: 12, gallery: 10,
      ...Object.fromEntries(nowSources.items.filter(item => item.channel).map(item => [`channel:${item.channel}`, 12])) },
  }), [feed, items, seen, strongIds, nowSources.items]);
  const newCount = rows.filter((row) => row.isNew).length;
  const newest = rows.filter((row) => row.isNew).map((row) => row.at).filter(Boolean).sort().reverse()[0] || null;
  const see = useCallback((row) => {
    // a row exists only once the helpers are loaded
    const key = systemFeedHelpers2029?.feedSeenKey(row.item);
    if (key) setSeen((current) => (current[key] ? current : markSeen(key, current)));
    // entering the row also settles the series-latest dot (per Post and per registered update); the existing per-browser seen state, nothing new
    if (row?.id) loadSeriesLatestSeenKey().then((keyOf) => setSeen((current) => (current[keyOf(row.id)] ? current : markSeen(keyOf(row.id), current)))).catch(() => {});
  }, []);
  // the Post page marks the same key when it is entered directly (event below), and the hook re-reads the store when Now opens
  useEffect(() => { if (nowOpen) setSeen(readSeen()); }, [nowOpen]);
  // The Home strip waits for the details read it asked for (settled = loaded or failed), so it never flashes empty between stages.
  const detailsPending = enabled && homeStrip && !nowOpen && (!nowSources.requested || nowSources.loading);
  return useMemo(() => ({ ...state, items, rows, expandedRows, nowSources, detailsPending, requestNowDetails, refreshNowDetails, newCount, newest, see, seen }),
    [state, items, rows, expandedRows, nowSources, detailsPending, requestNowDetails, refreshNowDetails, newCount, newest, see, seen]);
}
