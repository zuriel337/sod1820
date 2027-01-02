// Open or not, since when, and what is news about a product. One place for the product map (productLifecycle2029.js) and for the small list
// the Home reads (bookNews2029.js), so the Home does not load the whole map to tell a book. Pure functions: no network, no React, no clock.

/** What the flag of one product says now: open, for members or closed. Without a live row the registered state answers.
 *  `availability.within` = the flag of the area that holds the product (lock_books holds every book). A closed area closes what is inside it, and an area for
 *  members leaves nothing inside it more open than that. The area never opens anything (ZURIEL 2.1.2027, integration of #1953). */
export const flagged = (availability, flags) => {
  const own = ownFlag(availability, flags), area = availability.within ? flags?.[availability.within] : null;
  return !area?.enabled || own.state === "closed" ? own : { state: area.mode === "anon" ? "members" : "closed", since: null };
};
const ownFlag = (availability, flags) => {
  const row = availability.flag ? flags?.[availability.flag] : null;
  if (!row) return { state: availability.state === "OPEN" ? "open" : "closed", since: null };
  return { state: !row.enabled ? "open" : row.mode === "anon" ? "members" : "closed", since: row.enabled ? null : String(row.updated_at || "").slice(0, 10) || null };
};

/** The real opening of one product and the owner's approval of it: two facts, neither read from the other.
 *  A book is open only when both stand together: its recorded approval and its own open flag. A flag that was opened for a book nobody approved opens nothing
 *  (ZURIEL 30.12.2026, work_log 980966ab, finding 5 of de0c05ee). */
export const opening = ({ product, availability }, flags = null) => {
  const awaits = product.parent === "product:books" && !product.approval;
  const { state, since } = awaits ? { state: "closed", since: null } : flagged(availability, flags), open = state === "open";
  return { state, open, openedOn: open ? product.opened?.on || since : null, approved: Boolean(product.approval) };
};

export const newest = (a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0);

/** The news of open products ({ id, title, href, line, openedOn, renewed }): opened or renewed, newest first. */
export const newsOf = open => open.flatMap(item => {
  const of = { id: item.id, title: item.title, href: item.href };
  return [...(item.openedOn ? [{ ...of, kind: "opened", on: item.openedOn, text: item.line }] : []),
    ...item.renewed.map(entry => ({ ...of, kind: "renewed", on: entry.on, text: entry.text, ...(entry.href ? { href: entry.href } : {}) }))];
}).sort(newest);
