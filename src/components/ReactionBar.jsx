import React, { useEffect, useId, useRef, useState } from "react";
import { TYPEFACE } from "../lib/designTokens.js";
import { use2029Palette } from "../lib/palette2029.js";
import { useAuth } from "../lib/AuthContext.jsx";
import { getVisitorId } from "../lib/tracking.js";
import { supabase } from "../lib/supabase.js";
import { commitReactionMutation, isReactionBoostMap } from "../lib/reactionMutation.js";

// 👍 ReactionBar — ריאקציות לתרומת-מחקר. עמודת reactions jsonb: { "👍": ["uid|v:visitor", …] }.
// toggle דרך RPC (per-user/visitor), עדכון אופטימי. פתוח גם לאורח (v:<visitor>). מקור-אמת אחד.
// 👑 בוסט-אדמין: reaction_boosts jsonb { "👍": N } — מונה נוסף שרק אדמין מעלה (admin_boost_reaction).
//    סך-התצוגה = אורך-המערך + הבוסט → «רק אני כמנהל יכול לתת יותר מלייק אחד». האכיפה בשרת (role=admin).
// variant: undefined=בר מלא (5 אימוג'ים) · "compact"=סיכום קריא-בלבד · "row"=לייק לשורת-פיד ודיסלייק לקהילה.
const EMOJIS = ["👍", "💡", "🔥", "🙏", "✨"];
const COMMUNITY_LIKER_PAGE_SIZE = 30;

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
  const [likersLoading, setLikersLoading] = useState(false);
  const [likersFailed, setLikersFailed] = useState(false);
  const [likersMissing, setLikersMissing] = useState(false);   // the list reader is not applied yet (PGRST202): likes keep today's anonymous path
  const principal = useRef(null);
  const identity = `${id}:${myKey}`;
  principal.current = identity;
  useEffect(() => {
    principal.current = identity;
    setRx(reactions || {}); setBx(boosts || {}); setBusy(false); setError("");
    setLikersOpen(false); setLikerPage(0); setLikers(null);
    return () => { principal.current = null; };
  }, [identity]);

  useEffect(() => {
    if (!repeatable || !likersOpen) return;
    let current = true;
    setLikersLoading(true);
    setLikersFailed(false);
    supabase.rpc("community_like_accounts_v1", { p_id: id, p_page: likerPage }).then(({ data, error: readError }) => {
      if (!current) return;
      // Deploy order: the client ships first. PGRST202 = the list reader is not applied yet; likes (guest and member) keep their own write path.
      setLikersMissing(readError?.code === "PGRST202");
      const valid = readError?.code !== "PGRST202" && !readError && Array.isArray(data?.names) && data.names.every(name => typeof name === "string")
        && Number.isSafeInteger(data.total) && data.total >= 0 && typeof data.liked_by_me === "boolean";
      setLikers(valid ? data : null);
      setLikersFailed(!valid);
      setLikersLoading(false);
    }, () => {
      if (!current) return;
      setLikers(null);
      setLikersFailed(true);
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
    // Guest like = today's repeatable anonymous like (no hard block, no identity, listed as «אורח»). A member gets the same path only while the named-likes SQL is not applied yet.
    const guestLike = repeatable && e === "👍" && (!registered || likersMissing);
    const namedLike = repeatable && e === "👍" && registered && !likersMissing;
    if (busy || !id || (requireAccount && !user) || (dislike && (!registered || mine(e)))
        || (namedLike && (!likers || likersLoading))) return;
    const owner = principal.current;
    const current = () => principal.current === owner;
    setBusy(true);
    setError("");
    const arr = Array.isArray(rx[e]) ? [...rx[e]] : [];
    const i = arr.indexOf(myKey);
    if (i >= 0) arr.splice(i, 1); else arr.push(myKey);
    const likeWanted = namedLike && !likers.liked_by_me;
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
      if (saved && (namedLike || guestLike) && likersOpen) {
        setLikersLoading(true);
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
    likeListButton.current?.focus();
  };
  const openLikers = () => {
    if (likersOpen) { closeLikers(); return; }
    setLikerPage(0);
    setLikers(null);
    setLikersLoading(true);
    setLikersOpen(true);
  };

  // Community shows the public names attached to new likes and keeps its existing registered-account dislike.
  // Other row consumers and the five-reaction research bar keep their behavior.
  if (variant === "row") {
    return (
      <span style={{ display: "inline-flex", flexWrap: "wrap", maxWidth: "100%", alignItems: "center", gap: 4 }} onClick={(ev) => ev.stopPropagation()}>
        {(allowDislike && repeatable ? ["👍", "👎"] : ["👍"]).map(e => {
          const c = count(e), on = mine(e);
          const dislike = e === "👎";
          const namedLike = repeatable && !dislike;
          const label = dislike
            ? !registered ? "יש להתחבר כדי לסמן דיסלייק" : on ? "סומן דיסלייק" : "הוסף דיסלייק"
            : namedLike ? "מי סימנו לייק" : requireAccount && !user ? "יש להתחבר כדי לסמן אהבתי" : on ? "בטל לייק" : "אהבתי";
          return <button type="button" key={e} ref={namedLike ? likeListButton : undefined} className={rowAppearance === "thread" ? "sod29-community-like" : undefined} onClick={namedLike ? openLikers : () => toggle(e)} disabled={busy || (requireAccount && !user) || (dislike && (!registered || on))} aria-pressed={namedLike ? undefined : on}
          aria-expanded={namedLike ? likersOpen : undefined} aria-controls={namedLike && likersOpen ? likersId : undefined} aria-describedby={error ? errorId : undefined} aria-label={label} title={label}
          style={{ ...(rowAppearance === "thread" ? {} : pill(e, on)), minWidth: 44, minHeight: 44 }}>
          {rowAppearance === "thread" ? <ThumbOutline down={e === "👎"} /> : <span style={{ fontSize: 14 }}>{e}</span>}{c > 0 && <span style={{ fontVariantNumeric: "tabular-nums" }}>{c}</span>}
        </button>;
        })}
        {adminBoost("👍")}
        {feedback}
        {repeatable && likersOpen && (
          <span id={likersId} role="region" aria-label="מי סימנו לייק" onKeyDown={event => { if (event.key === "Escape") closeLikers(); }}
            style={{ flexBasis: "100%", display: "grid", gap: 8, maxWidth: "100%", padding: 10, border: `1px solid ${P.border}`, borderRadius: 10 }}>
            {registered && !likersMissing ? <button type="button" className="sod29-community-like" disabled={busy || likersLoading || !likers}
              aria-pressed={mine("👍")} onClick={() => toggle("👍")} style={{ justifySelf: "center", minHeight: 44 }}>
              {mine("👍") ? "בטל את הלייק שלי" : "סמן לייק"}
            </button> : <button type="button" className="sod29-community-like" disabled={busy}
              onClick={() => toggle("👍")} style={{ justifySelf: "center", minHeight: 44 }}>{registered ? "סמן לייק" : "סמן לייק כאורח"}</button>}
            {likersLoading ? <span role="status">טוען שמות…</span> : likersFailed
              ? <span role="status">לא ניתן להציג את השמות כרגע.</span>
              : likers?.total === 0 ? <span>עדיין אין לייקים שמופיעים עם שם.</span>
              : <span role="list" aria-label="חשבונות שסימנו לייק" style={{ display: "grid", gap: 4 }}>
                {likers?.names.map((name, index) => <span role="listitem" key={index} style={{ overflowWrap: "anywhere" }}>{name}</span>)}
              </span>}
            {!likersLoading && likers && likers.total > COMMUNITY_LIKER_PAGE_SIZE && <span style={{ display: "flex", justifyContent: "center", gap: 8 }}>
              <button type="button" disabled={likerPage === 0} onClick={() => setLikerPage(value => value - 1)}>הקודמים</button>
              <button type="button" disabled={(likerPage + 1) * COMMUNITY_LIKER_PAGE_SIZE >= likers.total} onClick={() => setLikerPage(value => value + 1)}>הבאים</button>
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
