// Royal Community stream — adapters for the LIVE rows (337, 24.12.2026). Pure. It reads nothing: the rows come from readers that already exist
// (fetchCommunityArchivePage / fetchCommunityReplies for the site chat, loadStreamPage for mail, groups and the public channel), and each row is admitted
// one at a time here before it can sit in a thread. A group or channel message has no stored reply link, so it is always a single message.
import { publicAuthorName } from "../publicIdentity.js";
import { SOURCES } from "./communityRoyalSources2029.js";
import { stripQuotedReply, cleanSubject } from "./communityRoyalTour6.js";

const clean = v => (v == null ? "" : String(v).trim());
const validAt = v => Number.isFinite(Date.parse(v));
const MEDIA = new Set(["image", "video", "audio"]);

// A row of the existing stream reader (mailPage / groupsPage / realityPage) as one message. Findings and anything else are not part of the front.
export function liveStreamMessage(row) {
  if (!row || !validAt(row.arrivalAt)) return null;
  const at = new Date(row.arrivalAt).toISOString();
  if (row.sourceKind === "mail_message") {
    if (!/^inbound_emails:\d{1,12}$/.test(clean(row.sourceRef)) || row.publicState !== "community_mail_proven" || !clean(row.fullText) || !clean(row.creator)) return null;
    return Object.freeze({
      id: row.sourceRef, source: "mail", kind: "community", sourceRef: row.sourceRef, parentRef: clean(row.parentRef) || null, threadKey: clean(row.threadKey) || null, at,
      subject: row.subject ? cleanSubject(row.subject) : "", writer: publicAuthorName(row.creator), slug: row.creatorSlug || null, voice: "מכתב", basis: clean(row.stateLabel) || "מייל",
      forwardedBy: row.forwardedBy || null, body: stripQuotedReply(row.fullText),
    });
  }
  if (row.sourceKind !== "group_message" && row.sourceKind !== "channel_update") return null;
  const media = row.media && MEDIA.has(row.media.kind) && clean(row.media.url) ? Object.freeze({ kind: row.media.kind, url: row.media.url, thumbUrl: row.media.thumbUrl || null }) : null;
  const text = clean(row.fullText);
  if (!text && !media) return null;
  const key = clean(row.sourceGroup?.key);
  const source = row.sourceKind === "channel_update" ? "reality-stream" : Object.hasOwn(SOURCES, key) ? key : "community";
  const label = clean(row.sourceGroupLabel) || SOURCES[source].label;
  const writer = publicAuthorName(clean(row.creator) || label);
  return Object.freeze({
    id: row.id, source, kind: row.sourceKind === "channel_update" ? "site" : "community", sourceRef: row.sourceRef || row.id, parentRef: null, threadKey: null, at, subject: "", writer,
    slug: row.creatorSlug || null, voice: label, basis: "", forwardedBy: null, body: text,
    chatRow: Object.freeze({ id: row.id, createdAt: at, body: text, authorName: writer, authorKey: null, origin: "group", reactions: {}, isDeleted: false, sourceLabel: label, media, shareHref: null, postLink: null }),
  });
}
