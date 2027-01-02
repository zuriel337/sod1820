// Open or not, since when, and what is news about a product. One place for the product map (productLifecycle2029.js) and for the small list
// the Home reads (bookNews2029.js), so the Home does not load the whole map to tell a book. Pure functions: no network, no React, no clock.

/** What the flag of one product says now: open, for members or closed. Without a live row the registered state answers. */
export const flagged = (availability, flags) => {
  const row = availability.flag ? flags?.[availability.flag] : null;
  if (!row) return { state: availability.state === "OPEN" ? "open" : "closed", since: null };
  return { state: !row.enabled ? "open" : row.mode === "anon" ? "members" : "closed", since: row.enabled ? null : String(row.updated_at || "").slice(0, 10) || null };
};

/** The real opening of one product and the owner's approval of it: two facts, neither read from the other. */
export const opening = ({ product, availability }, flags = null) => {
  const { state, since } = flagged(availability, flags), open = state === "open";
  return { state, open, openedOn: open ? product.opened?.on || since : null, approved: Boolean(product.approval) };
};

export const newest = (a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0);

/** The news of open products ({ id, title, href, line, openedOn, renewed }): opened or renewed, newest first. */
export const newsOf = open => open.flatMap(item => {
  const of = { id: item.id, title: item.title, href: item.href };
  return [...(item.openedOn ? [{ ...of, kind: "opened", on: item.openedOn, text: item.line }] : []),
    ...item.renewed.map(entry => ({ ...of, kind: "renewed", on: entry.on, text: entry.text, ...(entry.href ? { href: entry.href } : {}) }))];
}).sort(newest);
