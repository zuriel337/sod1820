// One watcher of the EXISTING world discovery stream for the whole frame (panel, phone chip). Visibility-bound polling
// is owned by watchWorldDiscoveryStream. Tiers (Gold/Diamond) are read lazily for the first three convergences.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// The feed's row helpers (systemFeed2029.js) and the Gold/Diamond tier readers load with the feed's own data instead of with the
// System Frame every page downloads (shell weight 3/8, SHELL_WEIGHT_REDUCTION_20261118). Every path that delivers feed data (the
// stream, the featured Post, the Now details) waits for the helpers first, so rows exist exactly when they did before; with no data
// the helpers return empty lists, which is also what the hook returns while they load.
let systemFeedHelpers2029 = null;
let projectDiscoveries;
let systemFeedHelpersLoad2029 = null;
// Reuse the same promise after success as well as during loading. Only failures need a retry.
const loadSystemFeedHelpers2029 = () => systemFeedHelpersLoad2029 ||= Promise.all([
  import("../../lib/systemFeed2029.js"), import("./discoveryScenes2029.js"),
]).then(([module, scenes]) => {
  projectDiscoveries = scenes.discoveryScenes2029;
  systemFeedHelpers2029 = module;
}).catch(error => { systemFeedHelpersLoad2029 = null; throw error; });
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
const EMPTY_SOURCES = { requested: false, loading: false, items: [], sourceStates: [], error: false };
// The frame remounts on route changes. Keep its one-minute, anonymous site
// result for this document only. Never share the Now panel or viewer state.
let publicSite;
function freshSite() {
  return publicSite && Date.now() - publicSite.at < DETAILS_FRESH_MS ? publicSite : null;
}
const stopLoading = current => current.loading ? { ...current, loading: false } : current;
// `afterContent`: readable content first (ZURIEL 16.11.2026). Away from the Home, where the feed is not the page's content, the frame's two
// background reads (the public stream and the featured Post) start once the page's readable content is on screen (afterReadableContent2029);
// opening Now starts them at once. Once started they keep running across navigation, as before.
export function useSystemFeed2029({ enabled: frameEnabled = true, nowOpen = false, homeStrip = false, discoveries = false, afterContent = false } = {}) {
  const [contentShown, setContentShown] = useState(false);
  const waiting = frameEnabled && afterContent && !contentShown && !nowOpen;
  useEffect(() => {
    if (!waiting) return undefined;
    return afterReadableContent2029(window.location.pathname, () => setContentShown(true));
  }, [waiting]);
  const enabled = frameEnabled && !waiting;
  // The compact Home strip lists public publications. Group arrivals are used by the open Now panel.
  const deferGroups = !afterContent && homeStrip;
  const includeGroups = useRef(true);
  includeGroups.current = !deferGroups || nowOpen;
  const discoveryActive = useRef(false);
  discoveryActive.current = discoveries;
  const refreshStream = useRef(null);
  useEffect(() => { if (deferGroups && nowOpen) refreshStream.current?.(); }, [deferGroups, nowOpen]);
  const [state, setState] = useState({ loading: true, items: [], error: false, unavailableSources: [], groupArrivals: null });
  const [seen, setSeen] = useState(readSeen);
  const [strongIds, setStrongIds] = useState({});
  const asked = useRef(new Set());
  const nowActive = useRef(false);
  nowActive.current = enabled && nowOpen;
  const streamResults = useRef(0);
  const [nowSources, setNowSources] = useState(EMPTY_SOURCES);
  const [siteUpdateSources, setSiteUpdateSources] = useState(() =>
    (frameEnabled && discoveries && freshSite()?.sources) || EMPTY_SOURCES);
  const detailRequests = useRef({ now: {}, site: {} });
  // One reader and one stream watcher. A bounded site read cannot settle, replace or cancel the panel's full read.
  const loadDetails = useCallback((scope) => {
    const request = detailRequests.current[scope];
    const siteUpdatesOnly = scope === "site";
    if (request.controller || (siteUpdatesOnly && Date.now() - (request.at ?? -Infinity) < DETAILS_FRESH_MS)) return;
    const setSources = siteUpdatesOnly ? setSiteUpdateSources : setNowSources;
    const cached = siteUpdatesOnly && freshSite();
    if (cached) {
      request.at = cached.at;
      setSources(cached.sources);
      return;
    }
    const controller = new AbortController();
    request.controller = controller;
    setSources(current => ({ ...current, requested: true, loading: true, error: false }));
    const { signal } = controller;
    const started = Date.now();
    // Fetch and load the row helpers concurrently. Only rendering depends on both.
    const helpers = loadSystemFeedHelpers2029();
    const read = import("../../lib/research/systemFeedPublicSources2029.js")
      .then(({ fetchSystemFeedPublicSources2029 }) => !signal.aborted &&
        fetchSystemFeedPublicSources2029({ signal, siteUpdatesOnly,
          onGallery: discoveryItems => helpers.then(() => {
            if (!signal.aborted) setSiteUpdateSources(current => ({ ...current, discoveryItems }));
          }),
        }));
    Promise.all([read, helpers])
      .then(([result]) => {
        if (signal.aborted) return;
        const sources = { ...result, requested: true, loading: false, error: false };
        if (siteUpdatesOnly && !result.sourceStates.some(s => s.status === "failed" || s.status === "access_filtered")) {
          request.at = started;
          if (typeof window !== "undefined" && (!publicSite || publicSite.at <= started))
            publicSite = { at: started, sources };
        }
        setSources(sources);
      })
      .catch(() => { if (!signal.aborted) setSources({ ...EMPTY_SOURCES, requested: true, error: true }); })
      .finally(() => { if (request.controller === controller) request.controller = null; });
  }, []);
  const cancelDetails = useCallback(scope => {
    const request = detailRequests.current[scope];
    request.controller?.abort();
    request.controller = null;
  }, []);
  const refreshNowDetails = useCallback(() => { if (nowActive.current) loadDetails("now"); }, [loadDetails]);
  const requestSiteUpdateDetails = useCallback(() => { if (frameEnabled) loadDetails("site"); }, [frameEnabled, loadDetails]);
  useEffect(() => {
    if (enabled && nowOpen) {
      refreshNowDetails();
      return () => cancelDetails("now");
    }
    setNowSources(stopLoading);
    return undefined;
  }, [enabled, nowOpen, refreshNowDetails, cancelDetails]);
  useEffect(() => {
    if (enabled && homeStrip) requestSiteUpdateDetails();
    else if (discoveries && frameEnabled) {
      // The visible ticker needs the existing site window as soon as content is
      // readable. The stream, featured post and analytics still wait for idle.
      if (waiting) return afterReadableContent2029(window.location.pathname, requestSiteUpdateDetails, { idle: false });
      requestSiteUpdateDetails();
    }
  }, [enabled, homeStrip, discoveries, frameEnabled, waiting, requestSiteUpdateDetails]);
  useEffect(() => {
    if (frameEnabled) return () => cancelDetails("site");
    setSiteUpdateSources(stopLoading);
    return undefined;
  }, [frameEnabled, cancelDetails]);

  useEffect(() => {
    if (!enabled) return undefined;
    let live = true; let stop;
    Promise.all([import("../../lib/research/worldDiscoveryStream.js"), loadSystemFeedHelpers2029()]).then(([{ watchWorldDiscoveryStream }]) => {
      if (!live) return;
      stop = watchWorldDiscoveryStream({
        limit: 40, includeResearch: false, includeGroups: () => includeGroups.current,
        onResult: (result) => {
          if (!live) return;
          // Share the public stream's availability with BOTH the desktop left rail and
          // the mobile Now sheet. One subscription, no second reader or private payload.
          if (streamResults.current++ > 0) {
            if (nowActive.current) refreshNowDetails();
            if (discoveryActive.current) requestSiteUpdateDetails();
          }
          setState({
            loading: false,
            items: Array.isArray(result?.items) ? result.items : [],
            // Keep the existing public arrivals window for Home only. Old edited Posts
            // can fall outside the mixed publication window used by Now and its counter.
            postArrivals: Array.isArray(result?.arrivals) ? result.arrivals.filter(item => item.sourceKind === "post") : [],
            error: false,
            unavailableSources: Array.isArray(result?.unavailableSources) ? result.unavailableSources : [],
            groupArrivals: result?.groupArrivals || null,
          });
        },
        onError: () => { if (live) setState((current) => ({ ...current, loading: false, error: current.items.length === 0 })); },
      });
      refreshStream.current = stop.refresh;
    }).catch(() => { if (live) setState({ loading: false, items: [], error: true }); });
    return () => { live = false; refreshStream.current = null; stop?.(); };
  }, [enabled, refreshNowDetails, requestSiteUpdateDetails]);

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
  const streamItems = useMemo(() => featuredItem ? [featuredItem] : [], [featuredItem]);
  const items = useMemo(() => feed ? feed.mergeSystemFeedItems(streamItems, feed.mergeNowDiscussionItems(state.items, nowSources.items)) : [], [feed, streamItems, state.items, nowSources.items]);
  const siteUpdateItems = useMemo(() => feed ? feed.mergeSystemFeedItems(streamItems, feed.mergeSystemFeedItems(state.items, siteUpdateSources.items)) : [],
    [feed, streamItems, state.items, siteUpdateSources.items]);
  const discoveryRows = useMemo(() => discoveries && projectDiscoveries && !siteUpdateSources.error
    ? projectDiscoveries(siteUpdateSources, [...(state.postArrivals || []), ...siteUpdateItems]) : [],
    [discoveries, state.postArrivals, siteUpdateItems, siteUpdateSources]);
  const badgeItems = nowSources.items.length ? items : siteUpdateItems;
  const rows = useMemo(() => feed ? feed.feedRows(badgeItems, { seen, strongIds }) : [], [feed, badgeItems, seen, strongIds]);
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
  return useMemo(() => ({ ...state, discoveryRows, items, rows, expandedRows, nowSources, refreshNowDetails,
    siteUpdateItems, siteUpdateSources, requestSiteUpdateDetails, newCount, newest, see, seen }),
    [state, discoveryRows, items, rows, expandedRows, nowSources, refreshNowDetails, siteUpdateItems, siteUpdateSources, requestSiteUpdateDetails, newCount, newest, see, seen]);
}
