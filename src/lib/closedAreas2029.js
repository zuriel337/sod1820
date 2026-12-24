// Which addresses belong to an area whose live row closed it for the public (package 7; site_flags_lock_law). The areas and their pages are the
// ones App2029.jsx wraps with the same flag; test/live-locks-337.test.mjs compares the two. Surfaces that list addresses (the footer, the site search, Raziel) ask here; none of them makes a request for it.
import { liveLocks } from "./liveLocks2029.js";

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
