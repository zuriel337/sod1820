// "מידע שנכנס לאתר מבחוץ" on the Home (ZURIEL 2.12.2026): the latest item of every PUBLIC SOURCE that arrives from outside the site (channels, the reality stream, writers),
// one per source, newest first, from the SAME models "עכשיו" and the Home updates use (nowModels over the shared system feed). No reader, request, store or ranking of its own.
// De-duplication, by construction: (1) the site's own updates are not sources (isSiteSourceKey), (2) Or HaGeula has its own story rail, (3) any model already shown in the
// Home's "עדכונים אחרונים" (by id or by the occurrence it stands for) is left out, and (4) one row per source.
import { feedRows } from "./systemFeed2029.js";
import { homeUpdateColumns, nowModels } from "./nowPublications2029.js";

export const HOME_EXTERNAL_LIMIT = 6;
const occurrences = model => [model?.id, model?.item?.sourceRef, ...(model?.item?.sourceRefs || [])].filter(Boolean);
const isOrGeula = model => model?.item?.sourceKind === "channel_update" && model.item.channel === "or-geula";

export function externalIntakeModels2029(feed, { exclude = [], limit = HOME_EXTERNAL_LIMIT } = {}) {
  const items = feed?.items;
  if (!Array.isArray(items) || !items.length) return [];
  const rows = feedRows(items, { caps: null, limit: items.length, seen: feed.seen });
  const taken = new Set(exclude.flatMap(occurrences));
  return homeUpdateColumns(nowModels(rows), { sourceLimit: limit + 12 }).sources
    .filter(model => !isOrGeula(model) && !occurrences(model).some(ref => taken.has(ref)))
    .slice(0, limit);
}
