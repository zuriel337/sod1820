import { discoveryGroups } from "./discoveryCenter2029.js";

export const HOME_NEW_GEMATRIA_GROUPS = 3;
const time = value => { const at = Date.parse(value); return Number.isFinite(at) ? at : 0; };

/** Newest first by the record's own date. The server lists anchor numbers first; here a new number without a river or a topic never waits behind an older anchor. */
export function newestGematriaGroups(feed) {
  return (discoveryGroups(feed?.latest_groups) || []).sort((a, b) => time(b.latestAt) - time(a.latestAt));
}
