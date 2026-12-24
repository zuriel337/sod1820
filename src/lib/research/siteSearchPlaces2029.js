import { publicMapGroups2029 } from "../publicMap2029.js";
import { homeSearchHref } from "../homeSearch2029.js";
import { SITE_LINKS, normalizeSiteLinkPhrase } from "../../../supabase/functions/_shared/siteLinkRegistry.js";
import { CONTENT_SERIES_2029 } from "./contentSeries2029Identity.js";

// Package 17, one search: the places of the site that a typed word or number leads to, before any content. The list is the site map and the link
// registry that the menu, the footer and Raziel already read (their labels and aliases); nothing is fetched, computed or registered here.
// A number leads to its own page through the same rule as the Home field (homeSearch2029.js). Who may enter is decided by the caller.
const LIMIT = 5, ROOMS = 3;
const same = phrase => normalizeSiteLinkPhrase(phrase);
const SERIES = new Set(CONTENT_SERIES_2029.map(row => same(row.label))); // the search already answers these as series

function places(production) {
  const found = new Map();
  const add = (href, title, detail, phrases) => {
    if (href === "/" || SERIES.has(same(title))) return;
    const place = found.get(href) || { href, title, detail, phrases: new Set() };
    for (const phrase of [title, ...phrases]) place.phrases.add(same(phrase));
    found.set(href, place);
  };
  for (const { title, links } of publicMapGroups2029(production)) for (const [href, label] of links) add(href, label, title, []);
  for (const link of SITE_LINKS) if (!link.external && link.defaultState !== "closed") add(link.href, link.label, "", link.aliases);
  return [...found.values()];
}

// 3 the name itself · 2 the beginning of one of its words · 1 inside it, from three characters on · 0 not this place
function fit(place, key) {
  let best = 0;
  for (const phrase of place.phrases) {
    if (phrase === key || phrase === `ה${key}` || `ה${phrase}` === key) return 3;
    if (phrase.startsWith(key) || phrase.includes(` ${key}`)) best = 2;
    else if (key.length > 2 && phrase.includes(key)) best = Math.max(best, 1);
  }
  return best;
}

// `rooms` are the Hall's rooms for this term, as the Hall itself lists them.
export function siteSearchPlaces(term, { production = false, rooms = [] } = {}) {
  const number = /^\d{1,9}$/.test(term) && Number(term) > 0 ? Number(term) : null;
  if (number !== null) return [{ id: `number:${number}`, kind: "places", title: String(number), label: "דף המספר", detail: "", href: homeSearchHref("number", term) }];
  const key = same(term);
  if (key.length < 2) return [];
  const named = places(production).map((place, at) => ({ place, at, score: fit(place, key) })).filter(row => row.score)
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .map(({ place }) => ({ id: `place:${place.href}`, kind: "places", title: place.title, label: "מקום באתר", detail: place.detail, href: place.href }));
  const hall = rooms.slice(0, ROOMS);
  return [...named.slice(0, LIMIT - hall.length), ...hall];
}

// The calculator for a word or a phrase, beside the results; a number has its own page instead.
export function siteSearchGematriaHref(term) {
  const href = homeSearchHref("number", term);
  return href?.startsWith("/gematria?") ? href : null;
}
