// Which addresses belong to an area whose live row closed it for the public (package 7; site_flags_lock_law). The areas and their pages are the
// ones App2029.jsx wraps with the same flag; test/live-locks-337.test.mjs compares the two. Surfaces that list addresses (the footer, the site search, Raziel) ask here; none of them makes a request for it.
import { liveLocks } from "./liveLocks2029.js";
import { PUBLIC_READING_RELEASE, publicReadingFeatureLock } from "./publicReadingRelease2029.js";

export const AREA_ADDRESSES = Object.freeze([
  ["lock_world", /^\/(?:world$|gallery$|topic\/|researcher\/)/],
  ["lock_number", /^\/(?:2029\/)?number\//],
  ["lock_books", /^\/(?:books$|book\/)/],
  ["lock_els", /^\/code$/],
]);

export function closedAreaFlag(href, flags = liveLocks.flags) {
  const path = String(href || "").split(/[?#]/)[0].replace(/(.)\/+$/, "$1");
  const flag = AREA_ADDRESSES.find(([, address]) => address.test(path))?.[0];
  return flag && flags?.[flag]?.enabled === true ? flag : null;
}

// What the public sees for one flag in the reading release, from its live row, as the admin center reports it: an area the release opens can be
// closed by its row; the Hall follows its row alone; the rest stays closed until its own package admits it on the server. The page itself resolves
// the same way in featureState.js; test/live-locks-337.test.mjs compares the two.
export function publicReleaseLock(flag, row = null) {
  const release = publicReadingFeatureLock(flag);
  if (!release.enabled) return row?.enabled === true ? { ...row, mode: row.mode || "all" } : release;
  if (flag === "lock_heichal" && typeof row?.enabled === "boolean") return { ...row, mode: "all" };
  return release;
}

// An area is said to be open exactly where its page is open: in the public release both follow publicReleaseLock. A book's own row (lock_book_*) is not an area.
export const releasedFlags = flags => !PUBLIC_READING_RELEASE || !flags ? flags
  : Object.fromEntries(Object.entries(flags).map(([key, row]) => [key, key.startsWith("lock_book_") ? row : { ...row, ...publicReleaseLock(key, row) }]));
