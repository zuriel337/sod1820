import { publicPostHref, publicPostUnitHref } from "../publicPostUrls.js";
// Proven source-level updates, keyed by post id. An entry exists only when the
// live post_revisions pair and the authored fragment were verified; cover-only
// or other snapshots are never listed. Posts without an entry show no strip.
// The strip additionally requires the authored fragment to exist in the live
// source HTML, so a removed fragment hides the strip instead of lying.
//
// Time axes (ZURIEL 12.11.2026, decision 8) are kept apart on every entry:
//   updatedAt  = when the unit was ADDED to the post. This is the central date. `timeBasis` says how it is proven:
//                "exact_pair"        - a BEFORE/AFTER snapshot pair taken at the same instant (the original proof);
//                "snapshot_interval" - the unit is ABSENT from the snapshot at `notBefore` and PRESENT in the one at `updatedAt`
//                                      (`updatedAt` is that later snapshot, so the real addition is inside (notBefore, updatedAt]).
//                                      A date is shown only when both ends fall on the same Asia/Jerusalem day.
//   eventDate  = the day the event the unit talks about happened (only when the unit's own text states it).
//   sourceDate = the day the cited source was published (only when the unit's own text states it).
//   A later edit of design or metadata never changes any of these.
//
// STATIONS (ZURIEL 6.12.2026, decision 6ae90175): an entry MAY carry `parentUnitId` = the `targetId` of an already registered unit of the SAME post.
//   Such an entry is a development STATION of that unit, not a unit of its own: it has its own id and its own `updatedAt`, but it is nested inside the
//   parent's HTML, it is listed under the parent in every tree, and it never moves or re-dates the parent (the parent entry is not edited). A station whose
//   parent is missing from the registry or from a loaded source is not shown at all, so a station can never detach from its unit.
//   A station is the single update point of its discovery: Home, ticker, tree and the post strip all read this one entry.
// WRITE WITNESS (ZURIEL 7.12.2026): the proof of an addition written with a backup snapshot BEFORE any later snapshot holds it. All values are facts read from the
// database (read-only SQL): `backupRevision` = post_revisions.id of the pre-write snapshot; `beforeContentSha256` = its content; `contentSha256` = the content stored
// after the write; `insertedSha256`/`insertedChars` = the pure insertion (before-content with the inserted text at `insertedAt` equals the stored content). It
// proves WHAT was added and from WHICH backup; it never stands in for a revision: an entry with a witness has no `afterRevision` (a forged one is rejected).
const STATIONS_WRITE_WITNESS_20261207 = Object.freeze({
  backupRevision: 544,
  beforeContentSha256: "7b894861e166ba3f3da37609d1325563889ebf470666565a2d7dbc47ba444677",
  contentSha256: "1d775718e79241b1aebaeeae0872aab518176e987690a376cf464230fee7a794",
  insertedSha256: "abbc39dded10df9683fc0636e1f93009a4bce75ba21e60d55d8b3855986aa899",
  insertedChars: 5091,
  insertedAt: 421,
});
const SHA256 = /^[0-9a-f]{64}$/;
// true only for a complete witness of a write-with-backup entry that does NOT also claim an afterRevision
export function hasWriteWitness(entry) {
  const w = entry?.witness;
  return Boolean(w) && entry.timeBasis === "write_with_backup_snapshot" && Number.isSafeInteger(entry.beforeRevision) &&
    w.backupRevision === entry.beforeRevision && SHA256.test(w.beforeContentSha256 || "") && SHA256.test(w.contentSha256 || "") &&
    SHA256.test(w.insertedSha256 || "") && w.beforeContentSha256 !== w.contentSha256 &&
    Number.isSafeInteger(w.insertedChars) && w.insertedChars > 0 && Number.isSafeInteger(w.insertedAt) && w.insertedAt >= 0 &&
    entry.afterRevision === undefined;
}

export const PROVEN_POST_SOURCE_UPDATES = Object.freeze({
  5113: Object.freeze([
    // Revision 273 is the pre-write snapshot. Its creation time matches the saved post's modified time.
    Object.freeze({
      id: "bennett-salt-covenant-unity-20261119",
      sourceSlug: "bennett-melach-631-78",
      sourceModifiedAt: "2026-11-19T16:19:09.953152Z",
      updatedAt: "2026-11-19T16:19:09.953152Z",
      timeBasis: "write_with_backup_snapshot",
      targetId: "bennett-salt-covenant-unity-20261119",
      titleId: "bennett-salt-covenant-unity-20261119-title",
      label: "מהמלח שנזרק לברית המלח — בנט מנסה לחבר קצוות",
      date: "2026-11-19",
      beforeRevision: 273,
      attribution: "תוספת לפוסט",
    }),
    ...[
      ["bennett-israel-78", "bennett-israel-78-title", "מלח = 78 — וישראל בת 78"],
      ["bennett-dead-sea-sequence", "bennett-sequence-title", "יומיים אחרי ים המלח — המלח מופיע שוב"],
    ].map(([targetId, titleId, label]) => Object.freeze({
      id: targetId,
      sourceSlug: "bennett-melach-631-78",
      // Saved source edit 2026-10-12T14:06:54.127591Z (Asia/Jerusalem 17:06:54), revision 207 -> 208.
      sourceModifiedAt: "2026-10-12T14:06:54.127591Z",
      updatedAt: "2026-10-12T14:06:54.127591Z",
      targetId,
      titleId,
      label,
      date: "2026-10-12",
      beforeRevision: 207,
      afterRevision: 208,
      attribution: "תוספת לפוסט",
    })),
  ]),
  5107: Object.freeze([
    // 29.12.2026 — written to posts.content at ZURIEL's explicit request (one atomic statement; the pre-write snapshot is post_revisions row 589, taken by the
    // table's revision trigger at the same instant). posts.modified unchanged. Proven by a WRITE WITNESS until the next edit creates the holding revision.
    // Same day, approved by ZURIEL: the unit's form only was rewritten (title without the number, plain equality lines, no text-align; the authored words unchanged).
    // post_revisions row 590 holds the inserted form, so the witness below still proves the addition; the content after the rewrite is sha256 543844c8…e6d1c7.
    Object.freeze({
      id: "yaakov-asher-683-20261229",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-12-29T13:23:58.363981Z",
      timeBasis: "write_with_backup_snapshot",
      targetId: "yaakov-asher-683-20261229",
      titleId: "yaakov-asher-683-20261229-title",
      label: "יעקב אשר = בנימין נתניהו = 683",
      summary: "יעקב אשר = 683 · בנימין נתניהו = 683. הקדוש ברוך הוא נמצא איתנו בכל מציאות.",
      date: "2026-12-29",
      beforeRevision: 589,
      witness: Object.freeze({
        backupRevision: 589,
        beforeContentSha256: "073fc0051cdf0b3ce2cb2d3a4974d661250cbce2c1b82c627b9ba6e9ba7efaf9",
        contentSha256: "60dba95cd235b628dc2b1e9a6d735c82cc6206538e64df9e45115d9e4fe9eecc",
        insertedSha256: "039567be8f0603676d451fe8c3d5df61cf1dc0a131ab95af78310fe261a24856",
        insertedChars: 1529,
        insertedAt: 0,
      }),
      attribution: "תוספת לפוסט",
    }),
    // 16.11.2026 — the NEWEST unit, written to posts.content by ZURIEL's explicit approval (one atomic statement with a backup row). post_revisions row 270 is the
    // pre-write snapshot taken in that same statement (created_at below, the instant of the write); posts.modified was deliberately left unchanged (2026-11-10T16:56:00Z).
    Object.freeze({
      id: "yamin-smol-2026-5787-1237-1158",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-11-16T13:02:30.887336Z",
      timeBasis: "write_with_backup_snapshot",
      targetId: "yamin-smol-2026-5787-1237-1158",
      titleId: "yamin-smol-2026-5787-1237-1158-title",
      label: "ימין ושמאול תפרצי מדהים!!! רמזים חזקים ביותר",
      // the update's own words for "עכשיו" and the Home strip (taken from the unit's published text, not from the Post's older headline)
      summary: "ימין ושמאול תפרצי (מילוי) = 2026 · תפרצי בתשפז (ריבוע) = 5787. ✦ אנחנו רואים שהשנה הזאת בסימן של פריצה של השמאל ✦",
      date: "2026-11-16",
      beforeRevision: 270,
      attribution: "תוספת לפוסט",
    }),
    // 7.12.2026 — two development STATIONS of the unit above, written by ZURIEL's explicit approval in ONE atomic statement (APPLY sha256 73348e72…0893,
    // content md5 92e58f55… -> 89e1821a…, length 27600 -> 32691). post_revisions row 544 is the pre-write snapshot taken in that statement (created_at below = the
    // instant of the write); posts.modified was left unchanged. Snapshots are PRE-write, so the revision that holds the stations does not exist until the next
    // substantive edit of the post. Until then `afterRevision` is deliberately ABSENT (never invented) and the entry is proven by a WRITE WITNESS instead (ZURIEL
    // 7.12.2026): backup 544 + the stored content's sha256 + the inserted text's sha256, verified in SQL (544 minus the insertion = the content now stored). The
    // stations therefore emit their Now event now, with a stable key tied to the backup; when the real snapshot exists, REPLACE the witness by its `afterRevision` (an entry never carries both; the registry check fails otherwise).
    Object.freeze({
      id: "yamin-smol-flip-612-216-20261206",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-12-07T03:59:33.379055Z",
      timeBasis: "write_with_backup_snapshot",
      targetId: "yamin-smol-flip-612-216-20261206",
      titleId: "yamin-smol-flip-612-216-20261206-title",
      label: "עלה בידי — סוד ההיפוך",
      summary: "6.12.2026: איזנקוט הודיע לנשיא כי עלה בידו להרכיב ממשלה. התאריך 6.12 נקרא 612, ובהיפוך סביב ה־1 הוא 216, מניין גבורה.",
      date: "2026-12-07",
      eventDate: "2026-12-06",
      beforeRevision: 544,
      witness: STATIONS_WRITE_WITNESS_20261207,
      attribution: "תוספת לפוסט",
      parentUnitId: "yamin-smol-2026-5787-1237-1158",
    }),
    Object.freeze({
      id: "yamin-smol-yaniv-776-1335-20261206",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-12-07T03:59:33.379055Z",
      timeBasis: "write_with_backup_snapshot",
      targetId: "yamin-smol-yaniv-776-1335-20261206",
      titleId: "yamin-smol-yaniv-776-1335-20261206-title",
      label: "הימין נגד השמאל = 776",
      summary: "הימין נגד השמאל במסתתר, ביאת המשיח ושנת הוי״ה: אותו מספר, 776. הביטוי של השנה: 1335. ו״חשך ואור״ במסתתר 776, וברגיל 541, כמו ישראל.",
      date: "2026-12-07",
      beforeRevision: 544,
      witness: STATIONS_WRITE_WITNESS_20261207,
      attribution: "תוספת לפוסט",
      parentUnitId: "yamin-smol-2026-5787-1237-1158",
    }),
    ...[
      ["sharshar-shoes-66", "sharshar-shoes-title", "שרשר · נעליים · בן דוד = 66"],
      ["sharshar-knesset-source", "sharshar-knesset-title", "״הגעתי לכנסת ישראל לשרת את עם ישראל״"],
      ["sharshar-monthly-help-requests", "sharshar-help-title", "שרשר מספר על אלפי בקשות לעזרה בכל חודש"],
    ].map(([targetId, titleId, label]) => Object.freeze({
      id: targetId,
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      // Real addition time of the saved source edit (Asia/Jerusalem 2026-10-12 16:52:58), revision 205 -> 206.
      sourceModifiedAt: "2026-10-12T13:52:58.270789Z",
      updatedAt: "2026-10-12T13:52:58.270789Z",
      targetId,
      titleId,
      label,
      date: "2026-10-12",
      beforeRevision: 205,
      afterRevision: 206,
      attribution: "תוספת לפוסט",
    })),
    Object.freeze({
      id: "netanyahu-77-mazal",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      // Exact revision-pair publication timestamp, not the later cover-only snapshot.
      sourceModifiedAt: "2026-10-10T23:19:35.974936Z",
      updatedAt: "2026-10-10T23:19:35.974936Z",
      targetId: "netanyahu-77-mazal",
      titleId: "netanyahu-77-title",
      label: "נתניהו בן 77 — מזל ופרשת בראשית",
      date: "2026-10-10",
      timeBasis: "exact_pair",
      // The unit's own text: the Hebrew 77th birthday fell on Friday 9.10.2026.
      eventDate: "2026-10-09",
      beforeRevision: 183,
      afterRevision: 184,
      attribution: "תוספת מחברת שפורסמה בפוסט",
    }),
    // Rev 261 -> 262 (BEFORE "77.7%" snapshot 2026-11-10 12:14:26 -> first snapshot holding the unit 12:25:40, Asia/Jerusalem).
    Object.freeze({
      id: "election-turnout-777-news-signal",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      // posts.modified of the certified version this anchor was verified against (revision 265).
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-11-10T10:25:40.166190Z",
      notBefore: "2026-11-10T10:14:26.781804Z",
      timeBasis: "snapshot_interval",
      targetId: "election-turnout-777-news-signal",
      titleId: null,
      label: "ציר השבע — 77.7% כפי שפורסם בחדשות",
      date: "2026-11-10",
      // The unit's own text: the 77.7% was reported on 27.10.2026; the final 77.9% was published on 30.10.2026.
      eventDate: "2026-10-27",
      beforeRevision: 261,
      afterRevision: 262,
      attribution: "תוספת לפוסט",
    }),
    // Rev 263 -> 264 (snapshot 2026-11-10 17:21:21 lacks the unit; the one at 17:39:37 holds it, Asia/Jerusalem).
    Object.freeze({
      id: "knesset-sworn-1234-1011",
      sourceSlug: "sharshar-elections-redemption-hints-draft",
      sourceModifiedAt: "2026-11-10T16:56:00.412935Z",
      updatedAt: "2026-11-10T15:39:37.816125Z",
      notBefore: "2026-11-10T15:21:21.587481Z",
      timeBasis: "snapshot_interval",
      targetId: "knesset-sworn-1234-1011",
      titleId: "knesset-sworn-title",
      label: "ממשלת משיח בן דוד = 1234 · והיום 10.11 = 1011",
      date: "2026-11-10",
      // The unit's own text: 10.11.2026 is the day the 26th Knesset was sworn in.
      eventDate: "2026-11-10",
      beforeRevision: 263,
      afterRevision: 264,
      attribution: "תוספת לפוסט",
      // AMENDMENTS = later, separately PROVEN changes INSIDE an already-registered unit. They never create a new "added" date or a new Now event: the unit keeps
      // its own addedAt. Derived from the version history (R-1, audit 2026-11-14/15): post_revisions rows are PRE-write snapshots (trigger
      // trg_snapshot_post_revision, BEFORE UPDATE, stores OLD, one per 10 minutes). Revision 265 (OLD at the update stamped 16:56:00.412935Z) lacks the two lines,
      // revision 266 (OLD at the next update, 2026-11-11T06:46:17Z) has them, and posts.modified = 16:56:00.412935Z is the last update — so the lines were added
      // by that update. (The 06:46:17Z update was a later session edit that was reverted exactly: md5 a10ea4de…, modified restored.)
      amendments: Object.freeze([Object.freeze({
        id: "knesset-sworn-1437-triangular",
        addedText: "1437 · משיח י-הוה — משולש = 1437",
        at: "2026-11-10T16:56:00.412935Z",
        timeBasis: "last_update_stamp_pre_write_snapshots",
        beforeRevision: 265,
        afterRevision: 266,
        emitsNowEvent: false,
      })]),
    }),
  ]),
});

// Newest real addition first; equal times keep authored order. Pure ordering, no new truth.
export function orderedSourceUpdates(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => Date.parse(b.entry.updatedAt) - Date.parse(a.entry.updatedAt) || a.index - b.index)
    .map(({ entry }) => entry);
}

// DISPLAY ORDER OF UNITS (ZURIEL 7.12.2026, journal b9ca8e87): an independent new unit rises to the top; a substantive new station inside an existing unit
// promotes its PARENT UNIT AS A WHOLE, so the unit is ordered by its derived last activity (the newest of itself and its stations). Pure ordering: it never
// writes or re-dates anything (the parent keeps its own `updatedAt`, stations keep theirs), a silent text fix creates no entry and so never moves a unit,
// and equal times keep authored order. `activityOf(item)` returns the ISO time that decides the position.
export function orderedByActivity(items, activityOf) {
  return (items || [])
    .map((item, index) => ({ item, index, time: Date.parse(activityOf(item)) || 0 }))
    .sort((a, b) => b.time - a.time || a.index - b.index)
    .map(({ item }) => item);
}
// Top-level units of one post (stations are not units), newest ACTIVITY first. Stations are left out: they ride inside their parent.
export function orderedUnitsByActivity(postId, entries, registry = PROVEN_POST_SOURCE_UPDATES) {
  return orderedByActivity((entries || []).filter((entry) => !entry.parentUnitId),
    (entry) => unitActivityAt(postId, entry.targetId, registry) || entry.updatedAt);
}

export function provenSourceUpdatesFor(postId, sourceRoot) {
  const entries = PROVEN_POST_SOURCE_UPDATES[Number(postId)] || [];
  if (!sourceRoot) return [];
  return orderedSourceUpdates(entries.filter((entry) => sourceRoot.querySelector(`[id="${entry.targetId}"]`) &&
    (!entry.parentUnitId || sourceRoot.querySelector(`[id="${entry.parentUnitId}"]`))));
}

// Exact source-unit id from a URL hash, only when it names a proven unit of this post.
export function provenUpdateForHash(postId, hash = "") {
  let id = "";
  try { id = decodeURIComponent(String(hash || "").replace(/^#/, "")); } catch { return null; }
  return (PROVEN_POST_SOURCE_UPDATES[Number(postId)] || []).find((entry) => entry.targetId === id) || null;
}

/**
 * Public-safe PROJECTION of an already owner-reviewed source-section revision.
 *
 * Revision snapshots are admin-only in Supabase. A public reader may NOT read
 * post_revisions or infer an update from posts.modified alone. It can consume
 * this existing bounded proof only when the public source still matches the
 * certified post identity, slug and exact body-modified revision.
 *
 * Missing proof, a changed source version or a hidden/draft post => no event.
 * The original post publication and ordinary source href remain separate.
 */
export function publicProvenPostSourceUpdates(row, registry = PROVEN_POST_SOURCE_UPDATES) {
  const id = Number(row?.id);
  const slug = String(row?.slug || "").trim();
  if (!Number.isSafeInteger(id) || !slug || row?.home_hidden === true) return [];
  if (["gpt-draft", "web"].includes(String(row?.source || "").trim().toLowerCase())) return [];
  if ((Array.isArray(row?.tags) ? row.tags : []).some((tag) => ["טיוטה", "פורום"].includes(String(tag).trim()))) return [];
  const modifiedAt = Date.parse(String(row?.modified || ""));
  if (!Number.isFinite(modifiedAt)) return [];

  const entries = registry[id] || [];
  // A current certified source version may retain older units. They keep their
  // original event identity and addition time; a newer child never retimestamps them.
  const certifiedVersion = entries.some((entry) => entry.sourceSlug === slug &&
    modifiedAt === Date.parse(entry.sourceModifiedAt));
  if (!certifiedVersion) return [];
  const events = [];
  for (const entry of orderedSourceUpdates([...entries])) {
    if (entry.sourceSlug !== slug || Date.parse(entry.sourceModifiedAt) > modifiedAt) continue;
    // Older units need a live body witness. Metadata-only readers certify only
    // the matching revision, never guess that historical content still exists.
    if (Date.parse(entry.sourceModifiedAt) !== modifiedAt && typeof row.content !== "string") continue;
    if (!Number.isSafeInteger(entry.beforeRevision) || !/^[-a-z0-9]+$/.test(entry.targetId || "")) continue;
    // Proven by a real revision pair, OR by a complete write witness (no afterRevision then). Anything else, including a witness next to an afterRevision, is not an event.
    const witnessed = hasWriteWitness(entry);
    if (entry.witness && !witnessed) continue; // a witness that is incomplete or sits next to an afterRevision proves nothing, and the afterRevision cannot be trusted beside it
    if (!witnessed && (!Number.isSafeInteger(entry.afterRevision) || entry.afterRevision <= entry.beforeRevision)) continue;
    // A station never stands without its parent unit: unregistered parent, or (when the body is loaded) a missing parent fragment, hides the station.
    if (entry.parentUnitId && !stationParentRegistered(entries, entry)) continue;
    if (entry.parentUnitId && typeof row.content === "string" &&
        !row.content.includes(`id="${entry.parentUnitId}"`) && !row.content.includes(`id='${entry.parentUnitId}'`)) continue;
    // If a caller DID load live source HTML, require the original fragment.
    // Public feed readers don't download all article bodies for this decision:
    // the exact owner-certified modified/version tuple is the bounded witness.
    if (typeof row.content === "string" &&
        !row.content.includes(`id="${entry.targetId}"`) &&
        !row.content.includes(`id='${entry.targetId}'`)) continue;
    const sourceRef = `posts:${id}`;
    const fragmentRef = `${sourceRef}#${entry.targetId}`;
    const eventKey = witnessed ? `${fragmentRef}@backup:${entry.witness.backupRevision}` : `${fragmentRef}@revision:${entry.afterRevision}`;
    events.push({
      kind: "source_fragment_revision",
      sourceRef,
      fragmentRef,
      eventKey,
      revision: witnessed ? entry.witness.backupRevision : entry.afterRevision,
      ...(witnessed ? { proof: "write_witness" } : {}),
      label: entry.label,
      at: new Date(Date.parse(entry.updatedAt)).toISOString(),
      targetId: entry.targetId,
      targetHref: publicPostUnitHref(row, entry.targetId) || publicPostHref(row, { hash: encodeURIComponent(entry.targetId) }),
      // An ordinary entry from the site (Home cards, latest updates) opens at the START of the parent unit, never in the middle at a station (ZURIEL 8.12.2026, journal 237af124).
      // `targetHref` stays the exact link to the discovery for an explicit choice (ticker, deep link, event identity).
      ...(entry.parentUnitId ? { entryHref: publicPostUnitHref(row, entry.parentUnitId) || publicPostHref(row, { hash: encodeURIComponent(entry.parentUnitId) }) } : {}),
      attribution: entry.attribution,
      ...(entry.parentUnitId ? { parentUnitId: entry.parentUnitId, parentFragmentRef: `${sourceRef}#${entry.parentUnitId}` } : {}),
    });
  }
  return events;
}

export function publicProvenPostSourceUpdate(row) {
  return publicProvenPostSourceUpdates(row)[0] || null;
}

// Real addition date, Asia/Jerusalem, dd.mm.yyyy. The date comes from the proven entry, never from "now".
export function formatUpdateDate(iso) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" })
    .format(new Date(time)).replace(/\//g, ".");
}

const jerusalemDay = (iso) => {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(time));
};

// The central date of a unit: when it was added to the post. A snapshot-interval proof shows a date only when the whole
// interval sits inside one Asia/Jerusalem day; otherwise the unit is still listed, with no date (never a guessed one).
export function addedDateLabel(entry) {
  if (!entry?.updatedAt) return "";
  if (entry.timeBasis === "snapshot_interval") {
    const day = jerusalemDay(entry.updatedAt);
    if (!day || day !== jerusalemDay(entry.notBefore)) return "";
  }
  return formatUpdateDate(entry.updatedAt);
}

// A calendar day written in the unit's own text (event day / source day), as dd.mm.yyyy. No clock time, no timezone shift.
export function plainDayLabel(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ""));
  return match ? `${match[3]}.${match[2]}.${match[1]}` : "";
}

// Ids of the registered (proven) units of a post: the only ids `?unit=` may name for a live Post. Unknown ids are ignored by every consumer.
export const registeredUnitIds = (postId) => (PROVEN_POST_SOURCE_UPDATES[Number(postId)] || []).map((entry) => entry.targetId);
// Amendments recorded for a registered unit (data only).
export const unitAmendments = (postId, unitId) => (PROVEN_POST_SOURCE_UPDATES[Number(postId)] || []).find((entry) => entry.targetId === unitId)?.amendments || [];

// ---- Stations (see header). Pure helpers over the registry; no new truth, no new date. ----
const stationParentRegistered = (entries, entry) => entries.some((other) => other !== entry && other.targetId === entry.parentUnitId && !other.parentUnitId);

// Entries of a post that are units in their own right (not stations).
export const topLevelUpdates = (entries) => (entries || []).filter((entry) => !entry.parentUnitId);

// The stations of one unit, NEWEST first inside their parent (ZURIEL 7.12.2026, b9ca8e87: the newest discovery on top, its predecessors after it).
// Only stations whose parent is a registered top-level unit of the same post.
export function unitStationsFor(postId, unitId, registry = PROVEN_POST_SOURCE_UPDATES) {
  const entries = registry[Number(postId)] || [];
  const parent = entries.find((entry) => entry.targetId === unitId && !entry.parentUnitId);
  if (!parent) return [];
  return entries.filter((entry) => entry.parentUnitId === unitId)
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => Date.parse(b.entry.updatedAt) - Date.parse(a.entry.updatedAt) || a.index - b.index)
    .map(({ entry }) => entry);
}

// The parent entry of a station (or null for a unit / an orphan).
export const parentEntryOf = (postId, entry, registry = PROVEN_POST_SOURCE_UPDATES) => entry?.parentUnitId
  ? (registry[Number(postId)] || []).find((other) => other.targetId === entry.parentUnitId && !other.parentUnitId) || null
  : null;

// Derived "last activity" of a unit = the newest of its own addition and its stations. It is NEVER written back: the unit keeps its own `updatedAt`.
export function unitActivityAt(postId, unitId, registry = PROVEN_POST_SOURCE_UPDATES) {
  const entries = registry[Number(postId)] || [];
  const own = entries.find((entry) => entry.targetId === unitId && !entry.parentUnitId);
  if (!own) return null;
  const times = [own, ...unitStationsFor(postId, unitId, registry)].map((entry) => Date.parse(entry.updatedAt)).filter(Number.isFinite);
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

// Registry integrity for stations. Returns a list of problems (empty = sound). Used by tests, never at runtime.
export function stationRegistryIssues(registry = PROVEN_POST_SOURCE_UPDATES) {
  const issues = [];
  for (const [postId, entries] of Object.entries(registry)) {
    const ids = new Map();
    for (const entry of entries) {
      if (ids.has(entry.targetId)) issues.push(`${postId}:${entry.targetId} duplicate targetId`);
      ids.set(entry.targetId, entry);
    }
    for (const entry of entries) {
      if (!entry.parentUnitId) continue;
      const parent = ids.get(entry.parentUnitId);
      if (!parent) issues.push(`${postId}:${entry.targetId} parent ${entry.parentUnitId} is not registered`);
      else if (parent.parentUnitId) issues.push(`${postId}:${entry.targetId} parent is itself a station (one level only)`);
      else if (Date.parse(entry.updatedAt) < Date.parse(parent.updatedAt)) issues.push(`${postId}:${entry.targetId} predates its parent`);
      if (entry.amendments?.length) issues.push(`${postId}:${entry.targetId} a station carries no amendments`);
    }
    for (const entry of entries) {
      if (entry.witness && !hasWriteWitness(entry)) issues.push(`${postId}:${entry.targetId} write witness is incomplete, mismatched with its backup, or sits next to an afterRevision`);
    }
  }
  return issues;
}

// Ids of the stations of a post (entries with `parentUnitId`). Placement code uses it to leave a station INSIDE its parent: a station is never marked as a unit
// and never moved out to the top of the post. Pure; an unknown post has none.
export const stationIdsFor = (postId, registry = PROVEN_POST_SOURCE_UPDATES) => new Set((registry[Number(postId)] || []).filter((entry) => entry.parentUnitId).map((entry) => entry.targetId));
