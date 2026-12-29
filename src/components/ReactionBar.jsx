import React, { useEffect, useId, useRef, useState } from "react";
import StepArrow2029 from "./experience2029/StepArrow2029.jsx";
import { TYPEFACE } from "../lib/designTokens.js";
import { use2029Palette } from "../lib/palette2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { getVisitorId } from "../lib/tracking.js";
import { supabase } from "../lib/supabase.js";
import { loadLikeSummary, forgetLikeSummary, likerAccount } from "../lib/community/communityLikeSummaries.js";
import { commitReactionMutation, isReactionBoostMap } from "../lib/reactionMutation.js";
import WaitingLine from "./WaitingLine.jsx";

// 👍 ReactionBar — ריאקציות לתרומת-מחקר. עמודת reactions jsonb: { "👍": ["uid|v:visitor", …] }.
// toggle דרך RPC (per-user/visitor), עדכון אופטימי. פתוח גם לאורח (v:<visitor>). מקור-אמת אחד.
// 👑 בוסט-אדמין: reaction_boosts jsonb { "👍": N } — מונה נוסף שרק אדמין מעלה (admin_boost_reaction).
//    סך-התצוגה = אורך-המערך + הבוסט → «רק אני כמנהל יכול לתת יותר מלייק אחד». האכיפה בשרת (role=admin).
// variant: undefined=בר מלא (5 אימוג'ים) · "compact"=סיכום קריא-בלבד · "row"=לייק לשורת-פיד ודיסלייק לקהילה.
const EMOJIS = ["👍", "💡", "🔥", "🙏", "✨"];
const COMMUNITY_LIKER_PAGE_SIZE = 30;
const COMMUNITY_LIKER_GUEST = "אורח";   // the reader labels every like without an account receipt (guests, historic) with this word; it never carries an identity
const COMMUNITY_LIKER_STACK = 4;       // avatars shown in the overlapping row; the rest are a "+N"

// One read of the liker list. Deploy order: the client ships first, so PGRST202 = the reader is not applied yet.
// `accounts` is optional: today's reader returns names only (initial-letter circles); a reader that also returns a public avatar_url per name gets pictures with no client change.
async function readLikerList(id, page) {
  try {
    const { data, error } = await supabase.rpc("community_like_accounts_v1", { p_id: id, p_page: page });
    const missing = error?.code === "PGRST202";
    const valid = !missing && !error && Array.isArray(data?.names) && data.names.every(name => typeof name === "string")
      && Number.isSafeInteger(data.total) && data.total >= 0 && typeof data.liked_by_me === "boolean";
    if (!valid) return { data: null, missing, failed: true };
    const rich = Array.isArray(data.accounts) && data.accounts.length === data.names.length ? data.accounts : null;
    const accounts = data.names.map((name, index) => likerAccount(name, rich?.[index]?.avatar_url));
    return { data: { ...data, accounts }, missing: false, failed: false };
  } catch {
    return { data: null, missing: false, failed: true };
  }
}

function LikerAvatar({ account, size = 24, P, ringed = false }) {
  const [broken, setBroken] = useState(false);
  const guest = account.name === COMMUNITY_LIKER_GUEST;
  const initial = guest ? "" : ([...account.name.trim()][0] || "");
  const base = { width: size, height: size, minWidth: size, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", overflow: "hidden", boxSizing: "border-box",
    boxShadow: ringed ? `0 0 0 2px ${P.pageBg}` : "none", border: guest ? `1px dashed ${P.border}` : "none", background: guest ? "transparent" : P.cardSoft, color: P.ink, fontFamily: TYPEFACE.ui, fontSize: Math.round(size * 0.5), fontWeight: 700, lineHeight: 1 };
  if (account.avatar && !broken) return <span style={base} aria-hidden="true"><img src={account.avatar} alt="" width={size} height={size} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} style={{ width: size, height: size, objectFit: "cover", display: "block" }} /></span>;
  return <span style={base} aria-hidden="true">{initial}</span>;
}

function ThumbOutline({ down = false }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={down ? { transform: "rotate(180deg)" } : undefined} aria-hidden="true"><path d="M7 10H3v11h4M7 10l5-7c1.5 0 2 1 1.6 2.6L13 9h6a2 2 0 0 1 2 2.5l-1.7 7.9A2 2 0 0 1 17.3 21H7V10Z" /></svg>;
}

// Controlled design preview: never mount live auth/visitor/RPC behavior for fixtures.
export default function ReactionBar(props) {
  if (props.preview) {
    const { count, selected, onToggle, iconOnly = false } = props.preview;
    return <button type="button" className="sod29-community-like" aria-pressed={selected} aria-label={selected ? "ביטול לייק לדוגמה" : "אהבתי · לדוגמה"} onClick={onToggle}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10H3v11h4M7 10l5-7c1.5 0 2 1 1.6 2.6L13 9h6a2 2 0 0 1 2 2.5l-1.7 7.9A2 2 0 0 1 17.3 21H7V10Z" /></svg>
      {!iconOnly ? <span>אהבתי</span> : null}{Number.isFinite(count) ? <span className="sod29-community-like-count">{count}</span> : null}
    </button>;
  }
  return <LiveReactionBar {...props} />;
}

function LiveReactionBar({ id, reactions = {}, boosts = {}, compact = false, variant, allowBoost = true, allowDislike = false, requireAccount = false, repeatable = false, rowAppearance }) {
  const P = use2029Palette();
  const { user, verified, isAdmin } = useAuth();
  const registered = Boolean(user?.id && user.is_anonymous !== true && verified);
  const myKey = user?.id || (repeatable ? "community-guest" : ("v:" + getVisitorId()));
  const [rx, setRx] = useState(reactions || {});
  const [bx, setBx] = useState(boosts || {});   // 👑 בוסטים (אדמין)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorId = useId();
  const likersId = useId();
  const likeListButton = useRef(null);
  const [likersOpen, setLikersOpen] = useState(false);
  const [likerPage, setLikerPage] = useState(0);
  const [likerRevision, setLikerRevision] = useState(0);
  const [likers, setLikers] = useState(null);
  const [summary, setSummary] = useState(null);   // page 0 of the list: feeds the avatar row even while the open list shows another page
  const [likersLoading, setLikersLoading] = useState(false);
  const [likersFailed, setLikersFailed] = useState(false);
  const [likersMissing, setLikersMissing] = useState(false);   // the list reader is not applied yet (PGRST202): likes keep today's anonymous path
  const wrapperRef = useRef(null);
  const [inView, setInView] = useState(false);   // the liker summary is read only for rows that reach the screen
  const principal = useRef(null);
  const identity = `${id}:${myKey}`;
  principal.current = identity;
  useEffect(() => {
    principal.current = identity;
    setRx(reactions || {}); setBx(boosts || {}); setBusy(false); setError("");
    setLikersOpen(false); setLikerPage(0); setLikers(null); setSummary(null);
    return () => { principal.current = null; };
  }, [identity]);

  useEffect(() => {
    if (!repeatable || variant !== "row") return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver !== "function") { setInView(true); return; }
    // Keep the same first batch below the public frame, including before the lazy ticker mounts.
    const slot = node.closest(".sod29-root")?.querySelector(".sod29-discovery-slot.expanded");
    // Only the in-flow mobile rail displaces rows. Desktop stories sit in a sticky side column.
    const rail = node.closest(".sod29-content")?.querySelector(":scope > .og29-slot");
    const railHeight = rail && getComputedStyle(rail).position !== "sticky" ? rail.offsetHeight : 0;
    const extra = slot ? Math.max(0, Math.ceil(parseFloat(getComputedStyle(slot).minHeight) || 0) - 46) : 0;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setInView(true); observer.disconnect(); } }, { rootMargin: `200px 200px ${200 + extra + railHeight}px` });
    // On a phone the row's wrappers are display:contents (they take no box, so nothing would ever "intersect"): watch the first ancestor that has one.
    let target = node;
    while (target.getClientRects().length === 0 && target.parentElement) target = target.parentElement;
    observer.observe(target);
    return () => observer.disconnect();
  }, [repeatable, variant, identity]);

  // Names can exist only for likes made on the site (community_likes); the archive's own count (likes) never has any, so it neither reads nor reserves a line.
  const communityLikes = Math.max(0, Number(rx?.community_likes) || 0);
  const summaryWanted = repeatable && variant === "row" && inView && (registered || communityLikes > 0);
  // Row summary (avatars, my like): one batched read for all rows on screen, never one request per message.
  useEffect(() => {
    if (!summaryWanted) return;
    let current = true;
    loadLikeSummary(id, myKey).then(result => { if (current && result.status === "ok") setSummary(result.data); });
    return () => { current = false; };
  }, [id, identity, summaryWanted, likerRevision]);
  // The full list: only while it is open.
  useEffect(() => {
    if (!repeatable || !likersOpen) return;
    let current = true;
    setLikersLoading(true);
    setLikersFailed(false);
    readLikerList(id, likerPage).then(result => {
      if (!current) return;
      setLikersMissing(result.missing);
      setLikers(result.data);
      setLikersFailed(result.failed);
      setLikersLoading(false);
    });
    return () => { current = false; };
  }, [id, identity, repeatable, likersOpen, likerPage, likerRevision]);

  const boostOf = (e) => Number(bx[e]) || 0;
  // OpenWeb's imported archive stores its historical 👍 count in reactions.likes.
  // Display imported likes, existing per-identity reactions and the explicit
  // additive Community counter without rewriting either older baseline.
  const historicalLikes = Number(rx?.likes) > 0 ? Number(rx.likes) : 0;
  const addedLikes = Math.max(0, Number(rx?.community_likes) || 0);
  const historicalDislikes = Number(rx?.dislikes) > 0 ? Number(rx.dislikes) : 0;
  const addedDislikes = Math.max(0, Number(rx?.community_dislikes) || 0);
  const count = (e) => (Array.isArray(rx[e]) ? rx[e].length : 0)
    + (e === "👍" ? historicalLikes + addedLikes : e === "👎" ? historicalDislikes + addedDislikes : 0) + boostOf(e);
  const mine = (e) => repeatable
    ? (e === "👎" && rx.community_disliked_by_me === true) || (e === "👍" && likers?.liked_by_me === true)
    : Array.isArray(rx[e]) && rx[e].includes(myKey);

  const toggle = async (e) => {
    const dislike = repeatable && e === "👎";
    if (busy || !id || (requireAccount && !user) || (dislike && (!registered || mine(e)))) return;
    const owner = principal.current;
    const current = () => principal.current === owner;
    setBusy(true);
    setError("");
    // A member's like is a direct on/off toggle. Its direction comes from the member's own state; when the row has not read it yet (not scrolled to, slow), read it now, once.
    let known = summary || likers;
    let readerMissing = likersMissing;
    if (repeatable && e === "👍" && registered && !readerMissing && !known) {
      const read = await readLikerList(id, 0);
      if (!current()) return;
      if (read.missing) { readerMissing = true; setLikersMissing(true); }
      else if (!read.data) { setError("לא ניתן לבדוק את מצב הלייק כרגע. נסו שוב."); setBusy(false); return; }
      else { known = read.data; setLikers(read.data); }
    }
    // Guest like = today's repeatable anonymous like (no hard block, no identity, listed as «אורח»). A member gets the same path only while the named-likes SQL is not applied yet.
    const guestLike = repeatable && e === "👍" && (!registered || readerMissing);
    const namedLike = repeatable && e === "👍" && registered && !readerMissing;
    const arr = Array.isArray(rx[e]) ? [...rx[e]] : [];
    const i = arr.indexOf(myKey);
    if (i >= 0) arr.splice(i, 1); else arr.push(myKey);
    const likeWanted = namedLike && !known.liked_by_me;
    const saved = await commitReactionMutation({
      previous: rx,
      // Another device may have already recorded the dislike. Use the server count.
      optimistic: dislike || namedLike || guestLike ? rx : { ...rx, [e]: arr },
      request: () => supabase.rpc("toggle_contribution_reaction", {
        p_id: id, p_emoji: e, p_visitor: guestLike ? "community-repeatable-like" : namedLike ? `community-registered-like:${likeWanted ? "on" : "off"}` : user ? null : getVisitorId(),
      }),
      apply: value => {
        if (current()) setRx(rx.community_disliked_by_me ? { ...value, community_disliked_by_me: true } : value);
      },
    });
    if (current()) {
      if (!saved) setError("לא נשמרה התגובה. נסו שוב.");
      if (saved && namedLike) { const flip = value => value ? { ...value, liked_by_me: likeWanted } : value; setLikers(flip); setSummary(flip); }
      if (saved && (namedLike || guestLike)) {
        forgetLikeSummary(id);
        setLikerPage(0);
        setLikerRevision(value => value + 1);
      }
      setBusy(false);
    }
  };

  // 👑 בוסט-אדמין — כל הקשה = עוד לייק (delta=+1) / הפחתה (delta=-1). נאכף בשרת ל-role='admin'.
  const boost = async (e, delta) => {
    if (busy || !id || !isAdmin || !allowBoost) return;
    const owner = principal.current;
    const current = () => principal.current === owner;
    setBusy(true);
    setError("");
    const saved = await commitReactionMutation({
      previous: bx,
      optimistic: { ...bx, [e]: Math.max(0, (Number(bx[e]) || 0) + delta) },
      request: () => supabase.rpc("admin_boost_reaction", { p_id: id, p_emoji: e, p_delta: delta }),
      apply: value => { if (current()) setBx(value); },
      isValid: isReactionBoostMap,
    });
    if (current()) { if (!saved) setError("לא נשמרה התגובה. נסו שוב."); setBusy(false); }
  };

  const feedback = error ? <span id={errorId} role="alert" style={{ flexBasis: "100%", fontFamily: TYPEFACE.ui, fontSize: 13, color: P.accentDim }}>{error}</span> : null;

  // תצוגה קומפקטית (רשימת-פורום ישנה) — רק ריאקציות שקיימות, לא-לחיץ
  if (compact) {
    const active = EMOJIS.filter(e => count(e) > 0);
    if (!active.length) return null;
    return (
      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", color: P.accentDim, fontFamily: TYPEFACE.ui, fontSize: 12 }}>
        {active.map(e => <span key={e} style={{ display: "inline-flex", gap: 2 }}>{e}<span style={{ fontVariantNumeric: "tabular-nums" }}>{count(e)}</span></span>)}
      </span>
    );
  }

  // 🔘 מיני-כפתור בוסט-אדמין (➕/➖) — מוצג רק לאדמין, ליד הלייק
  const adminBoost = (e) => isAdmin && allowBoost ? (
    <>
      <button onClick={(ev) => { ev.stopPropagation(); boost(e, 1); }} disabled={busy} title="עוד לייק (מנהל)"
        style={{ cursor: busy ? "default" : "pointer", border: `1px solid ${P.border}`, background: "transparent", color: P.accentDim, borderRadius: 999, width: 22, height: 22, minWidth: 22, lineHeight: 1, fontFamily: TYPEFACE.ui, fontSize: 13, fontWeight: 900, padding: 0 }}>＋</button>
      {boostOf(e) > 0 && (
        <button onClick={(ev) => { ev.stopPropagation(); boost(e, -1); }} disabled={busy} title="הפחת לייק (מנהל)"
          style={{ cursor: busy ? "default" : "pointer", border: `1px solid ${P.border}`, background: "transparent", color: P.accentDim, borderRadius: 999, width: 22, height: 22, minWidth: 22, lineHeight: 1, fontFamily: TYPEFACE.ui, fontSize: 13, fontWeight: 900, padding: 0 }}>－</button>
      )}
    </>
  ) : null;

  const pill = (e, on) => ({
    cursor: busy ? "default" : "pointer", display: "inline-flex", alignItems: "center", gap: 4, borderRadius: 999, padding: "3px 10px",
    border: `1px solid ${on ? P.accent : P.border}`, background: on ? "rgba(212,175,55,0.15)" : "transparent",
    color: on ? P.accentText : P.accentDim, fontFamily: TYPEFACE.ui, fontSize: 13, fontWeight: 700, lineHeight: 1,
  });

  const closeLikers = () => {
    setLikersOpen(false);
    setLikerPage(0);
    likeListButton.current?.focus();
  };
  const openLikers = () => {
    if (likersOpen) { closeLikers(); return; }
    setLikerPage(0);
    setLikersOpen(true);
  };

  // Community shows the public names attached to new likes and keeps its existing registered-account dislike.
  // Other row consumers and the five-reaction research bar keep their behavior.
  if (variant === "row") {
    const accounts = likers?.accounts || [];
    const head = summary || likers;
    const named = (head?.accounts || []).filter(account => account.name !== COMMUNITY_LIKER_GUEST);
    const stack = named.slice(0, COMMUNITY_LIKER_STACK);
    const more = Math.max(0, count("👍") - stack.length);
    const likeOn = registered && !likersMissing && head?.liked_by_me === true;
    const waitingForStack = repeatable && communityLikes > 0 && !head && !likersFailed && !likersMissing;
    return (
      <span ref={wrapperRef} className={rowAppearance === "thread" ? "sod29-community-reaction-group" : undefined} style={rowAppearance === "thread" ? undefined : { display: "inline-flex", flexWrap: "wrap", maxWidth: "100%", alignItems: "center", gap: 4 }} onClick={(ev) => ev.stopPropagation()}>
        {(allowDislike && repeatable ? ["👍", "👎"] : ["👍"]).map(e => {
          const dislike = e === "👎";
          const c = count(e), on = dislike ? mine(e) : (repeatable ? likeOn : mine(e));
          const label = dislike
            ? !registered ? "יש להתחבר כדי לסמן דיסלייק" : on ? "סומן דיסלייק" : "הוסף דיסלייק"
            : requireAccount && !user ? "יש להתחבר כדי לסמן אהבתי" : on ? "בטל לייק" : "אהבתי";
          // A direct press records (or, for a signed-in member, withdraws) the like at once: no confirmation step. Guests are never blocked.
          return <React.Fragment key={e}><button type="button" className={rowAppearance === "thread" ? "sod29-community-like" : undefined} onClick={() => toggle(e)} disabled={busy || (requireAccount && !user) || (dislike && (!registered || on))}
          aria-pressed={dislike || !repeatable || registered ? on : undefined} aria-describedby={error ? errorId : undefined} aria-label={label} title={label}
          style={{ ...(rowAppearance === "thread" ? {} : pill(e, on)), minWidth: 44, minHeight: 44 }}>
          {rowAppearance === "thread" ? <ThumbOutline down={e === "👎"} /> : <span style={{ fontSize: 14 }}>{e}</span>}{c > 0 && <span style={{ fontVariantNumeric: "tabular-nums" }}>{c}</span>}
        </button>
        {!dislike && repeatable && stack.length > 0 && <button type="button" ref={likeListButton} className={rowAppearance === "thread" ? "sod29-community-like-stack" : undefined} onClick={openLikers} aria-expanded={likersOpen} aria-controls={likersOpen ? likersId : undefined}
          aria-label={`מי סימנו לייק · ${count("👍")}`} title="מי סימנו לייק"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, minWidth: 44, padding: "0 4px", border: 0, background: "transparent", color: "var(--s29-muted, " + P.accentDim + ")", cursor: "pointer", fontFamily: TYPEFACE.ui, fontSize: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", isolation: "isolate" }}>
            {stack.map((account, index) => <span key={index} style={{ marginInlineStart: index === 0 ? 0 : -8, display: "inline-flex" }}><LikerAvatar account={account} size={24} P={P} ringed /></span>)}
          </span>
          {/* Keep the count on an opaque surface over the moving backdrop without shifting the avatar row. */}
          {more > 0 && <span style={{
            fontVariantNumeric: "tabular-nums", color: P.ink, background: P.card,
            borderRadius: 999, boxShadow: `0 0 0 4px ${P.card}`,
          }}>+{more}</span>}
        </button>}
        {!dislike && repeatable && communityLikes > 0 && !stack.length && !waitingForStack && rowAppearance === "thread" && <span className="sod29-community-like-guests">{communityLikes.toLocaleString("he-IL")} לייקים</span>}
        {!dislike && waitingForStack && !stack.length && <span aria-hidden="true" className={rowAppearance === "thread" ? "sod29-community-like-stack" : undefined} style={{ display: "inline-block", width: 44, height: 44 }} />}
        </React.Fragment>;
        })}
        {adminBoost("👍")}
        {feedback}
        {repeatable && likersOpen && (
          <span id={likersId} className={rowAppearance === "thread" ? "sod29-community-like-panel" : undefined} role="region" aria-label="מי סימנו לייק" onKeyDown={event => { if (event.key === "Escape") closeLikers(); }}
            style={{ flexBasis: "100%", display: "grid", gap: 8, maxWidth: "100%", padding: 10, border: `1px solid ${P.border}`, borderRadius: 10 }}>
            {likersLoading && !likers ? <WaitingLine as="span">טוען שמות…</WaitingLine> : likersFailed
              ? <span role="status">לא ניתן להציג את השמות כרגע.</span>
              : likers?.total === 0 ? (count("👍") > 0 ? null : <span>עדיין אין לייקים.</span>)
              : <span role="list" aria-label="מי סימנו לייק" style={{ display: "grid", gap: 6 }}>
                {accounts.map((account, index) => <span role="listitem" key={index} style={{ display: "flex", alignItems: "center", gap: 8, overflowWrap: "anywhere" }}><LikerAvatar account={account} size={28} P={P} />{account.name}</span>)}
              </span>}
            {!likersLoading && likers && count("👍") > likers.total && <span style={{ fontSize: 12, color: P.accentDim }}>{`ועוד ${count("👍") - likers.total} לייקים מהארכיון ומהמערכת, ללא שמות`}</span>}
            {!likersLoading && likers && likers.total > COMMUNITY_LIKER_PAGE_SIZE && <span style={{ display: "flex", justifyContent: "center", gap: 8 }}>
              <button type="button" disabled={likerPage === 0} onClick={() => setLikerPage(value => value - 1)}><StepArrow2029 to="previous" /> הקודמים</button>
              <button type="button" disabled={(likerPage + 1) * COMMUNITY_LIKER_PAGE_SIZE >= likers.total} onClick={() => setLikerPage(value => value + 1)}>הבאים <StepArrow2029 to="next" /></button>
            </span>}
          </span>
        )}
      </span>
    );
  }

  // בר מלא — 5 אימוג'ים לחיצים; לאדמין נוסף ＋/－ ל-👍 (הלייק המרכזי) לבוסט מרובה.
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {EMOJIS.map(e => {
        const c = count(e), on = mine(e);
        return (
          <button key={e} onClick={() => toggle(e)} disabled={busy} aria-pressed={repeatable ? undefined : on} aria-describedby={error ? errorId : undefined} title={on ? "בטל" : "הגב"} style={pill(e, on)}>
            <span style={{ fontSize: 14 }}>{e}</span>{c > 0 && <span style={{ fontVariantNumeric: "tabular-nums" }}>{c}</span>}
          </button>
        );
      })}
      {isAdmin && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginInlineStart: 2 }}>{adminBoost("👍")}</span>}
      {feedback}
    </div>
  );
}
