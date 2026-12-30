import { useEffect, useMemo, useState } from "react";
import { draftPrivacy } from "../../lib/privacyHold.js";
import { fetchSiteSearch2029, SITE_SEARCH_GROUPS, siteSearchEligible, siteSearchItems, siteSearchSeries, siteSearchTerm } from "../../lib/research/siteSearch2029.js";
import { siteSearchPlaces } from "../../lib/research/siteSearchPlaces2029.js";
import { suggestions } from "../heichal/royal20/destinations.js";
import { closedAreaFlag, publicReleaseLock } from "../../lib/closedAreas2029.js";
import { PUBLIC_READING_PRODUCTION_ARTIFACT } from "../../lib/publicReadingRelease2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useLiveLocks } from "../../lib/featureState.js";

// Package 17: the one search of the site. The panel in the header, the Home field and the Hall field all read their results here, so the same words
// give the same results in the same order: first the places (a number's own page, a room, a page of the site), then the content of the site.
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
const logSearch = (...args) => void import("../../lib/searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});
const waitingGroups = () => Object.fromEntries(SITE_SEARCH_GROUPS.map(g => [g.key, { state: "loading", items: [] }]));
const HALL = /^\/heichal(?:[/?#]|$)/;

export function useSiteSearch2029(query, { filter = "all", composing = false, reader = fetchSiteSearch2029 } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ term: "", groups: {} });
  let term = "", invalid = "";
  try { term = siteSearchTerm(query); } catch (error) { invalid = error.message; }
  const eligible = !invalid && !composing && siteSearchEligible(term);
  const [field] = useState(draftPrivacy);
  useEffect(() => { field.type(query); }, [field, query]); // the privacy choice of the typing, before the log below
  useEffect(() => { if (eligible) logSearch(term, null, "site", { since: field.stamp }); }, [eligible, term, field]);
  const current = state.term === term ? state.groups : {};
  const groups = eligible ? current : {};
  // An area its live switch closed for the public is not offered as a result; the administrator still finds it. The Hall opens only by its own row.
  const locks = useLiveLocks(), { isAdmin } = useAuth();
  const offered = href => isAdmin === true || (closedAreaFlag(href, locks) === null
    && !(HALL.test(href) && publicReleaseLock("lock_heichal", locks?.lock_heichal).enabled));
  const items = useMemo(() => {
    const places = invalid || composing || !["all", "places"].includes(filter) ? []
      : siteSearchPlaces(term, { production: PUBLIC_READING_PRODUCTION_ARTIFACT, rooms: suggestions(term, locks) });
    return [...places, ...(eligible && filter !== "places" ? siteSearchItems(groups, filter) : [])].filter(item => offered(item.href));
  }, [invalid, composing, eligible, groups, filter, term, locks, isAdmin]);
  const loading = eligible && filter !== "places" && SITE_SEARCH_GROUPS.some(g => !groups[g.key] || groups[g.key].state === "loading");
  const failed = eligible ? SITE_SEARCH_GROUPS.filter(g => groups[g.key]?.state === "failed") : [];
  useEffect(() => {
    if (!eligible) return undefined;
    let alive = true;
    const controller = new AbortController();
    const initial = waitingGroups();
    initial.series = { state: "ready", items: siteSearchSeries(term) };
    setState({ term, groups: initial });
    const onGroup = group => { if (alive) setState(previous => previous.term === term
      ? { term, groups: { ...previous.groups, [group.key]: group } } : previous); };
    const timeout = setTimeout(() => {
      if (!alive) return;
      alive = false; controller.abort();
      setState(previous => previous.term !== term ? previous : { term, groups: Object.fromEntries(
        Object.entries(previous.groups).map(([key, group]) => [key, group.state === "loading" ? { state: "failed", items: [] } : group])) });
    }, 12000);
    const debounce = setTimeout(() => {
      reader(term, { signal: controller.signal, onGroup }).catch(error => {
        if (alive && error?.name !== "AbortError") for (const key of ["posts", "topics", "sources"]) onGroup({ key, state: "failed", items: [] });
      }).finally(() => clearTimeout(timeout));
    }, 280);
    return () => { alive = false; clearTimeout(debounce); clearTimeout(timeout); controller.abort(); };
  }, [term, eligible, attempt, reader]);
  return { term, invalid, eligible, items, loading, failed, offered, retry: () => setAttempt(n => n + 1) };
}

export const siteSearchKind = item => item.label || (item.kind === "hall" ? "היכל המחקר" : SITE_SEARCH_GROUPS.find(g => g.key === item.kind)?.label);
// Only a plain click stays inside the app; a new tab, a new window and a download keep the real link.
export const plainClick = event => event.button === 0 && !(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey);
