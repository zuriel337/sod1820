import CipherResearcherFeed2029, { CipherReviewActions } from "./CipherResearcherFeed2029.jsx";
import { CipherCardDate2029, CipherCardImage2029, CipherCardTitle2029 } from "./CipherCardDetails2029.jsx";
import React, { useEffect, useRef, useState } from "react";
import { publicAuthorName } from "../../lib/publicIdentity.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { deleteMyMatrix, getMatrixLibraryPage, getMyStrongCiphers, moderateMatrix, renameMyMatrix, requestLibraryReview, selfPublishMatrix } from "../../lib/elsMatrices.js";
import { cipherTier, hasExactSavedMatrix, savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import CanonicalProgress from "../CanonicalProgress.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import LatestCipherRow2029 from "./LatestCipherRow2029.jsx";
import "./elsSavedLibrary2029.css";

// The library and its compact folder consume the same authorized reader and card.
// This is local request state, not another saved-record store.
function useCipherLibrary({ view, query = "", pageSize = 24, enabled = true, revision = 0 }) {
  const { user, loading: authLoading } = useAuth();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ rows: [], loading: true, more: false, error: false });
  const generation = useRef(0);
  const personal = view === "mine";
  const scopeKey = `${view}|${user?.id || ""}|${query}|${pageSize}|${revision}|${retry}`;
  const scopeReady = state.scopeKey === scopeKey;
  const rows = scopeReady && !authLoading ? state.rows : [];
  const loading = enabled && (authLoading || !scopeReady || state.loading);
  const load = async (offset, append, epoch) => {
    setState(current => ({ ...current, loading: true, error: false }));
    try {
      const result = await getMatrixLibraryPage({ view, userId: user?.id, query, offset, pageSize });
      if (epoch !== generation.current) return;
      setState(current => ({ rows: append ? [...current.rows, ...result.rows.filter(row => !current.rows.some(old => old.id === row.id))] : result.rows, more: result.more, loading: false, error: false, scopeKey }));
    } catch {
      if (epoch === generation.current) setState(current => ({ ...current, loading: false, error: true, scopeKey }));
    }
  };
  useEffect(() => {
    const epoch = ++generation.current;
    if (!enabled || authLoading) return;
    setState({ rows: [], loading: true, more: false, error: false, scopeKey });
    if (!personal || user) load(0, false, epoch);
    else setState({ rows: [], loading: false, more: false, error: false, scopeKey });
    return () => { ++generation.current; };
  }, [scopeKey, authLoading, enabled]);
  return { user, authLoading, rows, loading, error: scopeReady && state.error, more: scopeReady && state.more,
    retry: () => rows.length ? load(rows.length, true, generation.current) : setRetry(value => value + 1),
    next: () => load(rows.length, true, generation.current),
    reload: () => setRetry(value => value + 1) };
}

const OWNER_ERRORS = {
  published_locked: "צופן שאושר לפרסום נשמר כראיה ואי אפשר לשנות או למחוק אותו כאן.",
  not_owner: "אפשר לנהל רק צפנים שאתם שמרתם.",
  not_authenticated: "נדרשת התחברות לחשבון.",
  not_found: "הצופן כבר לא קיים.",
  withheld: "הצופן הוסתר או הועבר לארכיון ואי אפשר לפרסם אותו כאן.",
  unavailable: "האפשרות הזו עדיין לא זמינה. נסו שוב מאוחר יותר.",
  already_in_library: "ממצא זה כבר מופיע בספרייה. השמירה הנוכחית לא השתנתה.",
  invalid_title: "כתבו שם של עד 160 תווים.",
};

// Owner-only management of one saved cipher. Every action goes through its own authorized RPC;
// the visible state is re-read from the library after a successful change.
function CipherOwnerActions({ row, onChanged }) {
  const [mode, setMode] = useState(null);
  const [title, setTitle] = useState(row.title || row.search_term || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const approved = row.status === "published";
  const tier = cipherTier(row).key;
  const canPublish = tier === "private" || tier === "page";
  const canWithdraw = tier === "page" || tier === "requested" || (approved && row.auto_published && row.self_published);
  const run = async (action, done) => {
    if (busy) return;
    setBusy(true);setMessage(null);
    try {
      const result = await action();
      if (!result?.ok) setMessage({ error: true, text: OWNER_ERRORS[result?.error] || "הפעולה לא הושלמה. נסו שוב." });
      else { setMode(null);setMessage({ error: false, text: done });onChanged?.(); }
    } catch {
      setMessage({ error: true, text: "הפעולה לא הושלמה. נסו שוב." });
    } finally { setBusy(false); }
  };
  return <div className="els29-library-owner">
    <div className="els29-library-owner-row">
      {approved ? null : <button type="button" className="sod29-action" disabled={busy} aria-expanded={mode === "rename"} onClick={() => { setTitle(row.title || row.search_term || "");setMode(mode === "rename" ? null : "rename"); }}>שנה שם</button>}
      {canPublish ? <button type="button" className="sod29-action" disabled={busy} aria-expanded={mode === "publish"}
        onClick={() => setMode("publish")}>פרסם ובקש הבלטה</button> : null}
      {canWithdraw ? <button type="button" className="sod29-action" disabled={busy}
        onClick={() => run(() => selfPublishMatrix(row.id, false), "הצופן חזר להיות פרטי.")}>החזר לפרטי</button> : null}
      {tier === "requested" ? <button type="button" className="sod29-action" disabled={busy} onClick={() => run(() => requestLibraryReview(row.id, false), "הבקשה לספרייה בוטלה. הצופן נשאר בדף שלי.")}>בטל בקשה לספרייה</button> : null}
      {approved ? null : <button type="button" className="sod29-action is-danger" disabled={busy} aria-expanded={mode === "delete"} onClick={() => setMode(mode === "delete" ? null : "delete")}>מחק</button>}
    </div>
    {mode === "rename" ? <form className="els29-library-owner-form" onSubmit={event => { event.preventDefault();run(() => renameMyMatrix(row.id, title), "השם עודכן."); }}>
      <label>שם הצופן<input value={title} maxLength={160} onChange={event => setTitle(event.target.value)} disabled={busy} /></label>
      <button type="submit" className="sod29-action primary" disabled={busy || !title.trim()}>{busy ? "שומר…" : "שמור שם"}</button>
    </form> : null}
    {mode === "publish" ? <div className="els29-library-owner-form" role="group" aria-label="אישור פרסום לציבור">
      <p>הפרסום מציג את הצופן, ההסבר ושם התצוגה בתיק הציבורי ובמדור החוקרים. רק אם המנהל יאשר את הבקשה אחרי אימות טכני יופיעו הצופן, ההסבר ושם התצוגה בספרייה ובצפנים האחרונים. כל אדם יוכל לראות אותם ולשתף את הקישור. אפשר להחזיר לפרטי.</p>
      <button type="button" className="sod29-action primary" disabled={busy} onClick={() => run(() => selfPublishMatrix(row.id, true, "central_library_v1"), "הצופן פורסם. הבלטה בספרייה כפופה לאישור מנהל.")}>פרסם ובקש הבלטה</button>
      <button type="button" className="sod29-action" disabled={busy} onClick={() => setMode(null)}>ביטול</button>
    </div> : null}
    {mode === "delete" ? <div className="els29-library-owner-form" role="group" aria-label="אישור מחיקה">
      <p>למחוק את הצופן „{row.title || row.search_term}”? המחיקה סופית ואי אפשר לשחזר אותו.</p>
      <button type="button" className="sod29-action is-danger" disabled={busy} onClick={() => run(() => deleteMyMatrix(row.id), "הצופן נמחק.")}>{busy ? "מוחק…" : "מחק לצמיתות"}</button>
      <button type="button" className="sod29-action" disabled={busy} onClick={() => setMode(null)}>ביטול</button>
    </div> : null}
    {message ? <p role={message.error ? "alert" : "status"} className="els29-library-owner-message">{message.text}</p> : null}
  </div>;
}

function HidePublicCipher({ row, onChanged }) {
  const { isAdmin } = useAuth();
  const [state, setState] = useState("idle");
  if (!isAdmin || row.status !== "published" || row.visibility !== "public") return null;
  const hide = async () => {
    setState("saving");
    try {
      await moderateMatrix(row.id, "hidden");
      onChanged();
    } catch { setState("error"); }
  };
  if (state === "idle") return <div className="els29-library-owner"><button type="button" className="sod29-action" onClick={() => setState("confirm")}>הסתר מהציבור</button></div>;
  return <div className="els29-library-owner els29-library-owner-form">
    <p>להסתיר את ״{row.title || row.search_term}״ מהספרייה, מדף החוקר הציבורי ומהקישור הישיר? הצופן והממצאים יישמרו לחוקר ב״הצפנים שלי״.</p>
    {state === "error" ? <p role="alert">ההסתרה נכשלה. נסו שוב.</p> : null}
    <button type="button" className="sod29-action is-danger" disabled={state === "saving"} aria-busy={state === "saving"} onClick={hide}>{state === "saving" ? "מסתיר…" : "אישור הסתרה"}</button>
    <button type="button" className="sod29-action" disabled={state === "saving"} onClick={() => setState("idle")}>ביטול</button>
  </div>;
}

function CipherCard({ row, personal, compact = false, strip = false, onOpen, onChanged, workspaceMode, workspaceHref = savedMatrixWorkspaceHref }) {
  const exact = hasExactSavedMatrix(row);
  return <article className={`els29-library-card${compact ? " is-compact" : ""}`}>
    <a href={workspaceHref(row, workspaceMode)} onClick={event => {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault();onOpen(row, event.currentTarget.querySelector(".cipher-card-art img")?.currentSrc); }
    }}>
      <CipherCardImage2029 row={row} width={compact ? 240 : 640} className="els29-library-preview" fallbackText={row.search_term} />
      <div className="els29-library-card-body">
        <CipherCardTitle2029 as="h3">{row.title || row.search_term}</CipherCardTitle2029>
        {row.title && row.title !== row.search_term ? <p className="els29-library-term">{row.search_term}</p> : null}
        <p className="els29-library-meta">{row.scope === "tanakh" ? "תנ״ך" : "תורה"} · דילוג <bdi>{row.direction === "back" ? "−" : ""}{row.skip_distance}</bdi></p>
        {!compact && row.description ? <p className="els29-library-description">{row.description}</p> : null}
        {!strip ? <>
          <div className="els29-library-tags"><span>{exact ? "מיקום שמור" : "צופן ותיק · חיפוש מחדש"}</span>
            {personal ? <span data-tier={cipherTier(row).key}>{cipherTier(row).label}</span> : null}</div>
        </> : null}
        {!personal && row.author_name ? <span className="els29-library-meta">{publicAuthorName(row.author_name)}</span> : null}
        <CipherCardDate2029 value={row.library_published_at || row.created_at} label={row.library_published_at ? "פורסם" : "נשמר"} />
        {!strip ?
          <span className="els29-library-open">{workspaceMode === "classic" ? "פתח בקלאסי" : exact ? "המשך מחקר" : "פתח למחקר"}<span aria-hidden="true">←</span></span>
        : null}
      </div>
    </a>
    {!personal && !compact && onChanged && row.source === "community" && row.self_published && row.status === "published" && row.visibility === "public"
      ? <CipherReviewActions id={row.id} title={row.title || row.search_term} featured onChanged={onChanged} hide={false} /> : null}
    {!personal && !compact && onChanged ? <HidePublicCipher row={row} onChanged={onChanged} /> : null}
    {personal && !compact && onChanged ? <CipherOwnerActions row={row} onChanged={onChanged} /> : null}
  </article>;
}

function LibraryStatus({ data, personal, query }) {
  if (personal && !data.user && !data.authLoading) return <p>כדי לראות את הצפנים שלך, <a href="/login">היכנסו לחשבון</a>.</p>;
  if (data.error) return <div role="alert">הספרייה לא נטענה. <button type="button" className="sod29-action" onClick={data.retry}>נסה שוב</button></div>;
  if (data.loading) return <CanonicalProgress compact title="טוען צפנים…" phase="פותח את הספרייה" />;
  if (!data.rows.length) return <p className="els29-library-empty">{query ? "לא נמצאו צפנים לחיפוש הזה." : personal ? "עדיין אין כאן צפנים. שמרו ממצא מהמטריצה והוא יופיע כאן להמשך מחקר." : "אין כרגע צפנים שפורסמו להצגה."}</p>;
  return null;
}

export function ElsRecentCiphers2029({ onOpen, onLibrary, workspaceMode, collapseSignal = 0, revision = 0, enabled = true, strip = false, activityStrip = false, workspaceHref }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(() => {
    const review = import.meta.env.VITE_INTEGRATED_PREVIEW === "true"
      && /^[1-8]$/.test(new URLSearchParams(window.location.search).get("visual") || "");
    return !review && !window.matchMedia("(max-width:600px)").matches;
  });
  const view = user && !strip ? "mine" : "latest";
  const data = useCipherLibrary({ view, pageSize: 4, enabled: enabled && !activityStrip && (strip || open), revision });
  useEffect(() => { if (collapseSignal) setOpen(false); }, [collapseSignal]);
  const stripTitle = activityStrip ? "הצפנים האחרונים" : "הצפנים האחרונים שנוספו";
  return <section className={`els29-recent${strip ? " is-latest-strip" : ""}`} aria-label={strip ? stripTitle : "תיקיית הצפנים"}>
    <div className="els29-recent-head">
      {strip ? <h2>{stripTitle}</h2> : <button type="button" className="els29-recent-toggle" aria-expanded={open} aria-controls="els29-recent-ciphers" onClick={() => setOpen(value => !value)}>
        <NavigationIcon2029 name="books" /><span><strong>תיקיית הצפנים</strong><small>{user ? "השמירות האחרונות שלי" : "מהצפנים שפורסמו לאחרונה"}</small></span><span className="els29-recent-chevron" aria-hidden="true">⌄</span>
      </button>}
      <button type="button" className="sod29-action" onClick={() => onLibrary(view === "mine" ? "mine" : "public")}>לכל הצפנים <span aria-hidden="true">←</span></button>
    </div>
    <div id="els29-recent-ciphers" hidden={!(strip || open)}>
      {activityStrip ? enabled ? <LatestCipherRow2029 compact revision={revision} onOpen={onOpen} workspaceMode={workspaceMode} workspaceHref={workspaceHref} /> : null : <>
        <LibraryStatus data={data} personal={view === "mine"} />
        <div className="els29-recent-grid">{enabled && data.rows.map(row => <CipherCard key={row.id} row={row} personal={view === "mine"} compact strip={strip} onOpen={onOpen} workspaceMode={workspaceMode} workspaceHref={workspaceHref} />)}</div>
      </>}
    </div>
  </section>;
}

// Owner-only recommendation: strong ciphers of the signed-in researcher. Indicative, not calibrated; nothing is shared or published from here.
function StrongCipherSuggestions({ onChanged }) {
  const [rows, setRows] = useState([]);
  const [hidden, setHidden] = useState(() => new Set());
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);
  useEffect(() => {
    let live = true;
    getMyStrongCiphers().then(list => { if (live) setRows(list); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const shown = rows.filter(row => !hidden.has(row.id) && !(row.visibility === "public" && row.self_published && row.status === "pending"));
  if (!shown.length && !message) return null;
  const publish = async row => {
    setBusyId(row.id);setMessage(null);
    try {
      const result = await selfPublishMatrix(row.id, true, "central_library_v1");
      if (!result?.ok) setMessage({ error: true, text: OWNER_ERRORS[result?.error] || "הפעולה לא הושלמה. נסו שוב." });
      else { setHidden(current => new Set(current).add(row.id));setMessage({ error: false, text: "הצופן פורסם. הבלטה בספרייה כפופה לאישור מנהל." });onChanged?.(); }
    } catch { setMessage({ error: true, text: "הפעולה לא הושלמה. נסו שוב." }); }
    finally { setBusyId(null); }
  };
  return <section className="els29-library-owner" aria-label="צפנים חזקים שלך">
    <p><strong>צפנים חזקים שלך</strong> · מדד ראשוני בלבד. ההמלצה פרטית וגלויה רק לך, אינה מכוילת, ואינה משתפת או מפרסמת דבר בלי הבחירה שלך.</p>
    {shown.map(row => {
      const a = row.assessment || {};
      return <div key={row.id} className="els29-library-owner-form">
        <p><strong>{row.title}</strong>{Array.isArray(a.reasons) && a.reasons.length ? <> · למה נבחר: {a.reasons.join(" · ")}</> : null}</p>
        <p className="els29-native-muted">{a.verified ? "נבדק: הממצא שוחזר במנוע." : "לא נבדק."} רמת ודאות: מדד ראשוני בלבד, לא מכויל. {row.visibility === "public" ? "הצופן כבר בדף שלך." : "הצופן פרטי כעת. פרסום יציג אותו עם שם התצוגה וההסבר בתיק הציבורי ובמדור החוקרים. הבלטה בספרייה דורשת אישור מנהל."}</p>
        {row.visibility !== "public" && row.status !== "hidden" ? <button type="button" className="sod29-action" disabled={busyId === row.id} onClick={() => publish(row)}>פרסם ובקש הבלטה</button> : null}
        <button type="button" className="sod29-action" onClick={() => setHidden(current => new Set(current).add(row.id))}>לא עכשיו</button>
      </div>;
    })}
    {message ? <p role={message.error ? "alert" : "status"} className="els29-library-owner-message">{message.text}</p> : null}
  </section>;
}

export default function ElsSavedLibrary2029({ view = "public", onView, onOpen, onClose, workspaceMode }) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const personal = view === "mine";
  const data = useCipherLibrary({ view, query });
  return <section className="els29-library" aria-label="ספריית הצפנים">
    <header className="els29-library-head"><div><span className="els29-library-eyebrow"><NavigationIcon2029 name="books" />ספריית הצפנים</span><h2>{personal ? "הצפנים שלי" : "צפנים שפורסמו"}</h2><p>מקום לחזור לממצאים, לפתוח צופן ולהמשיך לחקור.</p></div><button className="sod29-action" type="button" onClick={onClose}>חזור לחיפוש</button></header>
    <div className="els29-library-toolbar">
      <div className="els29-library-tabs" role="group" aria-label="סוג ספריית הצפנים">
        <button type="button" className="sod29-action" aria-pressed={personal} onClick={() => onView("mine")}>הצפנים שלי</button>
        <button type="button" className="sod29-action" aria-pressed={!personal} onClick={() => onView("public")}>צפנים שפורסמו</button>
      </div>
      {(!personal || data.user) ? <form className="els29-library-search" onSubmit={event => { event.preventDefault();setQuery(draft.trim()); }}>
        <label>חיפוש בצפנים<input value={draft} onChange={event => setDraft(event.target.value)} maxLength={120} placeholder="מילה או שם הצופן" /></label><button className="sod29-action" type="submit"><NavigationIcon2029 name="search" />חפש בספרייה</button>
      </form> : null}
    </div>
    {personal && data.user ? <p className="els29-library-order"><a className="sod29-action" href="/community/researcher/me">הדף הציבורי שלי ושיתוף שלו</a> · צפנים שפרסמתם בדף שלי מופיעים בו ובקישור קבוע לכל צופן.</p> : null}
    {personal && data.user ? <StrongCipherSuggestions onChanged={data.reload} /> : null}
    {!personal && !query && !data.loading && <CipherResearcherFeed2029 onChanged={data.reload} />}
    <div className="els29-library-order">{personal ? "השמירות האחרונות מופיעות ראשונות" : "הפרסומים האחרונים מופיעים ראשונים"}</div>
    <div className="els29-library-grid">{data.rows.map(row => <CipherCard key={row.id} row={row} personal={personal} onOpen={onOpen} onChanged={data.reload} workspaceMode={workspaceMode} />)}</div>
    <LibraryStatus data={data} personal={personal} query={query} />
    {!data.loading && !data.error && data.more ? <button className="sod29-action els29-library-load" type="button" onClick={data.next}>טען צפנים נוספים</button> : null}
  </section>;
}
