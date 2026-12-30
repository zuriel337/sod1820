import { entityIdentity, entityRef } from "./researchSyncState.js";

// One rule for every list a person keeps: the library, the research, the pins, and what a guest keeps on the device (journal 1db7b115, cases 2 and 4).
// It is asked where the item is shown and kept, so the frame of the site does not carry it.
// Is this row of a list the item? A finding is known by its name (12.1), whichever words or kind of row hold it; everything else by its type and reference.
// An older row without a name still says its method, so one expression in two methods is two findings. An item that has no name itself is never told apart.
export function sameItem(row, item) {
  const is = item?.metadata || {}, has = row?.metadata || {}, id = entityIdentity(item);
  if (is.findingId && has.findingId) return is.findingId === has.findingId;
  return Boolean(id) && entityIdentity(row) === id
    && !(is.findingId && ['method', 'methodVersion'].some(key => is[key] != null && has[key] != null && String(is[key]) !== String(has[key])));
}
// The row an item takes in ONE list. The same finding stays the row it already is, with its own words; another method of an expression that is
// already there stands beside it under the finding's own name, so it never writes over it.
export function entityForList(list, entity) {
  const same = (list || []).filter(row => sameItem(row, entity)), row = same.find(x => entityIdentity(x) === entityIdentity(entity)) || same[0];
  if (row) return entityIdentity(row) === entityIdentity(entity) ? entity : { ...entity, id: row.id, type: row.type, ref: row.ref, title: row.title, link: row.link ?? entity.link, metadata: { ...entity.metadata, ...row.metadata } };
  const id = entity?.metadata?.findingId, m = entity?.metadata;
  return id && entity.type === 'phrase' && (list || []).some(x => entityIdentity(x) === entityIdentity(entity))
    ? { ...entity, id, type: 'finding', ref: id, title: `${entityRef(entity)} · ${m.methodLabel || m.method}`, metadata: { ...m, expression: entityRef(entity) } } : entity;
}
