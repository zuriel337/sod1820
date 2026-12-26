import CommunityHistorySeal2029 from "./CommunityHistorySeal2029.jsx";
import { communityShareOwnWords } from "../../lib/community/communityShareHandoff.js";
// «שתפו בקהילה» in the share window loads this through the composer file (ShareMore2029), so the draft code adds no file of its own.
export { communityShareDraft } from "../../lib/community/communityShareHandoff.js";
import { canonicalCommunityAuthorKey } from "../../lib/community/communityCanonicalIdentity2029.js";
import React, { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import AccountEntry2029 from "../auth2029/AccountEntry2029.jsx";
import { clearGuestPost, peekGuestPost, stashGuestPost } from "../../lib/community/communityGuestPost.js";
import { fetchGuestUnreviewed, reviewGuestMessage } from "../../lib/community/communityGuestApi.js";
import { typingLabel } from "../../lib/community/communityTyping.js";
import { useCommunityTyping2029 } from "./useCommunityTyping2029.js";
import { PUBLIC_READING_PRODUCTION_ARTIFACT, PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import { communityActionsLocked, publicLaunchActionsLocked } from "../../lib/publicLaunch2029.js";
import { appendCommunityAttachments, COMMUNITY_ATTACHMENT_ACCEPT, COMMUNITY_ATTACHMENT_MAX_FILES, uploadCommunityAttachment, validateCommunityAttachment } from "../../lib/community/communityAttachments.js";
import { remezScopeOf, withRemezScope } from "../../lib/community/communityRemezScope2029.js";
import { applySeo } from "../../lib/seo.js";
import { COMMUNITY_CHAT_SEO_TITLE } from "../../lib/research/communityChatSeo2029.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { use2029Palette } from "../../lib/palette2029.js";
import { attachCommunityPostLinks, COMMUNITY_ARCHIVE_TOTAL, COMMUNITY_PAGE_SIZE, COMMUNITY_SEARCH_MAX_LENGTH, COMMUNITY_SEARCH_MIN_LENGTH, VERIFIED_ARCHIVE_PROFILES, compareCommunityLikedRows, fetchCommunityArchivePage, fetchCommunityAuthorPage, fetchCommunityAuthorSummary, fetchCommunityReply, fetchCommunityReplies, fetchCommunityReplyCounts, fetchCommunityThread, fetchCommunityThreadTotals, fetchLinkedAccountProfiles, legacyLikeCount, normalizeCommunityThreadFocus, publishCommunityMessage, searchCommunityMessages } from "../../lib/community/communityArchive.js";
import { captureCommunityScrollAnchor, focusCommunityReplyToggle, mergeCommunityRefreshRows, restoreCommunityScrollAnchor, startCommunityRefresh } from "../../lib/community/communityRefresh.js";
import Sod2029Shell, { FrameState } from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import CommunityMessageContent, { MessageNumbersText } from "./CommunityMessageContent.jsx";
import CommunityMessageImages2029 from "./CommunityMessageImages2029.jsx";
import { GroupSourceMedia } from "../research/GroupSourceMeta2029.jsx";
import CommunityMessageTime2029 from "./CommunityMessageTime2029.jsx";
import CommunityRichText2029 from "./CommunityRichText2029.jsx";
import CommunityPersonalActions2029 from "./CommunityPersonalActions2029.jsx";
import CommunityTreeHints2029 from "./CommunityTreeHints2029.jsx";
import { COMMUNITY_PRESENCE_PING_MS, fetchCommunityPresenceOnline, fetchCommunityStaffIds, fetchCommunityVerifiedIds, pingCommunityPresence } from "../../lib/community/communityPresence.js";
import { fetchTreeHints, parseTreeHintNumbers, setTreeHint } from "../../lib/community/communityTreeHints.js";
import VerifiedMark2029 from "./VerifiedMark2029.jsx";
import { useEngagedOrDwell, visibleInterval } from "../../lib/community/communityOnDemandLoad.js";
import { useCommunityDraft2029 } from "./useCommunityDraft2029.js";
import { useCommunityReadingPosition2029 } from "./useCommunityReadingPosition2029.js";
import { historicalCommunityAvatar } from "../../lib/community/communityAvatar.js";
import { communityReadingHref } from "../../lib/community/communityReadingPosition.js";
import { appendMessageQuote, appendMessageText, plainMessageText, selectedMessageQuote } from "../../lib/community/messageFormatting.js";
import CommunitySignIn from "./CommunitySignIn.jsx";
import LegacyAccountClaim, { LegacyAccountClaimEntry } from "./LegacyAccountClaim.jsx";
import { isLegacyContributorId } from "../../lib/community/legacyClaim.js";
import { communityWriterHref, resolveCommunityWriter } from "../../lib/community/communityWriterLink.js";
import { communityAccountReturnHref, communityChatHref, communityPersonReturnHref, communityReadingReturnHref } from "../../lib/community/communityPersonNavigation.js";
import { personalMessagesReturnHref, writerPersonalHref } from "../../lib/userCenter/writerPersonal2029.js";
import "../experience2029/royal2029.css";
import "../../pages/community2029.css";
import ReactionBar from "../ReactionBar.jsx";
import UserBadge from "../UserBadge.jsx";
import { MessageConfirm, MessageEditor } from "./CommunityMessageManage.jsx";
import { useCommunityMessageActions2029 } from "./useCommunityMessageActions2029.js";
import QuickProfileAvatar2029 from "../contributor2029/QuickProfileAvatar2029.jsx";
import publicStats from "../../lib/community/communityPublicStats2029.json";
import ShareActions from "../ShareActions.jsx";
import { ReplyIcon2029, QuoteIcon2029 } from "./CommunityActionIcons2029.jsx";
import { communityMessageShareUrl } from "../../lib/community/communityMessageShare.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";

const sinceFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" });
const compactMessages = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(publicStats.messages);
// The public chat shows only eight root threads at a time. Keep the 40-item
// shared batch constant for author histories and other independent readers.
const COMMUNITY_FEED_PAGE_SIZE = 8;
// Plain, non-interactive total. The extra context is for screen readers only
// (the visible text stays just the number).
function ConversationCount() {
  return <span className="sod29-community-conversation-count" data-position="top" role="img" aria-label={`${compactMessages} הודעות, כולל הצ׳אט הישן`}><bdi>({compactMessages})</bdi></span>;
}

function DraftAttachment({ item, disabled, onRemove }) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!item.file?.type?.startsWith("image/")) return;
    const url = URL.createObjectURL(item.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [item.file]);
  return <li className={preview ? "sod29-community-draft-image" : ""}>
    {preview ? <img src={preview} alt={`תצוגה מקדימה של ${item.name}`} /> : null}
    <div><span>{item.name}</span><button type="button" disabled={disabled} onClick={onRemove} aria-label={`הסרת ${item.name}`}>×</button></div>
  </li>;
}
const sourceLabels = { openweb: "הצ׳אט הישן", community_2029: "הקהילה", number: "מספר", els: "צופן", forum: "דיון", community: "קהילה" };
const PublicContributor2029Page = lazy(() => import("../../pages/PublicContributor2029Page.jsx"));
// Staff-only (moderators): its code is never part of a visitor's download.
// Staff only; both parts live in one lazy module, so no visitor downloads it.
const CommunityNetBlocksPanel2029 = lazy(() => import("./CommunityNetBlocksPanel2029.jsx"));
const GuestMessageModeration2029 = lazy(() => import("./CommunityNetBlocksPanel2029.jsx").then(module => ({ default: module.GuestMessageModeration })));

function LiveAuthor({ row, accountProfiles, formatDate, linkAuthor = true, portrait }) {
  const [currentParams] = useSearchParams();
  const location = useLocation();
  const accountId = row.authorUserId || row.linkedUserId || VERIFIED_ARCHIVE_PROFILES[row.authorKey]?.accountUserId;
  const account = accountId ? accountProfiles[accountId] : null;
  // An account without a display name shows the reviewed name of its historical person (not its login name).
  const archiveProfile = accountId ? VERIFIED_ARCHIVE_PROFILES[`user:${accountId}`] : null;
  const name = publicSpeakerName((archiveProfile?.preferredPublicName && archiveProfile.name) || account?.display_name || archiveProfile?.name || account?.username || row.authorName);
  const isOnline = Boolean(accountId) && onlinePresenceHolder.current.has(accountId);
  const isStaff = Boolean(accountId) && staffIdsHolder.current.has(accountId) && archiveProfile?.showStaffBadge !== false;
  const isVerified = Boolean(accountId) && verifiedIdsHolder.current.has(accountId);
  const badge = <UserBadge colorfulFallback online={isOnline} nameSuffix={isStaff ? <span className="sod29-community-staff-chip" title="חבר צוות הצ׳אט — מנהל או מודרטור">צוות</span> : isVerified ? <VerifiedMark2029 /> : null} fallbackSeed={row.authorKey || name} name={name} avatarUrl={portrait !== undefined ? portrait : accountId ? account?.avatar_url : row.avatarUrl} fallbackImage={portrait === undefined && !accountId ? historicalCommunityAvatar(row) : null} avatarClassName="sod29-community-avatar">
    <CommunityMessageTime2029 value={row.createdAt} formatDate={formatDate} />
  </UserBadge>;
  // ZURIEL, 8.11.2026: the "history united" seal stays inside the profile card (opened by
  // clicking the author) — it no longer shows next to a message out in the general feed.
  if (!row.authorKey || !linkAuthor) return <div className="sod29-community-author-identity"><span className="sod29-community-author-link">{badge}</span></div>;
  const target = new URLSearchParams(currentParams);
  target.set("memberCard", canonicalCommunityAuthorKey(row.authorKey)); target.delete("member");
  return <div className="sod29-community-author-identity"><Link className="sod29-community-author-link" to={communityChatHref(target, location.hash)} aria-label={`פתיחת כרטיס הכותב של ${name}`}>
    {badge}
  </Link></div>;
}

export function LiveLike({ row, readOnly = false }) {
  const { isAdmin } = useAuth();
  const chatMessage = row.origin === "openweb" || row.origin === "community_2029";
  const repeatable = PUBLIC_READING_PRODUCTION_ARTIFACT && chatMessage;
  const actionsLocked = readOnly || (chatMessage ? communityActionsLocked(isAdmin) : publicLaunchActionsLocked(isAdmin));
  const reactions = row.reactions || {};
  const dislikes = Math.max(0, Number(reactions.dislikes) || 0)
    + Math.max(0, Number(reactions.community_dislikes) || 0)
    + (Array.isArray(reactions["👎"]) ? reactions["👎"].length : 0);
  return <div className="sod29-community-reactions">
    {actionsLocked ? <span className="sod29-community-like" title="סימון אהבתי עדיין אינו זמין בגרסה זו" aria-label={`${legacyLikeCount(reactions)} אהבו · קריאה בלבד`}>👍 {legacyLikeCount(reactions) || ""}</span> : <ReactionBar key={JSON.stringify(reactions)} id={row.id} reactions={reactions} variant="row" rowAppearance="thread" allowBoost={false} allowDislike={chatMessage} repeatable={repeatable} requireAccount={!repeatable && (PUBLIC_READING_PRODUCTION_ARTIFACT || import.meta.env.VITE_INTEGRATED_PREVIEW === "true")} />}
    {dislikes > 0 && (actionsLocked || !repeatable) ? <span className="sod29-community-dislikes" aria-label={`${dislikes} לא אהבו`}><span aria-hidden="true">👎</span> {dislikes}</span> : null}
  </div>;
}

// Administrator-only: ids of guest messages that were published at once but not
// yet reviewed. Everyone else gets an empty set, so nothing changes for the public.
// Set by the page on every render (messages render beneath it), so a change of
// the set re-renders them without threading a prop through every thread level.
const NO_GUEST_REVIEW = { ids: new Set(), review: null };
const guestReviewHolder = { current: NO_GUEST_REVIEW };
// Staff only: guest messages that can be hidden or whose network can be blocked (community_guest_recent_v1), keyed by message id. Set by the page like the
// guest review above; empty for everyone else and until the server confirms the feature.
const NO_GUEST_MODERATION = { items: new Map(), changed: null };
const guestModerationHolder = { current: NO_GUEST_MODERATION };
// Administrator-only "entered the tree" marker, set by the page like the guest review above.
const NO_TREE_HINTS = { ids: new Set(), toggle: null };
const treeHintHolder = { current: NO_TREE_HINTS };
// ZURIEL: a green dot on the person's own avatar inside the chat, not a banner/count
// at the top. Set by the page on every render, read wherever an author's badge shows.
const NO_ONLINE = new Set();
const onlinePresenceHolder = { current: NO_ONLINE };
// «צוות» chip: ids of moderators/admins, loaded once by the page.
const staffIdsHolder = { current: NO_ONLINE };
// ✓ mark: ids of members an admin verified by hand, loaded once by the page.
const verifiedIdsHolder = { current: NO_ONLINE };

function compactMessageText(body) {
  const plain = plainMessageText(body).trim();
  const lines = plain.split(/\r?\n/);
  if (plain.length <= 520 && lines.length <= 8) return null;
  let preview = lines.slice(0, 8).join("\n");
  if (preview.length > 520) {
    const boundary = preview.slice(0, 521).search(/\s+\S*$/u);
    preview = preview.slice(0, boundary > 0 ? boundary : 520);
  }
  return preview.trimEnd() + "…";
}

function LiveMessage({ row: sourceRow, onReply, accountProfiles, showSource = false, formatDate, linkAuthor = true, portrait, historyAction = null, focused = false, messageActions, sharePath, instance = "", replyInPreview = false }) {
  const actionsLocked = communityActionsLocked(useAuth().isAdmin);
  const guestReview = instance ? NO_GUEST_REVIEW : guestReviewHolder.current;
  const row = { ...sourceRow, ...messageActions?.patches[sourceRow.id] };
  const guestUnreviewed = guestReview.ids.has(sourceRow.id);
  const guestModeration = instance ? NO_GUEST_MODERATION : guestModerationHolder.current;
  const moderationItem = guestModeration.items.get(sourceRow.id);
  const treeHints = instance ? NO_TREE_HINTS : treeHintHolder.current;
  const inTree = treeHints.ids.has(sourceRow.id);
  const permissions = messageActions?.items[row.id];
  const [selection, setSelection] = useState({ principalKey: null, mode: null });
  const editButton = useRef(null);
  const messageBodyRef = useRef(null);
  const messageToggleRef = useRef(null);
  const messageContentId = useId();
  const restoreMessageToggle = useRef(false);
  const [showFullBody, setShowFullBody] = useState(false);
  const preview = useMemo(() => row.body ? compactMessageText(row.body) : null, [row.body]);
  const fullBody = focused || showFullBody;
  useLayoutEffect(() => {
    if (fullBody || !restoreMessageToggle.current) return;
    restoreMessageToggle.current = false;
    focusCommunityReplyToggle(messageToggleRef.current);
  }, [fullBody]);
  const [quoteNotice, setQuoteNotice] = useState("");
  const actor = messageActions?.principalKey || null;
  const mode = actor && selection.principalKey === actor
    && (selection.mode === "edit" && permissions?.canEdit || selection.mode === "delete" && permissions?.canDelete)
    ? selection.mode : null;
  const open = mode => setSelection({ principalKey: actor, mode });
  const close = () => { open(null); requestAnimationFrame(() => editButton.current?.focus()); };
  // replyInPreview: the owner-review preview shows the same reply control although the read-only build locks actions; its composer never sends (RoyalT6Reply2029).
  const canReply = (!actionsLocked || replyInPreview) && typeof onReply === "function" && (row.origin === "openweb" || row.origin === "community_2029");
  // (Only in the royal stream, `instance` set; the classic chat renders exactly as before.) A source message (post, channel update, cipher) is shared at its own public address (`shareHref`, a path on this site); a chat message keeps its thread link.
  const shareUrl = instance && typeof row.shareHref === "string" && /^\/(?!\/)/.test(row.shareHref) ? new URL(row.shareHref, window.location.origin).href : communityMessageShareUrl(window.location.href, sharePath);
  const target = row.targetType === "number" && row.targetId ? `/number/${encodeURIComponent(row.targetId)}`
    : row.targetType === "els" && row.targetId && !(instance && row.origin === "community_2029") ? `/codes/${encodeURIComponent(row.targetId)}`
    : row.targetType === "topic" && row.targetId ? `/topic/${encodeURIComponent(row.targetId)}` : null;
  if (row.isDeleted) return <article id={instance + `message-${row.id}`} className={`sod29-community-thread sod29-community-thread--deleted${focused ? " is-focused" : ""}`} tabIndex={focused ? -1 : undefined}>
    <p className="sod29-community-deleted" role="note">ההודעה נמחקה</p>
  </article>;
  return <article id={instance + `message-${row.id}`} data-community-path={sharePath?.join(",")} data-community-created={row.createdAt} className={`sod29-community-thread${focused ? " is-focused" : ""}${guestUnreviewed ? " is-guest-unreviewed" : ""}`} data-guest-unreviewed={guestUnreviewed ? "true" : undefined} tabIndex={focused ? -1 : undefined}>
    {guestUnreviewed ? <div className="sod29-community-guest-review" role="group" aria-label="הודעת אורח שטרם נבדקה"><span>הודעת אורח · פורסמה ועדיין לא נבדקה</span>
      <button type="button" className="sod29-community-text-action" onClick={() => guestReview.review(sourceRow.id, "approve")}>אישור</button>
      <button type="button" className="sod29-community-text-action" onClick={() => guestReview.review(sourceRow.id, "hide")}>הסתרה</button></div> : null}
    <div className="sod29-community-author"><LiveAuthor row={row} accountProfiles={accountProfiles} formatDate={formatDate} linkAuthor={linkAuthor} portrait={portrait} /></div>
    {row.postLink?.label ? <p className="sod29-community-from-post"><Link to={row.postLink.href}>מתוך {row.postLink.label}: {row.postLink.title} ←</Link></p> : row.postLink ? <p className="sod29-community-from-post"><Link to={row.postLink.href}>מתוך הפוסט: {row.postLink.title} ←</Link></p> : null}
    {row.editedAt ? <p className="sod29-community-edited">נערך · {bilingualDateLabel(row.editedAt) || "תאריך לא זמין"}</p> : null}
    {showSource ? <div className="sod29-community-activity-source">{sourceLabels[row.origin] || "תרומה"}{row.parentId ? " · תגובה" : ""}</div> : null}
    {showSource && row.title && row.title !== row.body ? <h4 className="sod29-community-activity-title" dir="auto">{row.title}</h4> : null}
    {mode === "edit" ? <MessageEditor key={`${actor}:${row.id}`} row={row} actions={messageActions} onCancel={close} onSaved={close} />
      : row.body ? <><div id={messageContentId}>{preview && !fullBody
        ? <div ref={messageBodyRef} className="sod29-community-body" dir="auto"><MessageNumbersText text={preview} /></div>
        : <CommunityMessageContent text={row.body} bodyRef={messageBodyRef} skipImages />}</div>
        <CommunityMessageImages2029 text={plainMessageText(row.body)} />
        {preview && !focused ? <button ref={messageToggleRef} type="button" className="sod29-community-replies-toggle" aria-expanded={fullBody} aria-controls={messageContentId} onClick={() => { restoreMessageToggle.current = fullBody; setShowFullBody(!fullBody); }}>{fullBody ? "צמצום ההודעה" : "קריאת ההודעה המלאה"}</button> : null}</> : instance && row.media ? null : <p className="sod29-community-missing-parent">תוכן הודעת המקור אינו זמין; התגובות הציבוריות נשמרו בשרשור.</p>}
    {/* a message that carries its own picture or video (a source message: group, channel): shown whole, the same player the group stream uses */}
    {instance && row.media && mode !== "edit" ? <GroupSourceMedia item={{ media: row.media, sourceGroupLabel: row.sourceLabel }} /> : null}
    <div className="sod29-community-thread-actions">
      {canReply ? <button type="button" className="sod29-community-action sod29-community-reply-action" onClick={() => onReply(row)}><ReplyIcon2029 /><span className="sod29-community-action-label">השב</span></button> : null}
      {canReply && mode !== "edit" && row.body ? <button type="button" className="sod29-community-action" aria-label="ציטוט מההודעה" title="ציטוט מההודעה" onPointerDown={event => event.preventDefault()} onMouseDown={event => event.preventDefault()} onClick={() => {
        const quote = selectedMessageQuote(window.getSelection(), messageBodyRef.current);
        if (!quote) { setQuoteNotice("סמנו משפט בהודעה, עד 600 תווים, ואז לחצו על ציטוט."); return; }
        setQuoteNotice(""); onReply({ ...row, quote });
      }}><QuoteIcon2029 /><span className="sod29-community-action-label" aria-hidden="true">ציטוט</span></button> : null}
      <LiveLike row={row} readOnly={Boolean(instance && PUBLIC_READING_RELEASE)} />
      {shareUrl ? <ShareActions type="community_message" entityId={row.id} url={shareUrl} title="הודעה בקהילת סוד 1820" sourceSurface="community_thread_2029" variant="icon" iconLabel="שיתוף הודעה" iconCopiedLabel="הקישור להודעה הועתק" appearance="quiet" force /> : null}
      {historyAction}
      {showSource && target ? <Link to={target}>לתרומה המלאה ←</Link> : null}
      {canReply && !replyInPreview && shareUrl && mode !== "edit" ? <CommunityPersonalActions2029 key={`${row.id}:${messageActions?.principalKey || "guest"}`} row={row} rootId={sharePath[0]} href={new URL(shareUrl).pathname + new URL(shareUrl).search} /> : null}
      {treeHints.toggle && (row.origin === "openweb" || row.origin === "community_2029") ? <button type="button" className="sod29-community-manage-action" data-tree-hint-toggle={inTree ? "remove" : "enter"} aria-pressed={inTree} onClick={() => treeHints.toggle(sourceRow.id, inTree ? "remove" : "enter")}>{inTree ? "הוצאה מהעץ" : "הכנסה לעץ"}</button> : null}
      {permissions?.state === "ready" && permissions.canEdit && mode !== "edit" ? <button type="button" ref={editButton} className="sod29-community-manage-action" onClick={() => open("edit")}>עריכה</button> : null}
      {permissions?.state === "ready" && permissions.canDelete && !mode ? <button type="button" className="sod29-community-manage-action" onClick={() => open("delete")}>מחיקה</button> : null}
    </div>
    <div className="sod29-community-reply-slot" data-reply-slot={row.id} />
    {moderationItem ? <Suspense fallback={null}><GuestMessageModeration2029 item={moderationItem} unreviewed={guestUnreviewed} onChanged={guestModeration.changed} /></Suspense> : null}
    {quoteNotice ? <p className="sod29-community-edited" role="status">{quoteNotice}</p> : null}
    {permissions?.reason === "source_requires_review" ? <p className="sod29-community-edited">עדכון המקור דורש בדיקה.</p> : null}
    {mode === "delete" ? <MessageConfirm key={`${actor}:${row.id}`} row={row} actions={messageActions} onCancel={close} onDone={close} /> : null}
  </article>;
}

// Server counts for the given roots, keeping the same object when nothing changed (no re-render).
function mergeKnownReplyCounts(existing, counts) {
  return Object.keys(counts).every((id) => existing[id] === counts[id]) ? existing : { ...existing, ...counts };
}

function ReplyToggle({ buttonRef, count, expanded, childrenId, loading, onClick, newReplies = 0, resurfaced = false }) {
  const summary = count == null ? "תגובות" : count === 1 ? "תגובה אחת" : `${count.toLocaleString("he-IL")} תגובות`;
  const update = newReplies === 1 ? "תגובה חדשה" : newReplies > 1 ? `${newReplies.toLocaleString("he-IL")} תגובות חדשות`
    : resurfaced ? "השרשור התעדכן" : "";
  return <button ref={buttonRef} type="button" className="sod29-community-replies-toggle" aria-expanded={expanded}
    aria-controls={childrenId} aria-label={update ? `${summary}, ${update}` : summary} disabled={!expanded && loading} onClick={onClick}>
    {summary} <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
    {update ? <span className="sod29-community-reply-indicator" aria-hidden="true">●</span> : null}
  </button>;
}

export function LiveThread({ row, instance = "", onReply, accountProfiles, replyCounts, onRepliesLoaded, refreshToken, ancestors = [], focusPath = [], messageActions, newReplies = null, onReplyCountKnown, threadTotal = null, resurfaced = false }) {
  const focusIndex = focusPath.indexOf(row.id);
  const focusChildId = focusIndex >= 0 ? focusPath[focusIndex + 1] || null : null;
  const focused = focusPath.length > 0 && focusPath[focusPath.length - 1] === row.id;
  const rootPreview = ancestors.length === 0 && !focusChildId;
  const [expanded, setExpanded] = useState(Boolean(focusChildId) || rootPreview);
  const [replies, setReplies] = useState([]);
  const [replyTotal, setReplyTotal] = useState(null);
  const [nextReplyOffset, setNextReplyOffset] = useState(0);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [focusAttempt, setFocusAttempt] = useState(0);
  const replyReadRef = useRef(false), probeVersion = useRef(null);
  const replyAnchorRef = useRef(null);
  const replyToggleRef = useRef(null);
  const restoreReplyToggle = useRef(false);
  const groupRef = useRef(null), previewRequested = useRef(false), previewInRange = useRef(false);
  const knownCount = replyCounts[row.id];
  const count = replyTotal ?? knownCount;
  const visibleCount = ancestors.length === 0 && threadTotal != null ? Math.max(count ?? 0, threadTotal - 1) : count;
  const canExpand = visibleCount > 0 || replies.length > 0 || newReplies?.count > 0;
  const childrenId = instance + `community-replies-${row.id}`;

  useEffect(() => {
    if (!focusChildId) return undefined;
    let active = true;
    setExpanded(true); setLoadingReplies(true); setReplyError(""); setReplies([]); setReplyTotal(null);
    fetchCommunityReply(row.id, focusChildId).then((reply) => {
      if (!active) return;
      if (!reply) { setReplyError("התגובה המבוקשת אינה ציבורית או אינה זמינה."); return; }
      setReplies([reply]); setReplyTotal(1); setNextReplyOffset(1); onRepliesLoaded([reply]);
    }).catch(() => { if (active) setReplyError("לא הצלחנו לטעון את התגובה המבוקשת."); })
      .finally(() => { if (active) setLoadingReplies(false); });
    return () => { active = false; };
  }, [focusChildId, focusAttempt, onRepliesLoaded, row.id]);
  useLayoutEffect(() => {
    if (!focused) return;
    const target = document.getElementById(instance + `message-${row.id}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center", behavior: "auto" });
  }, [focused, instance, row.id]);

  const loadReplies = async (offset = 0, limitHint = null) => {
    if (replyReadRef.current) return;
    replyReadRef.current = true;
    setLoadingReplies(true); setReplyError("");
    try {
      const page = await fetchCommunityReplies(row.id, { offset, limit: limitHint ?? (offset ? undefined : Math.max(20, Math.min(100, nextReplyOffset))) });
      const lineage = new Set([...ancestors, row.id]);
      const visible = page.rows.filter((item) => !lineage.has(item.id));
      replyAnchorRef.current = captureCommunityScrollAnchor(document.getElementById("community-new-chat"));
      const nextReplies = offset ? [...replies, ...visible.filter((item) => !replies.some((existing) => existing.id === item.id))] : mergeCommunityRefreshRows(replies, visible, "oldest", { complete: page.nextOffset >= page.count });
      setReplies(nextReplies);
      setReplyTotal(page.count); probeVersion.current = refreshToken;
      setNextReplyOffset(nextReplies.length);
      onRepliesLoaded(visible);
    } catch { setReplyError("לא הצלחנו לטעון את התגובות."); }
    finally { replyReadRef.current = false; setLoadingReplies(false); }
  };

  // Two direct replies are public reading context. Only visible roots request
  // this preview; nested and remaining replies keep the existing explicit flow.
  useEffect(() => {
    if (!rootPreview || knownCount === 0 && !previewRequested.current) return;
    const show = () => { if (previewRequested.current) return; previewRequested.current = true; loadReplies(0, 2); };
    if (typeof IntersectionObserver === "undefined") { previewInRange.current = true; show(); return; }
    const observer = new IntersectionObserver(entries => {
      previewInRange.current = entries.some(entry => entry.isIntersecting);
      if (previewInRange.current) show();
    // CLS (ZURIEL 18.11.2026): the two-reply preview grows the thread by ~200-460 px. Asked 1,500 px ahead, it lands below the
    // screen, so nothing the reader is looking at moves (live chat, gradual scroll: the preview was the largest shift).
    }, { rootMargin: "1500px 0px" });
    if (groupRef.current) observer.observe(groupRef.current);
    return () => observer.disconnect();
  }, [rootPreview, row.id, knownCount]);

  // The public projection intentionally has no arbitrary child-count endpoint.
  // Probe only a visible closed branch through the existing approved reader;
  // an unknown leaf is never advertised as having replies.
  useEffect(() => {
    if (rootPreview || focusChildId || expanded || probeVersion.current === refreshToken) return undefined;
    let active = true, started = false;
    const probe = () => {
      if (started) return; started = true; probeVersion.current = refreshToken;
      fetchCommunityReplies(row.id, { limit: 1 }).then(page => {
        if (!active) return;
        const total = page.count;
        if (total == null) return;
        setReplyTotal(total); setReplies(page.rows); setNextReplyOffset(page.nextOffset);
        onReplyCountKnown?.(row.id, total);
      }).catch(() => { /* keep unknown; retry on the next visible feed refresh */ });
    };
    if (typeof IntersectionObserver === "undefined") probe();
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) probe();
    }, { rootMargin: "100px" });
    if (groupRef.current) observer?.observe(groupRef.current);
    return () => { active = false; observer?.disconnect(); };
  }, [rootPreview, focusChildId, expanded, refreshToken, row.id, onReplyCountKnown]);

  const toggleReplies = () => {
    if (expanded) { restoreReplyToggle.current = true; setExpanded(false); return; }
    setExpanded(true);
    if (!replies.length) loadReplies(); else onRepliesLoaded(replies);
  };
  useLayoutEffect(() => {
    if (expanded || !restoreReplyToggle.current) return;
    restoreReplyToggle.current = false;
    focusCommunityReplyToggle(replyToggleRef.current);
  }, [expanded]);
  useEffect(() => { if (expanded && !focusChildId && !document.hidden && (!rootPreview || previewRequested.current && previewInRange.current)) loadReplies(0, rootPreview ? Math.max(2, Math.min(100, nextReplyOffset)) : null); }, [refreshToken, focusChildId]);
  useLayoutEffect(() => { restoreCommunityScrollAnchor(replyAnchorRef.current); replyAnchorRef.current = null; }, [replies]);

  return <div ref={groupRef} className="sod29-community-thread-group" data-thread-level={ancestors.length}>
    <LiveMessage row={row} instance={instance} accountProfiles={accountProfiles} focused={focused}
      onReply={instance && onReply ? reply => onReply(reply, [...ancestors, row.id]) : onReply}
      messageActions={messageActions} sharePath={[...ancestors, row.id]} />
    {canExpand ? <div className="sod29-community-thread-context">
      <ReplyToggle buttonRef={replyToggleRef} count={visibleCount} expanded={expanded} childrenId={childrenId}
        loading={loadingReplies} onClick={toggleReplies} newReplies={newReplies?.count} resurfaced={resurfaced} />
    </div> : null}
    <div id={childrenId} className="sod29-community-replies" role="group" aria-label={`תגובות להודעה של ${row.authorName}`} hidden={!expanded || !replies.length && !replyError && !loadingReplies}>
      {replyError ? <p role="alert">{replyError} <button type="button" onClick={() => focusChildId ? setFocusAttempt(value => value + 1) : loadReplies(nextReplyOffset)}>ניסיון נוסף</button></p> : null}
      {loadingReplies && !replies.length ? <p role="status">טוען תגובות…</p> : null}
      {expanded && replies.map((reply) => <LiveThread instance={instance} key={reply.id} row={reply} onReply={onReply} accountProfiles={accountProfiles} replyCounts={replyCounts} onRepliesLoaded={onRepliesLoaded} refreshToken={refreshToken} ancestors={[...ancestors, row.id]} focusPath={focusPath} messageActions={messageActions} onReplyCountKnown={onReplyCountKnown} />)}
      {expanded && !focusChildId && replyTotal != null && nextReplyOffset < replyTotal ? <button type="button" className="sod29-community-more-replies" disabled={loadingReplies} onClick={() => loadReplies(nextReplyOffset)}>{loadingReplies ? "טוען…" : replyTotal - nextReplyOffset === 1 ? "תגובה נוספת אחת" : `עוד ${replyTotal - nextReplyOffset} תגובות`}</button> : null}
    </div>
  </div>;
}

const EMPTY_PROFILE_ROWS = Object.freeze([]);
const NO_ACCOUNT_PROFILES = {};
const formatActivityDate = (value) => bilingualDateLabel(value) || "תאריך לא זמין";
const countLabel = (value) => Number(value).toLocaleString("he-IL");

// One corpus-search hit. Its replies open IN PLACE, under the hit, with the reader's scroll position kept (same reader and anchor helpers as a feed thread);
// there is no separate thread view to land in. Direct links (?thread / ?reply / ?path) are untouched: they still open the full thread.
function SearchHit({ row, accountProfiles, onReply, messageActions, replyCounts, onRepliesLoaded, refreshToken, onReplyCountKnown }) {
  const [state, setState] = useState("idle");
  const [replies, setReplies] = useState([]);
  const [total, setTotal] = useState(null);
  const hitRef = useRef(null), anchorRef = useRef(null), toggleRef = useRef(null), restoreToggle = useRef(false);
  const childrenId = `search-replies-${row.id}`;
  const load = async (offset = 0) => {
    anchorRef.current = captureCommunityScrollAnchor(hitRef.current);
    setState("loading");
    try {
      const page = await fetchCommunityReplies(row.id, { offset, limit: 20 });
      const visible = page.rows.filter(item => item.id !== row.id);
      setReplies(current => offset ? [...current, ...visible.filter(item => !current.some(existing => existing.id === item.id))] : visible);
      setTotal(page.count); onRepliesLoaded(visible); setState("open");
    } catch { setState("error"); }
  };
  useLayoutEffect(() => { if (state === "loading") return; restoreCommunityScrollAnchor(anchorRef.current); anchorRef.current = null; }, [replies, state]);
  useLayoutEffect(() => { if (state === "idle" && restoreToggle.current) { restoreToggle.current = false; focusCommunityReplyToggle(toggleRef.current); } }, [state]);
  const opened = state === "open" || state === "loading" && replies.length > 0;
  const toggle = () => { if (opened) { anchorRef.current = captureCommunityScrollAnchor(hitRef.current); restoreToggle.current = true; setReplies([]); setState("idle"); } else load(0); };
  return <div className="sod29-community-search-hit" ref={hitRef}>
    <LiveMessage row={row} accountProfiles={accountProfiles} showSource onReply={onReply} formatDate={formatActivityDate} messageActions={messageActions} />
    <div className="sod29-community-search-hit-open">
      {(total ?? replyCounts[row.id]) !== 0 ? <ReplyToggle buttonRef={toggleRef} count={total ?? replyCounts[row.id]}
        expanded={opened} childrenId={childrenId} loading={state === "loading"} onClick={toggle} /> : null}
      {state === "error" ? <span role="alert"> לא הצלחנו לטעון את התגובות.</span> : null}
    </div>
    {state === "open" ? <div id={childrenId} className="sod29-community-replies">
      {replies.length ? replies.map(reply => <LiveThread key={reply.id} row={reply} onReply={onReply} accountProfiles={accountProfiles} replyCounts={replyCounts} onRepliesLoaded={onRepliesLoaded} refreshToken={refreshToken} ancestors={[row.id]} messageActions={messageActions} onReplyCountKnown={onReplyCountKnown} />) : <p className="sod29-community-end">אין תגובות ציבוריות להודעה הזו.</p>}
      {total != null && replies.length < total ? <button type="button" className="sod29-community-more-replies" onClick={() => load(replies.length)}>{total - replies.length === 1 ? "תגובה נוספת אחת" : `עוד ${total - replies.length} תגובות`}</button> : null}
    </div> : null}
  </div>;
}

// Controlled, embeddable author activity. Same LiveMessage/ReactionBar rows as the community feed;
// the parent owns reading and state. Totals render only when supplied.
// Test seam only (real-browser tests mount these two parts without the page's network and auth): not used by the app.
// The one message component, also used by the royal preview (tour 6) over proven threads of mail and community messages.
export { LiveMessage };
export const LiveMessageForTest = LiveMessage;
export const SearchHitForTest = SearchHit;
export const guestModerationHolderForTest = guestModerationHolder;

export function PublicCommunityActivity2029({ portrait, renderHistoryAction, rows = [], count = null, loading = false, error = "", onRetry, hasMore = false, onLoadMore, loadingMore = false, fullHref = "", firstAt = null, likesTotal = null, likesSource = null, itemLabel = "הודעות", onReply, onMessagesChanged }) {
  const messageActions = useCommunityMessageActions2029(rows, onMessagesChanged);
  const firstLabel = firstAt ? bilingualDateLabel(firstAt) : "";
  const facts = [count != null ? `${countLabel(count)} ${itemLabel}` : "", firstLabel ? `הודעה מתועדת בצ׳אט מאז ${firstLabel}` : "", likesTotal != null ? `👍 ${countLabel(likesTotal)} ${likesSource === "verified_archive_profile_baseline" ? "לייקים בפרופיל המקור" : "לייקים בהודעות"}` : ""].filter(Boolean);
  return <div id="messages" style={{ scrollMarginTop: 90 }} className={`sod29-community-profile${loadingMore || (loading && !rows.length) ? " is-loading-page" : ""}`} aria-busy={loading || loadingMore}>
    {facts.length || fullHref ? <div className="sod29-community-profile-section">
      {facts.length ? <div><p>{facts.join(" · ")}</p></div> : null}
      {fullHref ? <Link className="sod29-community-secondary" to={fullHref}>לעמוד הכותב המלא בקהילה ←</Link> : null}
    </div> : null}
    {error ? <p role="alert">{error}{onRetry ? <> <button type="button" onClick={onRetry}>ניסיון נוסף</button></> : null}</p> : null}
    {loading && !rows.length ? <p className="sod29-community-end" role="status">טוען הודעות…</p> : null}
    {messageActions.principalKey && messageActions.state === "unavailable" ? <p role="status">אפשרויות העריכה אינן זמינות כרגע. <button type="button" className="sod29-community-secondary" onClick={messageActions.retry}>ניסיון נוסף</button></p> : null}
    <div className="sod29-community-feed">{rows.map((row) => <LiveMessage key={row.id} row={row} historyAction={renderHistoryAction?.(row)} accountProfiles={NO_ACCOUNT_PROFILES} showSource onReply={onReply} formatDate={formatActivityDate} linkAuthor={false} portrait={row.matchesProfile ? portrait : null} messageActions={messageActions} />)}</div>
    {!loading && !error && !rows.length ? <p className="sod29-community-end">אין הודעות ציבוריות משויכות.</p> : null}
    {/* Each page has its own control. Don't move the previous button across the new rows. */}
    {hasMore && onLoadMore ? <button key={rows.length} className="sod29-community-load" type="button" disabled={loadingMore} onClick={onLoadMore}>{loadingMore ? "טוען…" : "עוד הודעות"}</button> : null}
  </div>;
}

// Whether this browser saw pinned tree hints on its last visit (a per-viewer convenience only; any storage failure means "no").
const TREE_PINS_SEEN_KEY = "sod29.community.treePinsSeen";
function treePinsLastSeen() { try { return globalThis.localStorage?.getItem(TREE_PINS_SEEN_KEY) === "1"; } catch { return false; } }
function rememberTreePins(seen) { try { if (seen) globalThis.localStorage?.setItem(TREE_PINS_SEEN_KEY, "1"); else globalThis.localStorage?.removeItem(TREE_PINS_SEEN_KEY); } catch { /* private mode */ } }

export default function CommunityLive2029({ statistics, leadingContent = null, trailingContent = null, canonicalPath = "/community/chat" }) {
  const palette = use2029Palette();
  const { user, profile, isAdmin, canModerateGuests, loading: authLoading, verified: authVerified } = useAuth();
  const actionsLocked = communityActionsLocked(isAdmin);
  const location = useLocation(), navigate = useNavigate();
  const [params] = useSearchParams();
  // קהילת הרמז (preview build only): the same chat over the same threads, the feed read from the places of the site. Dead code in every other build.
  const remez = import.meta.env.VITE_REMEZ_PREVIEW === "true" && remezScopeOf(params);
  const readFeed = useCallback(args => import.meta.env.VITE_REMEZ_PREVIEW === "true" && remez
    ? import("../../lib/community/communityRemezFeed2029.js").then(module => module.fetchRemezArchivePage(args)) : fetchCommunityArchivePage(args), [remez]);
  const readingLocation = useRef({ params, hash: location.hash });
  readingLocation.current = { params, hash: location.hash };
  const setParams = useCallback((next, options) => {
    const current = readingLocation.current;
    navigate(communityChatHref(typeof next === "function" ? next(current.params) : next, current.hash), options);
  }, [navigate]);
  const claimId = params.get("claim") || "";
  const memberId = claimId ? "" : canonicalCommunityAuthorKey(params.get("member") || "");
  const cardId = memberId || claimId ? "" : canonicalCommunityAuthorKey(params.get("memberCard") || "");
  const reading = useCommunityReadingPosition2029({ auth: { user, loading: authLoading, verified: authVerified }, active: !memberId && !claimId && !cardId, enabled: PUBLIC_READING_PRODUCTION_ARTIFACT });
  // Old exact Contributor links share the newer account's single public URL.
  // Preserve all other reading/query state when replacing a historical link.
  useEffect(() => {
    const oldMember = params.get("member");
    const oldCard = params.get("memberCard");
    if (claimId || !((oldMember && oldMember !== canonicalCommunityAuthorKey(oldMember))
      || (oldCard && oldCard !== canonicalCommunityAuthorKey(oldCard)))) return;
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const key of ["member", "memberCard"]) {
        const value = next.get(key);
        if (value) next.set(key, canonicalCommunityAuthorKey(value));
      }
      return next;
    }, { replace: true });
  }, [claimId, params, setParams]);
  const selectedAuthorId = memberId || cardId;
  const threadIdParam = params.get("thread") || "";
  const replyIdParam = params.get("reply") || "";
  const threadPathParam = params.get("path") || "";
  const threadFocus = useMemo(() => normalizeCommunityThreadFocus({ threadId: threadIdParam, replyId: replyIdParam, path: threadPathParam }), [threadIdParam, replyIdParam, threadPathParam]);
  const hasThreadRequest = ["thread", "reply", "path"].some(key => params.has(key));
  const personalThreadReturn = personalMessagesReturnHref(params.get("returnTo"));
  const feedParams = new URLSearchParams(params);
  for (const key of ["thread", "reply", "path", "member", "memberCard", "claim", "returnTo"]) feedParams.delete(key);
  const threadReturnHref = personalThreadReturn || communityReadingReturnHref(params.get("returnTo"))
    || communityChatHref(feedParams, location.hash.startsWith("#message-") ? "" : location.hash);
  const fullThreadParams = new URLSearchParams(params);
  for (const key of ["reply", "path", "member", "memberCard", "claim"]) fullThreadParams.delete(key);
  fullThreadParams.set("returnTo", threadReturnHref);
  const fullThreadHref = communityChatHref(fullThreadParams, threadFocus ? `#message-${threadFocus.threadId}` : "");
  const [rows, setRows] = useState([]);
  const [nextOffset, setNextOffset] = useState(0);
  const [total, setTotal] = useState(remez ? 0 : COMMUNITY_ARCHIVE_TOTAL);
  const [loading, setLoading] = useState(true);
  const [feedSettled, setFeedSettled] = useState(false);
  const [error, setError] = useState("");
  const query = params.get("q") || "";
  const setQuery = value => setParams(current => { const next = new URLSearchParams(current); if (value) next.set("q", value); else next.delete("q"); return next; }, { replace: true });
  const sort = ["newest", "oldest", "liked"].includes(params.get("sort")) ? params.get("sort") : "newest";
  // Keep the loaded date window when switching to likes, including after a
  // reload. The public reader continues to receive only its supported sorts.
  const fetchSort = sort === "oldest" || sort === "liked" && params.get("sourceSort") === "oldest" ? "oldest" : "newest";
  const draftCache = useCommunityDraft2029({ auth: { user, loading: authLoading, verified: authVerified }, enabled: !actionsLocked });
  const { draft, setDraft, replyTo, setReplyTo } = draftCache;
  const [attachments, setAttachments] = useState([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [publishedFeedRefresh, setPublishedFeedRefresh] = useState(0);
  // Guests can keep a draft and publish it after signing in.
  const [joinOpen, setJoinOpen] = useState(false);
  const guestMustJoin = !user?.id || user.is_anonymous === true;
  const guestPublishing = useRef(false);
  const [guestPending, setGuestPending] = useState(() => []);
  const guestUnreviewedIds = useMemo(() => new Set(guestPending.map(item => item.id)), [guestPending]);
  const [guestModerationItems, setGuestModerationItems] = useState(() => NO_GUEST_MODERATION.items);
  const [moderationVersion, setModerationVersion] = useState(0);
  const guestReviewRead = useRef(0);
  // null = the pinned strip is still loading and its place is kept. S-59 (25.11.2026): the place is kept only when this browser last saw pins;
  // with no pins (the usual case: none exist) the reserved strip collapsed on every visit and the composer and the feed jumped 58 px.
  const [treeHints, setTreeHints] = useState(() => treePinsLastSeen() ? null : []);
  const [treeHintRefresh, setTreeHintRefresh] = useState(0);
  // On demand (S-64): a browser that has seen pins here before still reads them at once (its strip place is reserved); a first-time or no-pins visitor
  // reads them when the visitor engages or dwells, so an entrance that leaves within seconds makes no call. The admin toggle reloads at once.
  const engaged = useEngagedOrDwell();
  useEffect(() => {
    if (!engaged && !treeHintRefresh && !treePinsLastSeen()) return undefined;
    let live = true;
    const settle = items => { if (!live) return; rememberTreePins(items.length > 0); setTreeHints(items); };
    fetchTreeHints({ limit: 20, href: window.location.href }).then(items => settle(items || [])).catch(() => settle([]) /* the pinned strip is optional */);
    return () => { live = false; };
  }, [treeHintRefresh, engaged]);
  const toggleTreeHint = useCallback(async (id, action) => {
    // The numbers are not built into a dedicated form yet (no live recognition feature
    // reads them today) - this prompt is the minimal way to mark them now.
    let numbers;
    if (action === "enter") {
      const typed = window.prompt("מספרים שהרמז הזה עוסק בהם (אופציונלי, מופרדים בפסיק, למשל 77):", "");
      if (typed === null) return;
      numbers = parseTreeHintNumbers(typed);
    }
    try { await setTreeHint(id, action, { numbers }); setTreeHintRefresh(value => value + 1); setNotice(action === "enter" ? "ההודעה נכנסה לעץ ונעוצה בראש הצ׳אט." : "ההודעה הוצאה מהעץ."); }
    catch { setNotice("הפעולה על רמז העץ לא הושלמה. נסו שוב."); }
  }, []);
  const treeHintControl = useMemo(() => ({ ids: new Set((treeHints || []).map(item => item.id)), toggle: isAdmin && user ? toggleTreeHint : null }), [treeHints, isAdmin, user, toggleTreeHint]);
  // Online now: a green dot on a person's own avatar, not a banner/count (ZURIEL 8.11.2026).
  // A signed-in member pings every ~45s while this page is open and visible; everyone
  // (members and guests) reads the short public list and sees the dot wherever that
  // person's avatar appears in the chat.
  const [onlineIds, setOnlineIds] = useState(() => new Set());
  const [staffIds, setStaffIds] = useState(() => NO_ONLINE);
  const [verifiedIds, setVerifiedIds] = useState(() => NO_ONLINE);
  useEffect(() => { let alive = true; fetchCommunityVerifiedIds().then(ids => { if (alive && ids.length) setVerifiedIds(new Set(ids)); }).catch(() => {}); return () => { alive = false; }; }, []);
  useEffect(() => { if (!engaged) return undefined; let alive = true; fetchCommunityStaffIds().then(ids => { if (alive && ids.length) setStaffIds(new Set(ids)); }).catch(() => {}); return () => { alive = false; }; }, [engaged]);
  useEffect(() => {
    if (!user) return undefined;
    const ping = () => { if (!document.hidden) pingCommunityPresence().catch(() => {}); };
    ping();
    const timer = setInterval(ping, COMMUNITY_PRESENCE_PING_MS);
    document.addEventListener("visibilitychange", ping);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", ping); };
  }, [user?.id]);
  useEffect(() => {
    if (!engaged) return undefined;
    let alive = true;
    const load = () => { fetchCommunityPresenceOnline().then(list => { if (alive) setOnlineIds(new Set(list.map(person => person.id))); }).catch(() => {}); };
    load();
    const stop = visibleInterval(load, 60000);   // only while the tab is visible; one read at once when it returns after a full minute away
    return () => { alive = false; stop(); };
  }, [engaged]);
  const refreshGuestUnreviewed = useCallback(async () => {
    if (!canModerateGuests || !user) { setGuestPending(current => current.length ? [] : current); return; }
    const request = ++guestReviewRead.current;
    try { const items = await fetchGuestUnreviewed({ href: window.location.href }); if (request === guestReviewRead.current) setGuestPending(items); } catch { /* moderator hint only */ }
  }, [canModerateGuests, user?.id]);
  const reviewGuest = useCallback(async (id, action) => {
    try { await reviewGuestMessage(id, action); setGuestPending(current => current.filter(item => item.id !== id)); if (action === "hide") { setThreadRefresh(value => value + 1); setPublishedFeedRefresh(value => value + 1); } }
    catch { setNotice("הפעולה על הודעת האורח לא הושלמה. נסו שוב."); }
  }, []);
  const guestReview = useMemo(() => ({ ids: guestUnreviewedIds, review: reviewGuest }), [guestUnreviewedIds, reviewGuest]);
  // Staff-only read of the recent guest messages (the same RPC the on-message actions need). Until the approved SQL is applied it fails quietly and nothing shows.
  useEffect(() => {
    if (!canModerateGuests || !user) { setGuestModerationItems(current => current.size ? NO_GUEST_MODERATION.items : current); return undefined; }
    let live = true;
    import("../../lib/community/communityNetBlocksApi.js").then(api => api.fetchRecentGuestMessages({ limit: 100 }))
      .then(items => { if (live) setGuestModerationItems(new Map(items.map(item => [item.id, item]))); })
      .catch(() => { if (live) setGuestModerationItems(NO_GUEST_MODERATION.items); });
    return () => { live = false; };
  }, [canModerateGuests, user?.id, moderationVersion, publishedFeedRefresh]);
  const onModerationChanged = useCallback(() => { setModerationVersion(value => value + 1); setThreadRefresh(value => value + 1); setPublishedFeedRefresh(value => value + 1); }, []);
  const guestModeration = useMemo(() => ({ items: guestModerationItems, changed: onModerationChanged }), [guestModerationItems, onModerationChanged]);
  const { typingPeople, notifyTyping } = useCommunityTyping2029({ enabled: !actionsLocked && !memberId && !claimId });
  const composerPrincipal = actionsLocked || guestMustJoin ? null : user.id;
  const activeComposerPrincipal = useRef(composerPrincipal);
  activeComposerPrincipal.current = composerPrincipal;
  useLayoutEffect(() => {
    setAttachments([]); setNotice(""); setAttachmentError(""); setSending(false);
    setComposerExpanded(false);
  }, [composerPrincipal]);
  const [authorPage, setAuthorPage] = useState(null);
  const currentAuthorPage = authorPage?.authorKey === cardId ? authorPage : null;
  const profileRows = currentAuthorPage?.rows || EMPTY_PROFILE_ROWS;
  const profileCount = currentAuthorPage?.count;
  const profileLoading = Boolean(cardId && !currentAuthorPage);
  const profileError = currentAuthorPage?.error;
  const [authorSummary, setAuthorSummary] = useState(null);
  const [resolvedWriter, setResolvedWriter] = useState(null);
  const [writerCard, setWriterCard] = useState(null);
  const [writerCardRevision, setWriterCardRevision] = useState(0);
  const [accountProfiles, setAccountProfiles] = useState({});
  const [replyCounts, setReplyCounts] = useState({});
  const [threadRefresh, setThreadRefresh] = useState(0);
  const onMessageChanged = useCallback(() => setThreadRefresh(value => value + 1), []);
  const messageActions = useCommunityMessageActions2029(rows, onMessageChanged);
  const [focusedThread, setFocusedThread] = useState(null);
  const [threadTotals, setThreadTotals] = useState({});
  const [resurfacedRoots, setResurfacedRoots] = useState({});
  const threadTotalsRef = useRef({});
  const [focusedThreadState, setFocusedThreadState] = useState("idle");
  const requestedReplyCounts = useRef(new Set());
  const composerRef = useRef(null);
  const compactComposer = !actionsLocked;
  const composerOpen = composerExpanded || draft.length > 0 || attachments.length > 0 || Boolean(replyTo) || draftCache.reattach;
  const composerProfile = profile?.id === user?.id ? profile : null;
  const visibleAccountProfiles = useMemo(() => composerProfile?.id ? {
    ...accountProfiles,
    [composerProfile.id]: { display_name: composerProfile.display_name, username: composerProfile.username, avatar_url: accountProfiles[composerProfile.id]?.avatar_url },
  } : accountProfiles, [accountProfiles, composerProfile]);
  useLayoutEffect(() => {
    if (!composerRef.current) return;
    composerRef.current.style.height = "auto";
    composerRef.current.style.height = `${Math.max(48, Math.min(composerRef.current.scrollHeight, 224))}px`;
  }, [draft, user?.id]);
  // Only real keystrokes count as typing: a draft restored from the device must not announce anyone.
  const onDraftChange = value => { setDraft(value); if (typeof value === "string" && plainMessageText(value).trim()) notifyTyping(user ? profile?.display_name || profile?.username || null : null); };
  const attachmentRef = useRef(null);
  const cardCloseRef = useRef(null);
  const streamRequestRef = useRef(0);
  const feedReadRef = useRef(null);
  const feedStateRef = useRef(null);
  const feedAnchorRef = useRef(null);
  const profileReturnAnchor = useRef(null);
  const loadedFeedSort = useRef(null);
  const loadedPublishedFeedRefresh = useRef(0);
  feedStateRef.current = { rows, loading, sending };
  const loadThreadTotals = useCallback(async (roots, isCurrent, raisedRoots = []) => {
    try {
      const totals = await fetchCommunityThreadTotals(roots);
      if (!isCurrent()) return;
      const previous = threadTotalsRef.current;
      if (Object.keys(totals).every(id => previous[id] === totals[id])) return;
      const resurfaced = raisedRoots.filter(id => previous[id] != null && totals[id] > previous[id]);
      if (resurfaced.length) setResurfacedRoots(current => ({ ...current, ...Object.fromEntries(resurfaced.map(id => [id, true])) }));
      const next = { ...previous, ...totals };
      threadTotalsRef.current = next;
      setThreadTotals(next);
    } catch { /* Keep the last confirmed totals when the public reader is unavailable. */ }
  }, []);

  const loadPage = useCallback(async (offset = 0, replace = false) => {
    const request = ++streamRequestRef.current;
    setLoading(true); setError("");
    const previousRead = feedReadRef.current;
    const read = (async () => {
      if (previousRead) await previousRead.catch(() => {});
      if (request !== streamRequestRef.current) return null;
      return readFeed({ deferPostLinks: true, offset, limit: COMMUNITY_FEED_PAGE_SIZE, sort: fetchSort });
    })();
    feedReadRef.current = read;
    try {
      const page = await read;
      if (request !== streamRequestRef.current) return;
      // Counts that arrive with the page render with it: a thread's replies control is there at its first paint (no layout shift).
      if (page.replyCounts) setReplyCounts((existing) => mergeKnownReplyCounts(existing, page.replyCounts));
      setRows((current) => replace ? page.rows : [...current, ...page.rows.filter((item) => !current.some((existing) => existing.id === item.id))]);
      // Post attribution is optional. Do not block first paint, author reads or replies on it.
      page.postLinks?.then(linked => {
        const links = new Map(linked.filter(row => row.postLink).map(row => [row.id, row.postLink]));
        if (!links.size) return;
        const originals = new Set(page.rows);
        setRows(current => current.map(row => originals.has(row) && links.has(row.id)
          ? { ...row, postLink: links.get(row.id) } : row));
      });
      setNextOffset(page.nextOffset);
      if (page.count != null) setTotal(page.count);
      void loadThreadTotals(page.rows, () => request === streamRequestRef.current);
      loadedFeedSort.current = fetchSort + (remez ? "|remez" : "");
    } catch {
      if (request !== streamRequestRef.current) return;
      setError("לא הצלחנו לטעון את השיחות כרגע.");
    } finally {
      if (feedReadRef.current === read) feedReadRef.current = null;
      if (request === streamRequestRef.current) { setLoading(false); setFeedSettled(true); }
    }
  }, [fetchSort, loadThreadTotals, readFeed]);

  useEffect(() => {
    if (!feedSettled || !(window.location.hash === "#legacy-chat" || /spot_?im|openweb/i.test(window.location.search))) return undefined;
    // The source is mounted immediately; when the first feed completes, its
    // height can move the source below the initial hash position.
    const frame = requestAnimationFrame(() => document.getElementById("legacy-chat")?.scrollIntoView({ block: "start", behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [feedSettled]);

  useEffect(() => {
    // ResearchProvider replaces its pending subtree when the principal resolves.
    // Keep the loading shell, but never mount actionable rows in that disposable tree.
    if (authLoading || memberId || claimId || hasThreadRequest || loadedFeedSort.current === fetchSort + (remez ? "|remez" : "") && loadedPublishedFeedRefresh.current === publishedFeedRefresh) return;
    loadedPublishedFeedRefresh.current = publishedFeedRefresh;
    loadPage(0, true);
    return () => { streamRequestRef.current++; };
  }, [authLoading, loadPage, memberId, claimId, fetchSort, hasThreadRequest, publishedFeedRefresh, remez]);
  useEffect(() => {
    setFocusedThread(null);
    if (authLoading) return undefined;
    if (!threadFocus) { setFocusedThreadState(hasThreadRequest ? "not_found" : "idle"); return undefined; }
    let active = true;
    setFocusedThreadState("loading");
    fetchCommunityThread(threadFocus.threadId).then((thread) => {
      if (!active) return;
      setFocusedThread(thread);
      if (thread) void attachCommunityPostLinks([thread]).then(([linked]) => {
        if (active && linked?.postLink) setFocusedThread(current => current === thread ? linked : current);
      });
      setFocusedThreadState(thread ? "ready" : "not_found");
    }).catch(() => { if (active) setFocusedThreadState("error"); });
    return () => { active = false; };
  }, [authLoading, threadFocus, hasThreadRequest]);
  useEffect(() => {
    if (!focusedThread || focusedThread.id !== threadFocus?.threadId) return undefined;
    let active = true;
    void loadThreadTotals([focusedThread], () => active);
    return () => { active = false; };
  }, [focusedThread, threadFocus, loadThreadTotals, threadRefresh]);
  useLayoutEffect(() => { restoreCommunityScrollAnchor(feedAnchorRef.current); feedAnchorRef.current = null; }, [rows]);
  useLayoutEffect(() => {
    if (!memberId && profileReturnAnchor.current) {
      restoreCommunityScrollAnchor(profileReturnAnchor.current);
      profileReturnAnchor.current = null;
    }
  }, [memberId]);
  useEffect(() => {
    if (memberId || claimId || cardId || hasThreadRequest) return undefined;
    let active = true;
    const stop = startCommunityRefresh({ refresh: async () => {
      const current = feedStateRef.current;
      if (current.loading || current.sending || !current.rows.length || feedReadRef.current) return;
      const request = streamRequestRef.current;
      const read = readFeed({ limit: COMMUNITY_FEED_PAGE_SIZE, sort: fetchSort });
      feedReadRef.current = read;
      try {
        const page = await read;
        if (!active || document.hidden || request !== streamRequestRef.current) return;
        const previous = feedStateRef.current.rows;
        const merged = mergeCommunityRefreshRows(previous, page.rows, fetchSort, { complete: page.count != null && page.nextOffset >= page.count, preserveFeedOrder: true });
        const positions = new Map(previous.map((item, index) => [item.id, index]));
        const raisedRoots = fetchSort === "newest" ? page.rows.filter((item, index) => positions.get(item.id) > index).map(item => item.id) : [];
        if (page.replyCounts) setReplyCounts((existing) => mergeKnownReplyCounts(existing, page.replyCounts));
        if (merged !== feedStateRef.current.rows) {
          feedAnchorRef.current = captureCommunityScrollAnchor(document.getElementById("community-new-chat"));
          setRows(merged);
          setNextOffset(merged.length);
        }
        if (page.count != null) setTotal(page.count);
        // Open threads refresh through the same approved-reply reader. Closed
        // threads need only one bounded count read for this public feed page.
        // The feed page carries them when the database does (above); otherwise one bounded count read, as before.
        let counts = null;
        if (!page.replyCounts) {
          try { counts = await fetchCommunityReplyCounts(page.rows.map((item) => item.id)); }
          catch { /* An unavailable count is unknown; visible approved replies can still refresh. */ }
        }
        if (!active || document.hidden || request !== streamRequestRef.current) return;
        if (counts) setReplyCounts((existing) => mergeKnownReplyCounts(existing, counts));
        void loadThreadTotals(page.rows, () => active && !document.hidden && request === streamRequestRef.current, raisedRoots);
        setThreadRefresh((value) => value + 1);
      } finally { if (feedReadRef.current === read) feedReadRef.current = null; }
    }});
    return () => { active = false; stop(); };
  }, [fetchSort, memberId, claimId, cardId, hasThreadRequest, loadThreadTotals, readFeed]);
  // Same title and description the server sends, so the tab and what a crawler renders match. The bare page was indexed and
  // brings search traffic, so it stays indexable; any query string (thread, member, search...) is a variant and stays out.
  useEffect(() => { applySeo({ fullTitle: COMMUNITY_CHAT_SEO_TITLE, title: "צ'אט הקהילה", description: "שיחות, שאלות וגילויים בקהילת SOD1820.", path: canonicalPath, noindex: location.search !== "" }); }, [canonicalPath, location.search]);
  // Corpus-wide search: from two characters the query goes to the server, which
  // searches every public message and reply (not only the loaded pages). If the
  // server function is unavailable the page falls back to filtering what is loaded.
  const searchText = query.trim();
  const searchLength = [...searchText].length;
  const serverSearchWanted = searchLength >= COMMUNITY_SEARCH_MIN_LENGTH && searchLength <= COMMUNITY_SEARCH_MAX_LENGTH;
  const [search, setSearch] = useState({ query: "", status: "idle", rows: [], count: null, nextOffset: 0, loadingMore: false });
  const [searchRetry, setSearchRetry] = useState(0);
  const searchRequestRef = useRef(0);
  useEffect(() => {
    const request = ++searchRequestRef.current;
    if (authLoading || !serverSearchWanted) { setSearch(current => current.status === "idle" ? current : { query: "", status: "idle", rows: [], count: null, nextOffset: 0, loadingMore: false }); return undefined; }
    setSearch({ query: searchText, status: "loading", rows: [], count: null, nextOffset: 0, loadingMore: false });
    const timer = setTimeout(async () => {
      try {
        const page = await searchCommunityMessages(searchText);
        if (request !== searchRequestRef.current) return;
        setSearch(page ? { query: searchText, status: "ready", rows: page.rows, count: page.count, nextOffset: page.nextOffset, loadingMore: false }
          : { query: searchText, status: "unavailable", rows: [], count: null, nextOffset: 0, loadingMore: false });
      } catch {
        if (request === searchRequestRef.current) setSearch({ query: searchText, status: "error", rows: [], count: null, nextOffset: 0, loadingMore: false });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [authLoading, searchText, serverSearchWanted, searchRetry]);
  const searchMoreAvailable = search.status === "ready" && search.count != null && search.nextOffset < search.count;
  const loadMoreSearch = async () => {
    if (!searchMoreAvailable || search.loadingMore) return;
    const request = searchRequestRef.current;
    setSearch(current => ({ ...current, loadingMore: true, moreFailed: false }));
    try {
      const page = await searchCommunityMessages(search.query, { offset: search.nextOffset });
      if (request !== searchRequestRef.current) return;
      if (!page) { setSearch(current => ({ ...current, loadingMore: false, moreFailed: true })); return; }
      setSearch(current => ({ ...current, loadingMore: false,
        rows: [...current.rows, ...page.rows.filter(item => !current.rows.some(existing => existing.id === item.id))],
        nextOffset: page.nextOffset,
        // An empty page means the end, whatever the first-page total said.
        count: page.nextOffset === current.nextOffset ? current.nextOffset : current.count }));
    } catch {
      if (request === searchRequestRef.current) setSearch(current => ({ ...current, loadingMore: false, moreFailed: true }));
    }
  };
  const serverSearchActive = serverSearchWanted && search.status !== "unavailable";
  // Hits get the same owner/admin edit and delete permissions as feed messages.
  useEffect(() => { if (search.rows.length) messageActions.register(search.rows); }, [search.rows, messageActions.register]);

  useEffect(() => {
    const ids = [...new Set([cardId.startsWith("user:") ? cardId.slice(5) : null, ...[...profileRows, ...search.rows].flatMap(row => [row.authorUserId, row.linkedUserId])].filter(Boolean))];
    if (!ids.length) return undefined;
    let active = true;
    fetchLinkedAccountProfiles(ids, { publicOnly: true }).then((accounts) => { if (active) setAccountProfiles((current) => ({ ...current, ...accounts })); }).catch(() => {});
    return () => { active = false; };
  }, [cardId, profileRows, search.rows, writerCardRevision]);
  const onReplyCountKnown = useCallback((id, count) => setReplyCounts(current => current[id] === count ? current : { ...current, [id]: count }), []);
  const onRepliesLoaded = useCallback((items) => {
    messageActions.register(items);
    const ids = [...new Set(items.map((item) => item.id).filter((id) => !requestedReplyCounts.current.has(id)))];
    if (ids.length) {
      ids.forEach((id) => requestedReplyCounts.current.add(id));
      fetchCommunityReplyCounts(ids).then((counts) => setReplyCounts((current) => ({ ...current, ...counts })))
        .catch(() => ids.forEach((id) => requestedReplyCounts.current.delete(id)));
    }
    const accountIds = [...new Set(items.flatMap((item) => [item.authorUserId, item.linkedUserId]).filter(Boolean))];
    if (accountIds.length) fetchLinkedAccountProfiles(accountIds, { publicOnly: true }).then((accounts) => setAccountProfiles((current) => ({ ...current, ...accounts }))).catch(() => {});
  }, [messageActions.register]);
  const lastFeedRead = useRef([]);
  useEffect(() => {
    const previous = lastFeedRead.current;
    lastFeedRead.current = rows;
    if (previous.length === rows.length && rows.every((row, i) => row === previous[i] ||
      (row.postLink && row.id === previous[i].id && !previous[i].postLink && row.authorKey === previous[i].authorKey))) return;
    onRepliesLoaded(rows);
  }, [rows, onRepliesLoaded]);
  useEffect(() => { if (focusedThread) onRepliesLoaded([focusedThread]); }, [focusedThread?.id, focusedThread?.authorKey, onRepliesLoaded]);

  useEffect(() => {
    if (!cardId) { setAuthorPage(null); return; }
    let active = true;
    fetchCommunityAuthorPage(cardId, { limit: 5 }).then((page) => {
      if (active) setAuthorPage({ authorKey: cardId, rows: page.rows, count: page.count });
    }).catch(() => {
      if (active) setAuthorPage({ authorKey: cardId, error: "לא הצלחנו לטעון את עמוד הכותב." });
    });
    return () => { active = false; };
  }, [cardId, threadRefresh, publishedFeedRefresh]);

  useEffect(() => {
    if (!selectedAuthorId || memberId) return;
    let active = true;
    fetchCommunityAuthorSummary(selectedAuthorId).then((summary) => { if (active) setAuthorSummary({ authorKey: selectedAuthorId, summary }); }).catch(() => {});
    return () => { active = false; };
  }, [selectedAuthorId, memberId, threadRefresh, publishedFeedRefresh]);

  useEffect(() => {
    if (!selectedAuthorId || memberId) return undefined;
    let active = true;
    resolveCommunityWriter(selectedAuthorId).then((found) => { if (active) setResolvedWriter({ authorKey: selectedAuthorId, writer: found }); }).catch(() => {});
    return () => { active = false; };
  }, [selectedAuthorId, memberId]);

  const writer = resolvedWriter?.authorKey === cardId ? resolvedWriter.writer : null;
  useEffect(() => {
    if (!cardId || !writer?.href) return undefined;
    let active = true;
    const key = decodeURIComponent(writer.href.split("/").at(-1));
    import("../contributor2029/loadPublicContributor2029.js")
      .then(({ loadPublicContributorCard2029 }) => loadPublicContributorCard2029(key))
      .then((card) => { if (active) setWriterCard({ authorKey: cardId, card }); })
      .catch(() => {});
    return () => { active = false; };
  }, [cardId, writer, writerCardRevision]);

  useEffect(() => {
    if (!cardId) return;
    cardCloseRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event) => { if (event.key === "Escape") closeCard(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [cardId]);

  const searchScopeNote = serverSearchActive
    ? search.status === "loading" ? "מחפש בכל השיחות והתגובות…"
      : search.status === "error" ? "החיפוש אינו זמין כרגע. אפשר לנסות שוב בעוד רגע."
        : search.count === 1 ? "נמצאה תוצאה אחת בכל השיחות והתגובות." : search.count != null ? `נמצאו ${countLabel(search.count)} תוצאות בכל השיחות והתגובות, מהחדש לישן.` : "תוצאות מכל השיחות והתגובות, מהחדש לישן."
    : searchText && searchLength < COMMUNITY_SEARCH_MIN_LENGTH ? "הקלידו לפחות שני תווים כדי לחפש בכל השיחות. בינתיים מוצגות התאמות מתוך ההודעות שכבר נטענו."
      : searchText ? "החיפוש בכל הארכיון אינו זמין כרגע; מוצגות התאמות מתוך ההודעות שכבר נטענו."
        : sort === "liked" ? "לפי מספר הלייקים, מתוך ההודעות שכבר נטענו בלבד." : "אפשר לחפש בכל השיחות והתגובות בארכיון.";
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("he");
    const visible = rows.filter((row) => row.isDeleted || row.body || replyCounts[row.id] > 0);
    const matching = needle ? visible.filter((row) => `${row.authorName} ${plainMessageText(row.body)}`.toLocaleLowerCase("he").includes(needle)) : visible;
    return sort === "liked" ? [...matching].sort(compareCommunityLikedRows) : matching;
  }, [query, rows, replyCounts, sort]);
  const baseline = VERIFIED_ARCHIVE_PROFILES[selectedAuthorId];
  const profileSummary = authorSummary?.authorKey === cardId ? authorSummary.summary : {};
  const linkedAccountId = selectedAuthorId?.startsWith("user:") ? selectedAuthorId.slice(5) : profileRows.find((row) => row.linkedUserId)?.linkedUserId || baseline?.accountUserId;
  const linkedAccount = linkedAccountId ? visibleAccountProfiles[linkedAccountId] : null;
  const publicWriterCard = writerCard?.authorKey === cardId ? writerCard.card : null;
  const writerActivity = publicWriterCard ? [
    [publicWriterCard.posts, "פוסטים"],
    [publicWriterCard.ciphers, "צפנים"],
    [publicWriterCard.contributions, "תרומות"],
    [publicWriterCard.signedPassages, "פרסומים עם קטע חתום"],
  ].filter(([count]) => count > 0).map(([count, label]) => `${countLabel(count)} ${label}`).join(" · ") : "";
  const memberName = publicSpeakerName((baseline?.preferredPublicName && baseline.name) || publicWriterCard?.name || linkedAccount?.display_name || baseline?.name || linkedAccount?.username || profileRows[0]?.authorName || "חבר הקהילה");
  const isOwner = Boolean(user?.id && (linkedAccountId === user.id || selectedAuthorId === `user:${user.id}`));

  const closeProfile = () => setParams((current) => {
    const next = new URLSearchParams(current);
    for (const key of ["member", "section", "item", "page", "format"]) next.delete(key);
    return next;
  });
  const closeCard = () => setParams((current) => { const next = new URLSearchParams(current); next.delete("memberCard"); return next; });
  const writerHref = () => {
    const back = new URLSearchParams(params); back.delete("memberCard"); back.delete("member");
    const query = back.toString();
    return communityWriterHref(writer, communityChatHref(query, location.hash), window.location.origin);
  };
  const openFullProfile = () => {
    profileReturnAnchor.current = captureCommunityScrollAnchor(document.getElementById("community-new-chat"));
    setParams((current) => { const next = new URLSearchParams(current); next.set("member", selectedAuthorId); next.delete("memberCard"); return next; });
  };
  // "השב" opens THE one composer (one draft, one state) in the slot directly under the answered message; with no slot on screen it stays at its place.
  // The slot is looked up after the DOM exists (never while rendering: a static render has no document to ask), and again whenever the page re-renders, so a re-mounted message never leaves the composer in a detached node.
  const [replySlot, setReplySlot] = useState(null);
  useLayoutEffect(() => {
    const next = replyTo?.id ? [...document.querySelectorAll("[data-reply-slot]")].find((el) => el.dataset.replySlot === replyTo.id) || null : null;
    setReplySlot((current) => (current === next ? current : next));
  });
  const placeComposer = (node) => (replySlot && replySlot.isConnected ? createPortal(node, replySlot) : node);
  const startReply = (row) => {
    if (actionsLocked) return;
    if (row.quote) {
      const next = appendMessageQuote(draft, row.quote);
      if (plainMessageText(next).length > 1500 || next.length > 5000) { setNotice("אין מספיק מקום בטיוטה לציטוט הזה."); return; }
      setDraft(next);
    }
    setReplyTo(row); setComposerExpanded(true); requestAnimationFrame(() => {
      const editor = composerRef.current; editor?.focus({ preventScroll: true });
      if (row.quote && editor) { const range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); }
    });
  };
  // A visitor without an account cannot upload files (storage accepts members only). The button explains it and
  // offers the one-step signup instead of staying disabled and silent.
  const [guestAttachHint, setGuestAttachHint] = useState(false);
  const clickAttach = () => {
    if (guestMustJoin) { setGuestAttachHint(true); setComposerExpanded(true); return; }
    attachmentRef.current?.click();
  };
  const pickAttachments = (event) => {
    if (actionsLocked || guestMustJoin) return;
    setComposerExpanded(true);
    setAttachmentError("");
    const selected = Array.from(event.target.files || []);
    if (attachmentRef.current) attachmentRef.current.value = "";
    if (selected.length + attachments.length > COMMUNITY_ATTACHMENT_MAX_FILES) { setAttachmentError(`אפשר לצרף עד ${COMMUNITY_ATTACHMENT_MAX_FILES} קבצים להודעה.`); return; }
    try {
      selected.forEach(validateCommunityAttachment);
      if (selected.length) draftCache.setHasFiles(true);
      setAttachments((current) => [...current, ...selected.map((file) => ({ file, url: null, name: file.name }))]);
    } catch (err) { setAttachmentError(err.message); }
  };
  const submit = async () => {
    if (actionsLocked || authLoading || (!guestMustJoin && !authVerified)) return;
    const body = draft.trim();
    if ((!plainMessageText(draft).trim() && !attachments.length) || !communityShareOwnWords(draft) || sending || replyTo?.draftRestoring || replyTo?.draftUnavailable) return;
    if (guestMustJoin) {
      if (!plainMessageText(draft).trim()) return;
      const saved = stashGuestPost(window.localStorage, { body, parentId: replyTo?.id || null });
      setNotice(saved ? "" : "לא ניתן לשמור את ההודעה במכשיר הזה. הדביקו אותה שוב אחרי ההרשמה.");
      setJoinOpen(true);
      return;
    }
    setSending(true); setNotice(""); setAttachmentError("");
    const principal = composerPrincipal;
    const isCurrent = () => activeComposerPrincipal.current === principal;
    if (!isCurrent()) return;
    try {
      const uploaded = [];
      for (const item of attachments) {
        const result = item.url ? item : await uploadCommunityAttachment(item.file);
        if (!isCurrent()) return;
        uploaded.push(result);
        if (!item.url) setAttachments((current) => current.map((entry) => entry.file === item.file ? { ...entry, ...result } : entry));
      }
      if (!isCurrent()) return;
      await publishCommunityMessage({ body: appendMessageText(body, appendCommunityAttachments("", uploaded)), parentId: replyTo?.id || null, authorName: profile?.display_name || profile?.username || null });
      if (!isCurrent()) return;
      if (replyTo) {
        requestedReplyCounts.current.delete(replyTo.id);
        setReplyCounts((current) => { const next = { ...current }; delete next[replyTo.id]; return next; });
        setThreadRefresh((current) => current + 1);
      }
      draftCache.clear(); setAttachments([]); setComposerExpanded(false); setNotice("ההודעה פורסמה.");
      if (user && !replyTo && !threadFocus) {
        // Show an accepted new root in the newest public window. A retained
        // search (including a different YouTube share token) or old/liked window
        // must not hide it. The feed effect reads after the URL/state commit.
        setParams(current => { const next = new URLSearchParams(current); next.delete("q"); next.delete("sort"); next.delete("sourceSort"); return next; }, { replace: true });
        setPublishedFeedRefresh(value => value + 1);
      } else await loadPage(0, true);
    } catch (error) { if (isCurrent()) setNotice(error?.code === "AUTH_REQUIRED" ? "יש להתחבר מחדש כדי לצרף קבצים. הטיוטה נשמרה." : attachments.length ? "השליחה או העלאת הקובץ נכשלה. הקבצים שנבחרו נשמרו בטיוטה לניסיון חוזר." : "לא הצלחנו לפרסם את ההודעה. הטיוטה נשמרה לניסיון חוזר."); }
    finally { if (isCurrent()) setSending(false); }
  };

  // Admin or community guest moderator: keep the list of unreviewed guest messages current.
  useEffect(() => {
    refreshGuestUnreviewed();
    if (!canModerateGuests || !user) return undefined;
    return visibleInterval(refreshGuestUnreviewed, 30000);   // moderators: only while the tab is visible; refreshed at once when it returns after 30 s away
  }, [refreshGuestUnreviewed, canModerateGuests, user, publishedFeedRefresh, threadRefresh, rows.length]);

  // Completes the guest flow, also after an OAuth redirect: the signed-in account
  // publishes the message that was waiting on this device, exactly once.
  useEffect(() => {
    if (guestMustJoin || !authVerified || authLoading || actionsLocked || guestPublishing.current) return;
    const pending = peekGuestPost(window.localStorage);
    if (!pending) return;
    guestPublishing.current = true;
    const principal = user.id;
    (async () => {
      try {
        await publishCommunityMessage({ body: pending.body, parentId: pending.parentId, authorName: null });
        clearGuestPost(window.localStorage);
        if (activeComposerPrincipal.current !== principal) return;
        setJoinOpen(false); setNotice("נרשמתם לקהילה וההודעה פורסמה.");
        if (pending.parentId) { setThreadRefresh(value => value + 1); await loadPage(0, true); }
        else {
          setParams(current => { const next = new URLSearchParams(current); next.delete("q"); next.delete("sort"); next.delete("sourceSort"); return next; }, { replace: true });
          setPublishedFeedRefresh(value => value + 1);
        }
      } catch {
        // The message stays stored on this device: the next visit retries once.
        if (activeComposerPrincipal.current === principal) setNotice("נרשמתם לקהילה, אבל לא הצלחנו לפרסם את ההודעה. ההודעה נשמרה במכשיר, נסו לרענן את העמוד.");
      } finally { guestPublishing.current = false; }
    })();
  }, [user?.id, guestMustJoin, authVerified, authLoading, actionsLocked]);

  guestReviewHolder.current = guestReview;
  guestModerationHolder.current = guestModeration;
  treeHintHolder.current = treeHintControl;
  onlinePresenceHolder.current = onlineIds;
  staffIdsHolder.current = staffIds;
  verifiedIdsHolder.current = verifiedIds;
  const summary = remez ? <div className="sod29-community-intro-meta sod29-community-intro-count"><span>שיחות מהאתר בקהילת הרמז</span><b>{total}</b></div> : statistics ?? <div className="sod29-community-intro-meta sod29-community-intro-count"><span>הודעות בקהילה ובארכיון</span><ConversationCount /></div>;
  return <Sod2029Shell surface="community" title="הקהילה" introVariant="none" pageOwnsEmblem status="קהילה" symbol="◎">
    {!memberId ? leadingContent : null}
    <main id="community-new-chat" className={`sod29-community sod29-community--artwork${!memberId && !claimId ? " sod29-community--full" : ""}`} data-community-mode="connected-preview" dir="rtl" style={{ "--community-input": `color-mix(in srgb, ${palette.cardRaised} 94%, ${palette.accentText})`, "--community-discovery": palette.accentDiscovery, "--community-depth": palette.accentSecondary, "--community-warm": palette.warmAccent, "--community-success": palette.successText, "--community-action-fill": palette.accentBtn, "--community-danger": palette.dangerText }}>
      {claimId ? actionsLocked ? <FrameState kind="empty" title="קישור החשבון הישן עדיין אינו זמין"><p>ההודעות הציבוריות נשמרו לקריאה. קישור חשבונות דורש את פעולות החשבון הקיימות ואינו פעיל בגרסה זו.</p><Link to={threadReturnHref}>חזרה לשיחות</Link></FrameState> : <LegacyAccountClaim key={claimId} contributorId={claimId} palette={palette} /> : null}
      {!memberId && !claimId ? <header className="sod29-community-intro sod29-page-intro" data-intro-variant="compact">
        <span className="sod29-community-intro-emblem" aria-hidden="true"><NavigationIcon2029 name="community" size={36} /></span>
        <h1>{remez ? "קהילת הרמז" : "צ'אט הקהילה"}</h1>
        <p>{remez ? "החידושים והדיונים מכל רחבי האתר: כל תגובה לצופן, לספר, למספר, לפוסט או למסע, באותו שרשור ובאותה זהות, עם קישור למקום שבו נכתבה." : "שיחות, שאלות וגילויים, פתוח לכולם."}</p>
        {import.meta.env.VITE_REMEZ_PREVIEW === "true" ? <nav className="sod29-community-doors" aria-label="שתי הקהילות">
          <Link to={communityChatHref(withRemezScope(params, false))} aria-current={remez ? undefined : "page"}>צ׳אט הקהילה</Link>
          <Link to={communityChatHref(new URLSearchParams({ scope: "remez" }))} aria-current={remez ? "page" : undefined}>קהילת הרמז</Link>
        </nav> : null}
        <span className="sod29-community-intro-rule" aria-hidden="true" />
        {!hasThreadRequest ? summary : null}
        <details className="sod29-community-head-menu">
          <summary aria-label="חשבון ופעולות הקהילה" title="חשבון ופעולות הקהילה"><NavigationIcon2029 name="menu" size={20} /><span>קהילה וחשבון</span></summary>
          <div className="sod29-community-head-actions">
          {!actionsLocked ? <div className="sod29-community-entry-tools">{user ? <CommunitySignIn compact /> : <div className="sod29-community-auth-buttons" role="group" aria-label="כניסה לקהילה">
            <Link className="r29-btn" to={`/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`}>התחברות</Link>
            <Link className="r29-btn is-primary" to={`/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`}>הרשמה</Link>
          </div>}
            <LegacyAccountClaimEntry rows={rows} onClaimed={messageActions.retry} /></div> : null}
          {!hasThreadRequest && reading.resume ? <div className="sod29-community-reading-tools"><Link className="sod29-community-secondary" to={communityReadingHref(reading.resume)} onClick={reading.requestResume}>להמשיך מאיפה שעצרתי <span aria-hidden="true">←</span></Link></div> : null}
          </div>
        </details>
        {reading.error && reading.resume ? <p className="sod29-community-reading-error" role="status">לא ניתן לעדכן כרגע את מספר התגובות החדשות.</p> : null}
      </header> : null}
      {claimId ? null : memberId ? <Suspense fallback={null}>
        <PublicContributor2029Page communityAuthorKey={memberId}
          entryReturnHref={communityPersonReturnHref(window.location.pathname, params.toString(), window.location.hash)}
          communityOwnProfileHref={!actionsLocked && isOwner ? writerPersonalHref("profile", { returnTo: window.location.pathname + window.location.search }) : null}
          onCommunityReply={actionsLocked ? undefined : (item) => { closeProfile(); startReply(item); }} />
      </Suspense> : <div className="sod29-community-layout"><section className="sod29-community-main" aria-label="מרחב הקהילה">
        <CommunityTreeHints2029 hints={treeHints} />
        {canModerateGuests && user ? <Suspense fallback={null}><CommunityNetBlocksPanel2029 version={moderationVersion} onChanged={onModerationChanged} /></Suspense> : null}
        {messageActions.principalKey && messageActions.state === "unavailable" ? <p role="status">אפשרויות העריכה אינן זמינות כרגע. <button type="button" className="sod29-community-secondary" onClick={messageActions.retry}>ניסיון נוסף</button></p> : null}
        {remez ? <p className="sod29-community-doors-note">כותבים תגובה במקום עצמו (מספר, פוסט, ספר, נושא או מסע). כאן משיבים בשרשור, מסמנים לייק ומשתפים.</p> : !actionsLocked ? placeComposer(<section className="sod29-community-composer" data-compact={compactComposer} data-expanded={composerOpen} aria-label="כתיבת הודעה">
          <label className={compactComposer ? "sod29-community-sr-only" : undefined} htmlFor="community-live-draft">מה תרצו לשתף?</label>
          {replyTo ? <div className="sod29-community-reply-target"><span>תשובה ל{replyTo.authorName}</span><button type="button" onClick={() => setReplyTo(null)}>ביטול תשובה</button></div> : null}
          <div className={compactComposer ? "sod29-community-compose-row" : undefined}>
            {compactComposer ? <Link className="sod29-community-compose-avatar" to={user ? writerPersonalHref("profile", { returnTo: communityAccountReturnHref(window.location) }) : `/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`} aria-label={user ? "הפרופיל שלי" : "התחברות"} title={user ? "החלפת תמונת הפרופיל שלי" : "התחברות"}><UserBadge avatarOnly colorfulFallback online={Boolean(user?.id) && onlinePresenceHolder.current.has(user.id)} fallbackSeed={user?.id ? `user:${user.id}` : "guest"} name={composerProfile?.display_name || composerProfile?.username || undefined} avatarUrl={composerProfile?.avatar_url} />{user ? <span className="sod29-community-avatar-camera" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 5l1-2h6l1 2h4a2 2 0 0 1 2 2v12H2V7a2 2 0 0 1 2-2z"/><circle cx="12" cy="12" r="4"/></svg></span> : null}</Link> : null}
            <div className={compactComposer ? "sod29-community-compose-input" : undefined}>
              <CommunityRichText2029 inputRef={composerRef} id="community-live-draft" value={draft} onChange={onDraftChange} expanded={composerOpen} disabled={sending || authLoading || Boolean(user && !authVerified)} onFocus={() => setComposerExpanded(true)} onKeyDown={event => { if (event.key === "Escape" && !draft && !attachments.length && !replyTo) { setComposerExpanded(false); composerRef.current?.blur(); } }} placeholder={compactComposer ? "הוסף תגובה…" : "כתבו משהו לקהילה…"} />
              {compactComposer ? <button type="button" className="sod29-community-compose-attach" aria-label="צירוף קובץ או סרטון" title="צירוף קובץ או סרטון" aria-describedby={user ? "community-attachment-limits" : undefined} disabled={sending || attachments.length >= COMMUNITY_ATTACHMENT_MAX_FILES} onClick={clickAttach}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21 11-8.5 8.5a6 6 0 0 1-8.5-8.5L14 1a4 4 0 0 1 5.7 5.7L9.5 16.9a2 2 0 0 1-2.8-2.8L16 4.8" /></svg></button> : null}
            </div>
          </div>
          <p className="sod29-community-typing" role="status" aria-live="polite" data-typing={typingLabel(typingPeople) ? "true" : "false"}>{typingLabel(typingPeople)}</p>
          <CommunityMessageContent text={draft} previewsOnly />
          {compactComposer && user ? <span id="community-attachment-limits" className="sod29-community-sr-only">עד 3 קבצים · תמונה עד 8MB · סרטון עד 50MB · גלויים לציבור</span> : null}
          <input ref={attachmentRef} type="file" multiple accept={COMMUNITY_ATTACHMENT_ACCEPT} onChange={pickAttachments} hidden />
          {!compactComposer ? <div className="sod29-community-attachment-toolbar"><button type="button" className="sod29-community-text-action" disabled={sending || attachments.length >= COMMUNITY_ATTACHMENT_MAX_FILES} onClick={clickAttach}>📎 צירוף קובץ או סרטון</button><small>עד 3 קבצים · סרטון עד 50MB, קובץ אחר עד 8MB · גלויים לציבור</small></div> : null}
          {attachments.length ? <ul className="sod29-community-attachment-list">{attachments.map((item, index) => <DraftAttachment key={`${item.file.name}-${index}`} item={item} disabled={sending} onRemove={() => { draftCache.setHasFiles(attachments.length > 1); setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index)); }} />)}</ul> : null}
          {attachmentError ? <p className="sod29-community-status" role="alert">{attachmentError}</p> : null}
          {guestAttachHint && !user ? <p className="sod29-community-status" role="status" data-guest-attach-hint="true">צירוף תמונות וקבצים זמין לחברי הקהילה. <Link to={`/login?returnTo=${encodeURIComponent(communityAccountReturnHref(window.location))}`}>נרשמים בשנייה ←</Link></p> : null}
          {guestMustJoin && !replyTo?.id && (!compactComposer || composerOpen) ? <p className="sod29-community-status" role="note" data-guest-registration-required="true">כדי לפרסם הודעה או תגובה בקהילה, יש להירשם או להתחבר.</p> : null}
          {/* «שתפו בקהילה» (v8 §2): a link to the site needs the person's own words before it is published. */}
          {draft && !communityShareOwnWords(draft) ? <p className="sod29-community-own-words" role="status">כתבו כמה מילים משלכם (מחשבה, שאלה או הסבר) לצד הקישור, ואז אפשר לפרסם.</p> : null}
          {!compactComposer || composerOpen ? <div className="sod29-community-composer-bottom"><small>{plainMessageText(draft).length}/1500</small><div className="sod29-community-composer-actions" data-guest={guestMustJoin ? "true" : undefined}>
            <button type="button" className={guestMustJoin ? "sod29-community-join-link" : "sod29-community-primary"} disabled={(!plainMessageText(draft).trim() && (guestMustJoin || !attachments.length)) || !communityShareOwnWords(draft) || sending || authLoading || (!guestMustJoin && !authVerified) || replyTo?.draftRestoring || replyTo?.draftUnavailable} data-guest-join={guestMustJoin ? "true" : undefined} onClick={submit}>{sending ? "שולח…" : guestMustJoin ? "להירשם ולפרסם בשמי ←" : "פרסום"}</button>
          </div></div> : null}
          {(draft.length > 0 || replyTo || draftCache.reattach) && draftCache.status !== "idle" ? <div className="sod29-community-draft-state" data-draft-state={draftCache.status} role="status">
            <span>{draftCache.status === "unavailable" ? "לא ניתן לשמור את הטיוטה במכשיר הזה כרגע." : draftCache.reattach ? "טיוטת הטקסט שוחזרה. יש לצרף קבצים מחדש." : draftCache.status === "restored" ? "הטיוטה שוחזרה מהמכשיר הזה" : "טיוטה נשמרה במכשיר הזה"}</span>
            <button type="button" className="sod29-community-text-action" disabled={sending} onClick={() => { draftCache.clear(); setAttachments([]); setComposerExpanded(false); }}>מחיקת טיוטה</button>
          </div> : null}
          {replyTo?.draftRestoring ? <p className="sod29-community-status" role="status">בודק את ההודעה שאליה עונים…</p> : null}
          {replyTo?.draftUnavailable ? <p className="sod29-community-status" role="alert">לא ניתן לפתוח את ההודעה שאליה עונים. אפשר לנסות שוב או לבטל את התשובה. <button type="button" className="sod29-community-text-action" onClick={draftCache.retryReply}>ניסיון נוסף</button></p> : null}
          {notice ? <p className="sod29-community-status" role="status">{notice}</p> : null}
          {guestMustJoin && joinOpen ? <div className="sod29-community-guest-join" id="community-guest-join"><p role="status">ההודעה שלכם שמורה. נרשמים בשנייה והיא מתפרסמת מיד.</p><AccountEntry2029 inline returnHref={communityAccountReturnHref(window.location)} /></div> : null}
        </section>) : null}
        {hasThreadRequest ? <section className="sod29-community-focus" aria-labelledby="community-focus-title">
          <header className="sod29-community-focus-head"><div><p>{personalThreadReturn ? "מתוך התגובות אליי" : "הקהילה"}</p><h2 id="community-focus-title">{personalThreadReturn ? "השיחה שבה התקבלה התגובה" : "השיחה המלאה"}</h2></div><div>
            <Link className="sod29-community-secondary" to={threadReturnHref}>{personalThreadReturn ? "חזרה להודעות שלי" : "חזרה לקהילה"}</Link>
            {threadFocus?.replyId ? <Link className="sod29-community-secondary" to={fullThreadHref}>לשרשור המלא</Link> : null}
          </div></header>
          {focusedThreadState === "loading" ? <p role="status">טוען את השיחה…</p> : null}
          {focusedThreadState === "error" ? <FrameState kind="error" title="טעינת השיחה נכשלה"><p>לא הצלחנו לפתוח את השיחה כרגע.</p></FrameState> : null}
          {focusedThreadState === "not_found" ? <FrameState kind="empty" title="השיחה אינה זמינה"><p>ייתכן שהשיחה אינה ציבורית או שהוסרה.</p></FrameState> : null}
          {focusedThread && threadFocus && focusedThread.id === threadFocus.threadId ? <LiveThread key={`${focusedThread.id}:${threadFocus.path.join(",")}`} row={focusedThread} accountProfiles={visibleAccountProfiles} onReply={actionsLocked ? undefined : startReply} replyCounts={replyCounts} onRepliesLoaded={onRepliesLoaded} refreshToken={threadRefresh} focusPath={threadFocus.path} messageActions={messageActions} newReplies={reading.updates[focusedThread.id]} threadTotal={threadTotals[focusedThread.id]} onReplyCountKnown={onReplyCountKnown} /> : null}
        </section> : <>
          <div className="sod29-community-stream-tools">{remez ? null : <label className="sod29-community-search"><span className="sod29-community-sr-only">חיפוש בכל השיחות והתגובות</span><input type="search" value={query} maxLength={COMMUNITY_SEARCH_MAX_LENGTH} onChange={(event) => setQuery(event.target.value)} placeholder="חיפוש בכל השיחות והתגובות" /></label>}
          <section className="sod29-community-feed-controls" aria-label="סידור וסינון השיחות" aria-describedby="community-search-scope">
            <div className="sod29-community-feed-controls-top">
              <label className="sod29-community-sort sod29-community-stream-sort"><span className="sod29-community-sr-only">סדר לפי</span><select value={sort} aria-describedby="community-search-scope" onChange={event => {
                const value = event.target.value;
                setParams(current => {
                  const next = new URLSearchParams(current);
                  if (value === "newest") next.delete("sort"); else next.set("sort", value);
                  if (value === "liked" && fetchSort === "oldest") next.set("sourceSort", "oldest"); else next.delete("sourceSort");
                  return next;
                });
              }}>
                <option value="newest">החדש ביותר</option><option value="oldest">הישן ביותר</option><option value="liked">הכי אהוב</option>
              </select></label>
            </div>
            <div className="sod29-community-feed-filter-chips" role="group" aria-label="סינון שיחות" tabIndex={0}>
              <button type="button" className={`r29-btn ${!query.trim() ? "is-primary" : "is-quiet"}`} aria-pressed={!query.trim()} onClick={() => setQuery("")}>הכול</button>
            </div>
            <p id="community-search-scope" className={`sod29-community-feed-controls-note${!searchText && sort !== "liked" ? " sod29-community-sr-only" : ""}`} role={serverSearchActive ? "status" : undefined}>{searchScopeNote}</p>
          </section></div>
          {error ? <FrameState kind="error" title="טעינת השיחות נכשלה"><p>{error}</p><button type="button" className="sod29-community-secondary" onClick={() => loadPage(0, true)}>ניסיון נוסף</button></FrameState> : null}
          {serverSearchActive ? <>
            {search.status === "error" ? <FrameState kind="error" title="החיפוש נכשל"><p>לא הצלחנו לחפש כרגע.</p><button type="button" className="sod29-community-secondary" onClick={() => setSearchRetry(count => count + 1)}>ניסיון נוסף</button></FrameState> : null}
            {search.status === "loading" ? <p className="sod29-community-end" role="status">מחפש…</p> : null}
            {search.status === "ready" && !search.rows.length ? <FrameState kind="empty" title="לא נמצאו התאמות לחיפוש"><p>חיפשנו בכל השיחות והתגובות בארכיון.</p><button type="button" className="sod29-community-secondary" onClick={() => setQuery("")}>ניקוי החיפוש</button></FrameState> : null}
            <div className="sod29-community-feed sod29-community-search-results">{search.rows.map(row => <SearchHit key={row.id} row={row} accountProfiles={visibleAccountProfiles} onReply={actionsLocked ? undefined : startReply} messageActions={messageActions} replyCounts={replyCounts} onRepliesLoaded={onRepliesLoaded} refreshToken={threadRefresh} onReplyCountKnown={onReplyCountKnown} />)}</div>
            {searchMoreAvailable ? <button className="sod29-community-load" type="button" disabled={search.loadingMore} onClick={loadMoreSearch}>{search.loadingMore ? "טוען…" : "עוד תוצאות"} <span aria-hidden="true">↓</span></button> : null}
            {search.moreFailed ? <p role="alert">לא הצלחנו לטעון תוצאות נוספות. אפשר לנסות שוב.</p> : null}
          </> : <>
          {!error && !loading && !filtered.length ? <FrameState kind="empty" title={query.trim() ? "לא נמצאו התאמות לחיפוש" : "אין הודעות להצגה כרגע"}>{query.trim() ? <><p>החיפוש חל על ההודעות שנטענו בלבד, כי חיפוש בכל הארכיון אינו זמין כרגע.</p><button type="button" className="sod29-community-secondary" onClick={() => setQuery("")}>ניקוי החיפוש</button></> : <p>אפשר לנסות לרענן את השיחות.</p>}</FrameState> : null}
          <div className={`sod29-community-feed${loading && !filtered.length ? " is-initial-loading" : ""}`}>{filtered.map((row) => <LiveThread key={row.id} row={row} accountProfiles={visibleAccountProfiles} onReply={actionsLocked ? undefined : startReply} replyCounts={replyCounts} onRepliesLoaded={onRepliesLoaded} refreshToken={threadRefresh} messageActions={messageActions} newReplies={reading.updates[row.id]} threadTotal={threadTotals[row.id]} resurfaced={sort === "newest" && resurfacedRoots[row.id]} onReplyCountKnown={onReplyCountKnown} />)}</div>
          {nextOffset < total ? <button className="sod29-community-load" type="button" disabled={loading} onClick={() => loadPage(nextOffset, false)}>{loading ? "טוען…" : "עוד הודעות"} <span aria-hidden="true">↓</span></button> : <p className="sod29-community-end">הגעתם לסוף השיחות.</p>}
          </>}
        </>}
      </section></div>}
      {!memberId && !claimId && trailingContent && !hasThreadRequest ? <footer className="sod29-community-public-footer" aria-label="השתתפות בקהילה">
        <a href="#legacy-chat">לצ׳אט הישן ↓</a>
      </footer> : null}
      {cardId ? <div className="sod29-community-card-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCard(); }}>
        <section className="sod29-community-card" role="dialog" aria-modal="true" aria-label={`הודעות של ${memberName}`}>
          <button ref={cardCloseRef} type="button" className="sod29-community-card-close" onClick={closeCard} aria-label="סגירת כרטיס הכותב">×</button>
          <button type="button" className="sod29-community-card-full" onClick={openFullProfile}>כל ההודעות בקהילה ←</button>
          <header className="sod29-community-card-header"><span className="sod29-community-card-avatar-edit"><UserBadge avatarOnly colorfulFallback fallbackSeed={cardId} name={memberName} avatarUrl={publicWriterCard ? publicWriterCard.avatar : linkedAccountId ? linkedAccount?.avatar_url : profileRows[0]?.avatarUrl} fallbackImage={publicWriterCard || linkedAccountId ? null : historicalCommunityAvatar(profileRows[0])} avatarClassName="sod29-community-avatar" />{!actionsLocked ? <QuickProfileAvatar2029 view={{ communityAuthorKey: cardId, canonicalHref: canonicalPath }} onSaved={() => setWriterCardRevision(value => value + 1)} /> : null}</span><h2>{memberName}</h2><CommunityHistorySeal2029 authorKey={selectedAuthorId} />{writer?.isWriter ? <span className="sod29-community-writer-chip">כותב</span> : null}{baseline?.handle ? <p dir="ltr">@{baseline.handle}</p> : null}{profileSummary.firstAt ? <p>הודעה מתועדת בצ׳אט מאז {sinceFormat.format(new Date(profileSummary.firstAt))}</p> : null}{profileSummary.archiveLikes != null ? <strong>👍 {profileSummary.archiveLikes.toLocaleString("he-IL")} לייקים בהודעות</strong> : baseline?.likesLabel ? <strong>👍 התקבלו {baseline.likesLabel} לייקים</strong> : null}</header>
          {writerActivity ? <div className="sod29-community-card-section"><h3>פעילות באתר</h3><span>{writerActivity}</span></div> : null}
          {publicWriterCard?.firstPublicationAt ? <p className="sod29-community-card-note">פרסום מתועד באתר מאז <time dateTime={publicWriterCard.firstPublicationAt}>{sinceFormat.format(new Date(publicWriterCard.firstPublicationAt))}</time></p> : null}
          {baseline?.isPrivate ? <p className="sod29-community-card-note">פרטי הפרופיל פרטיים; ההודעות שכבר פורסמו ציבוריות.</p> : null}
          <div className="sod29-community-card-section"><h3>ההודעות של {memberName}</h3>{!profileLoading && !profileError && Number.isSafeInteger(profileCount) ? <span>{profileCount.toLocaleString("he-IL")} הודעות</span> : null}</div>
          {profileLoading ? <p className="sod29-community-card-note" role="status">טוען הודעות…</p> : null}
          {profileError ? <p className="sod29-community-card-note" role="alert">{profileError}</p> : null}
          <div className="sod29-community-card-messages">{profileRows.slice(0, 4).map((row) => <article key={row.id}><div className="sod29-community-card-meta"><span>{row.origin === "openweb" ? `הצ׳אט הוותיק · ${row.authorName}` : "הקהילה"}</span><CommunityMessageTime2029 value={row.createdAt} /></div><p dir="auto">{plainMessageText(row.body)}</p><div>{legacyLikeCount(row.reactions) > 0 ? <span>👍 {legacyLikeCount(row.reactions)}</span> : null}{row.parentId ? <span>תגובה בצ׳אט</span> : null}</div></article>)}</div>
          {!profileLoading && !profileRows.length && !profileError ? <p className="sod29-community-card-note">אין הודעות ציבוריות לכותב זה.</p> : null}
          {writer ? <Link className="sod29-community-card-full sod29-community-card-writer" to={writerHref()}>{writer.isWriter ? "לדף הכותב ←" : "לדף הפרופיל ←"}</Link> : null}
        </section>
      </div> : null}
    </main>
    {!memberId && !claimId && !hasThreadRequest ? trailingContent : null}
  </Sod2029Shell>;
}
