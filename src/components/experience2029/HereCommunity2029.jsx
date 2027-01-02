import React, { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { supabase } from "../../lib/supabase.js";
import { addContribution } from "../../lib/contributions.js";
import { METHODS, methodLabel } from "../../lib/gematria.js";
import { readPlaceRows } from "../../lib/community/communityDiscussion2029.js";
import { deleteCommunityMessage, fetchCommunityMessageActions } from "../../lib/community/communityMessageActions.js";
import { forgetLikeSummary, loadLikeSummary } from "../../lib/community/communityLikeSummaries.js";
import { uploadCommunityAttachment, validateCommunityAttachment } from "../../lib/community/communityAttachments.js";
import { clearHereDraft, communityThreadHref, composeHere, emptyHereDraft, hereKind, isPersonalPath, landedElsewhere, loadHereDraft, openKinds, placeHere, placeStillClosed, readOwnWaiting, saveHereDraft, sendFailure, setMemberLike } from "../../lib/community/hereCommunity2029.js";
import { communityEntry, doorOf } from "../../lib/community/communityHierarchy2029.js";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import UnifiedCommentRoom2029 from "../community2029/UnifiedCommentRoom2029.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import "./royal2029.css";
import "./hereCommunity2029.css";

// The fourth tab of "כאן" (ZURIEL 25.12.2026, 337): add to the place you are standing on, and read what was already added there. One record for the whole palace: the room,
// the like, the removal and the picture upload are the community's own; the rules (which place, which kinds are open, what is still missing) are in hereCommunity2029.js.
// Nothing private is sent: only what is written here, the writer's public name, the date and the place.
// The opt-in live stream sits under the conversation; it draws nothing while it is closed on the server.
const LiveStream2029 = lazy(() => import("../community2029/LiveStream2029.jsx"));
const SEND_MS = 30000;
const REGULAR = METHODS[0].key;
const within = promise => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("client_timeout")), SEND_MS))]);

function Field({ own, name, label, error, ...input }) {
  return <div className="r29-field"><label htmlFor={own + name}>{label}</label><input id={own + name} name={name} className="r29-input" dir="auto" autoComplete="off" aria-invalid={error || undefined} {...input} /></div>;
}

export default function HereCommunity2029({ surface, context, about = null, ends = [], href = "" }) {
  const place = placeHere({ surface, context, href, focus: about });
  const auth = useAuth();
  const uid = auth.user?.id && auth.user.is_anonymous !== true ? auth.user.id : null;
  const key = place ? place.type + ":" + place.id : "";
  const [closed, setClosed] = useState(false);   // a number with no public page yet takes no additions
  const kinds = useMemo(() => closed ? [] : openKinds(place), [key, closed]);
  const [kindId, setKindId] = useState("say");
  const [draft, setDraft] = useState(emptyHereDraft);
  const [file, setFile] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [room, setRoom] = useState({ state: "loading", rows: [] });
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(null), [said, setSaid] = useState("");
  const [removing, setRemoving] = useState(null);
  const [mine, setMine] = useState({}), [hearts, setHearts] = useState({});   // by message id: may I remove it, is my heart on it
  const own = useId(), form = useRef(null);   // the side panel and the window may both be open on a wide screen: each has its own field ids
  const turn = useRef(0), sending = useRef(false), bodyRef = useRef(null), uploaded = useRef(null), liking = useRef(new Set());
  const principal = useRef(uid); principal.current = uid;
  const kind = kinds.some(item => item.id === kindId) ? hereKind(kindId) : kinds[0] || null;

  const read = useCallback(async () => {
    const now = ++turn.current;
    try {
      const [rows, waiting] = await Promise.all([readPlaceRows(place, supabase), readOwnWaiting(place, supabase, uid)]);
      if (now !== turn.current) return rows;
      const all = [...waiting, ...rows];
      setRoom({ state: "ready", rows: all });
      if (uid && all.length) {
        fetchCommunityMessageActions(all.slice(0, 100).map(row => row.id), { principalKey: uid, getCurrentPrincipal: () => principal.current })
          .then(result => { if (now === turn.current && result.state === "ready") setMine(result.items); }).catch(() => {});
        rows.forEach(row => loadLikeSummary(row.id, uid).then(result => { if (now === turn.current && result.status === "ok") setHearts(old => ({ ...old, [row.id]: result.data })); }).catch(() => {}));
      }
      return rows;
    } catch { if (now === turn.current) setRoom(old => ({ state: "error", rows: old.rows })); return null; }
  }, [key, uid]);
  useEffect(() => {
    const kept = place && loadHereDraft(uid, place);
    setKindId(kept?.kind || "say"); setDraft(kept?.fields || emptyHereDraft());
    setFile(null); setReplyTo(null); setProblem(null); setSaid(""); setRemoving(null); setMine({}); setHearts({}); uploaded.current = null;
    setRoom({ state: "loading", rows: [] });
    let live = true; setClosed(false);
    if (place) { read(); if (uid) placeStillClosed(place, supabase).then(result => { if (live) setClosed(result); }); }
    return () => { live = false; turn.current++; };
  }, [key, uid, read]);

  const write = patch => { const next = { ...draft, ...patch }; setDraft(next); setProblem(null); setSaid(""); saveHereDraft(uid, place, kindId, next); };
  const choose = id => {
    const next = id === "gem" && !draft.method ? { ...draft, phrase: draft.phrase || about?.expression || "", method: METHODS.some(m => m.key === about?.method) ? about.method : REGULAR } : draft;
    setKindId(id); setDraft(next); setProblem(null); setSaid(""); setReplyTo(null); saveHereDraft(uid, place, id, next);
  };
  const method = METHODS.find(item => item.key === draft.method) || METHODS[0];
  const value = kind?.id === "gem" && draft.phrase.trim() ? method.fn(draft.phrase.trim()) : null;
  const pick = event => {
    const chosen = event.target.files?.[0]; event.target.value = "";
    if (!chosen) return;
    try { if (validateCommunityAttachment(chosen).kind !== "image") throw new Error("כאן אפשר לצרף תמונה בלבד."); setFile(chosen); setProblem(null); }
    catch (error) { setFile(null); setProblem({ field: "image", error: error.message }); }
  };
  const fail = found => { setProblem(found); requestAnimationFrame(() => form.current?.elements[found.field]?.focus()); };

  // One upload for one chosen file: another try after a failed send uses the same address.
  const picture = async () => {
    if (uploaded.current?.file !== file) uploaded.current = { file, url: (await within(uploadCommunityAttachment(file))).url };
    return uploaded.current.url;
  };
  async function heart(id) {
    const known = hearts[id];
    if (!uid || !known || liking.current.has(id)) return;
    const on = !known.liked_by_me;
    liking.current.add(id);
    try {
      await setMemberLike(id, on, supabase);
      forgetLikeSummary(id);
      setHearts(old => ({ ...old, [id]: { ...known, liked_by_me: on, total: Math.max(0, known.total + (on ? 1 : -1)) } }));
    } catch { setProblem({ field: "send", error: "הלב לא נשמר. אפשר לנסות שוב." }); }
    finally { liking.current.delete(id); }
  }
  async function send(event) {
    event.preventDefault();
    if (sending.current || !uid || !kind) return;
    const shape = image => composeHere(replyTo ? "say" : kind.id, draft, { place, about, value, image });
    const first = shape(file ? "chosen" : null);
    if (first.error) { fail(first); return; }
    sending.current = true; setBusy(true); setProblem(null); setSaid("");
    const sender = uid;
    try {
      const image = !replyTo && kind.id === "image" ? await picture() : null;
      if (principal.current !== sender) return;
      const id = await within(addContribution({ ...shape(image).payload, parentId: replyTo?.id || null }));
      if (await landedElsewhere(id, place, supabase)) { fail({ field: "body", error: "כבר כתבת את אותן מילים במקום אחר באתר היום, ולכן לא נוסף כאן דבר. אפשר לשנות מעט את המילים ולשלוח." }); return; }
      clearHereDraft(); setDraft({ ...emptyHereDraft(), method: draft.method }); setFile(null); setReplyTo(null);
      const rows = await read();
      const up = rows?.some(row => row.id === id);
      setSaid(up ? "זה עלה, כאן וב" + doorOf({ type: place.type }).name + "." : kind.live || replyTo ? "נשלח. זה יופיע אחרי בדיקה קצרה." : "נשלח לאישור. עד אז רק מי שכתב ומי שמאשר רואים את זה.");
    } catch (error) { setProblem({ field: "send", error: sendFailure(error) }); }
    finally { sending.current = false; setBusy(false); }
  }
  async function remove(id) {
    setBusy(true); setProblem(null);
    const result = await deleteCommunityMessage(id, { principalKey: uid, getCurrentPrincipal: () => principal.current }).catch(() => ({ state: "unavailable" }));
    setBusy(false); setRemoving(null);
    if (result.state === "deleted") { setSaid("ההוספה נמחקה מכל המקומות."); read(); }
    else setProblem({ field: "send", error: "המחיקה לא הצליחה. אפשר לנסות שוב." });
  }

  if (!place) return <div className="here-com r29">
    <p className="here-com-lead">{isPersonalPath(href) ? "האזור האישי פרטי. שום דבר לא עובר מכאן לקהילה." : "כדי להוסיף או לקרוא תגובות, פותחים מספר, פוסט, נושא או ספר."}</p>
    <p className="r29-btn-group"><Link className="r29-btn is-quiet" to={communityEntry().path}>ל{communityEntry().name}</Link></p>
    {isPersonalPath(href) ? null : <Suspense fallback={null}><LiveStream2029 /></Suspense>}
  </div>;

  if (auth.loading || uid && !auth.verified) return <div className="here-com r29"><CanonicalProgress compact title="בודק את פרטי ההתחברות" /></div>;
  const wrong = field => problem?.field === field;
  const composer = !uid ? null : kind ? <form ref={form} className="here-com-form" onSubmit={send} aria-label={"הוספה על " + place.label} aria-busy={busy || undefined} noValidate>
    {kinds.length > 1 ? <div className="here-com-kinds" role="group" aria-label={"מה להוסיף על " + place.label}>{kinds.map(item =>
      <button data-action-id="here.kind" key={item.id} type="button" className="here-com-kind" aria-pressed={!replyTo && item.id === kind.id} onClick={() => choose(item.id)}><NavigationIcon2029 name={item.icon} size={22} /><span>{item.label}</span></button>)}</div> : null}
    {replyTo ? <p className="ucr-replying" role="status">תשובה ל{publicSpeakerName(replyTo.author) || "חבר הקהילה"} <button type="button" className="ucr-act" onClick={() => setReplyTo(null)}>ביטול</button></p> : <>
      {kind.id === "gem" ? <>
        <Field own={own} name="phrase" label="הביטוי" value={draft.phrase} maxLength={120} error={wrong("phrase")} onChange={event => write({ phrase: event.target.value })} />
        <div className="r29-field"><label htmlFor={own + "method"}>השיטה</label><select id={own + "method"} name="method" className="r29-input" value={method.key} onChange={event => write({ method: event.target.value })}>{METHODS.map(item => <option key={item.key} value={item.key}>{methodLabel(item.key)}</option>)}</select></div>
        <p className="here-com-value" aria-live="polite">{value ? <><bdi>{draft.phrase.trim()}</bdi>, {methodLabel(method.key)} <b>{value.toLocaleString("en")}</b></> : "המנוע של האתר מחשב. לא מקלידים ערך."}</p>
      </> : null}
      {kind.id === "image" ? <p className="r29-btn-group"><label className="r29-btn is-quiet here-com-file"><input name="image" type="file" accept="image/*" onChange={pick} /><NavigationIcon2029 name="gallery" size={20} /><span>{file ? "החלפת התמונה" : "בחירת תמונה"}</span></label>{file ? <span className="here-com-name">{file.name}</span> : null}</p> : null}
      {kind.id === "link" ? <>
        <Field own={own} name="to" label={place.label + " מתחבר אל"} value={draft.to} maxLength={160} error={wrong("to")} onChange={event => write({ to: event.target.value })} />
        {ends.length ? <div className="here-com-ends" role="group" aria-label="מהדרך שלך">{ends.map(end => <button key={end} type="button" className="ucr-act" aria-pressed={draft.to === end} onClick={() => write({ to: end })}>{end}</button>)}</div> : null}
      </> : null}
    </>}
    <div className="r29-field"><label htmlFor={own + "body"}>{replyTo ? "התשובה שלך" : kind.ask}</label>
      <textarea id={own + "body"} name="body" ref={bodyRef} className="r29-input" rows={3} dir="auto" maxLength={6000} value={draft.body} aria-invalid={wrong("body") || undefined} onChange={event => write({ body: event.target.value })} /></div>
    {replyTo ? null : <>
      {kind.id === "image" ? <Field own={own} name="credit" label="מי צילם" value={draft.credit} maxLength={80} error={wrong("credit")} onChange={event => write({ credit: event.target.value })} /> : null}
      {["gem", "hint", "link", "doc"].includes(kind.id) ? <Field own={own} name="source" label={kind.id === "doc" ? "מקור או קישור" : "מקור, לא חובה"} value={draft.source} maxLength={300} error={wrong("source")} onChange={event => write({ source: event.target.value })} /> : null}
      {["doc", "image"].includes(kind.id) ? <Field own={own} name="when" type="date" label="מתי זה קרה, אם ידוע" value={draft.when} onChange={event => write({ when: event.target.value })} /> : null}
    </>}
    {problem ? <p className="r29-status" data-state="error" role="alert">{problem.error}</p> : null}
    {said ? <p className="r29-status" data-state="success" role="status">{said}</p> : null}
    {busy ? <CanonicalProgress compact title={kind.id === "image" && !replyTo && !uploaded.current ? "מעלה את התמונה" : "שולח"} /> : null}
    <div className="r29-btn-group"><button data-action-id="here.send" type="submit" className="r29-btn is-primary" disabled={busy} aria-busy={busy}>{busy ? "שולח…" : kind.live || replyTo ? "פרסום התגובה" : "שליחה לאישור"}</button></div>
    <p className="here-com-note">{kind.live || replyTo ? "עולה מיד." : "עולה אחרי אישור."} ציבוריים: הטקסט, השם שלך, התאריך והמקום. הדרך, השמירות והמסע נשארים פרטיים.</p>
  </form> : closed ? <><p className="here-com-note">ל־{place.id} עוד אין חומר ציבורי, ולכן עוד אי אפשר להוסיף כאן. אפשר לכתוב עליו בקהילה.</p><p className="r29-btn-group"><Link className="r29-btn is-quiet" to={communityEntry().path}>ל{communityEntry().name}</Link></p></>
    : <p className="here-com-note">כרגע אפשר לקרוא כאן. הכתיבה עוד לא נפתחה.</p>;

  return <div className="here-com r29" data-here-place={key}>
    {!kind && said ? <p className="r29-status" data-state="success" role="status">{said}</p> : null}
    {!kind && problem ? <p className="r29-status" data-state="error" role="alert">{problem.error}</p> : null}
    <UnifiedCommentRoom2029 place={place} composer={composer || <></>} heading={"השיחה על " + place.label}
      rows={room.rows.map(row => hearts[row.id] ? { ...row, likes: hearts[row.id].total, liked: hearts[row.id].liked_by_me } : row)} onLike={heart}
      status={room.state === "loading" ? <CanonicalProgress compact title="קורא את השיחה" /> : room.state === "error" ? <></> : kind ? null : <p className="ucr-empty">עדיין אין תגובות כאן.</p>}
      onReplyTo={uid && kind ? row => { setReplyTo(row); setProblem(null); requestAnimationFrame(() => bodyRef.current?.focus()); } : null}
      extra={row => <>
        {row.waiting || row.parentId ? null : <Link className="ucr-from" to={communityThreadHref(row.id, { type: place.type })}>גם ב{doorOf({ type: place.type }).name}</Link>}
        {mine[row.id]?.canDelete ? removing === row.id
          ? <><button type="button" className="ucr-act" disabled={busy} onClick={() => remove(row.id)}>למחוק מכל המקומות</button><button type="button" className="ucr-act" onClick={() => setRemoving(null)}>השארה</button></>
          : <button type="button" className="ucr-act" onClick={() => setRemoving(row.id)}>מחיקה</button> : null}
      </>} />
    {room.state === "error" ? <p className="r29-btn-group"><span className="r29-status" role="status">התגובות לא נטענו.</span><button type="button" className="r29-btn is-quiet" onClick={read}>ניסיון נוסף</button></p> : null}
    {place.type === "post" ? <p className="here-com-note"><a href="#post-comments">כל התגובות מופיעות בסוף הפוסט</a></p> : null}
    <Suspense fallback={null}><LiveStream2029 /></Suspense>
  </div>;
}
