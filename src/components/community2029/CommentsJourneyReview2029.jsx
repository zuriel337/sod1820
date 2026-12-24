import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import { openBarShare } from "../../lib/share/barShare2029.js";
import { placeSubject, placeWritable } from "../../lib/community/communityDiscussion2029.js";
import { commentContextActions, placeKind, PLACE_LABEL } from "../../lib/community/commentContextActions2029.js";
import { use2029Shell } from "../experience2029/SystemFrame2029.jsx";
import UnifiedCommentRoom2029 from "./UnifiedCommentRoom2029.jsx";
import "../experience2029/royal2029.css";
import "./commentsJourneyReview2029.css";

// The existing post room, for a side-by-side check only (?old=1 on the post step). It reads the real public comments of one real post as a guest; nothing is written.
const LegacyPostRoom = React.lazy(() => import("../experience2029/PostComments2029.jsx"));

// OWNER-REVIEW ONLY (ZURIEL 24.12.2026, 337): one user journey across six kinds of content, to see that the comment experience is the same everywhere:
// post → journey → station → cipher → number → book → the community. Everything here is DEMONSTRATION data (marked on every room and on the page): nothing is read from or written to the
// server, nothing is saved. One shared store, so a like, a reply or a new comment made in a place appears in the community step with «נכתב ב…» and an exact link, same thread, same likes.
// The bar offers comment · save · share · continue through the existing owners (see commentContextActions2029): share is the REAL openBarShare, comment focuses the room's one composer,
// continue moves to the next step the place itself names; save here is a demonstration toggle (the canonical usePersonalSave2029 is wired by each place's owner with a real entity).
const T = (m) => new Date(Date.now() - m * 60000).toISOString();
const PLACES = [
  { key: "post", type: "post", id: "5147", title: "מה מסתתר מאחורי המספר 358", lead: "פוסט · קריאה קצרה על דרך הפענוח" },
  { key: "journey", type: "journey", id: "mashiach-358", title: "מסע משיח · 358", lead: "מסע · שבע תחנות" },
  { key: "station", type: "journey", id: "mashiach-358#st-358-sefer", title: "תחנה 2 · מהספר אל המספר", lead: "תחנה במסע משיח" },
  { key: "cipher", type: "els", id: "cipher-demo-1", title: "צופן במגילת אסתר", lead: "צופן · דילוג 358" },
  { key: "number", type: "number", id: "358", title: "המספר 358", lead: "דף מספר · ממצאים וקשרים" },
  { key: "book", type: "book", id: "ahavat-torah", title: "אהבת התורה", lead: "ספר · פרק פתיחה" },
];
const NEXT = { post: "journey", journey: "station", station: "cipher", cipher: "number", number: "book", book: "community", community: "post" };
const SEED = [
  { id: "p1", place: "post", author: "נועה", text: "הסבר ברור. את הקישור לחישוב עצמו מצאתי רק אחרי שקראתי פעמיים.", at: T(95), likes: 4 },
  { id: "p2", place: "post", parentId: "p1", author: "אורי", text: "מסכים. כדאי להוסיף שורה שמסבירה מאיפה בא 358.", at: T(80), likes: 1 },
  { id: "p3", place: "post", parentId: "p1", author: "מערכת כי לה׳ המלוכה", verified: true, text: "נוסיף. תודה על ההערה.", at: T(70), likes: 2 },
  { id: "p4", place: "post", parentId: "p1", author: "דנה", text: "גם אני נתקעתי שם.", at: T(60), likes: 0 },
  { id: "j1", place: "journey", author: "יעל", text: "התחלתי היום את המסע. הפתיחה מזמינה.", at: T(200), likes: 3 },
  { id: "s1", place: "station", author: "אביעד", text: "בתחנה הזו הבנתי למה הספר פותח דווקא כך.", at: T(150), likes: 5 },
  { id: "c1", place: "cipher", author: "רותי", text: "אפשר לראות את הרצף בבירור כשמקטינים את הדילוג.", at: T(300), likes: 2 },
  { id: "n1", place: "number", author: "משה", text: "הקשר ל־דוד מלך משיח נראה לי מדויק יותר ממה שחשבתי.", at: T(500), likes: 6 },
  { id: "b1", place: "book", author: "שרה", text: "פרק הפתיחה קצר ועמוק. קראתי אותו שלוש פעמים.", at: T(900), likes: 1 },
];
const hrefOf = (step, id) => `?view=comments&step=${step}#ucr-${id}`;

export default function CommentsJourneyReview2029() {
  const [params, setParams] = useSearchParams();
  const auth = useAuth();
  const stepKey = [...PLACES.map(p => p.key), "community"].includes(params.get("step")) ? params.get("step") : "post";
  const [rows, setRows] = useState(SEED);
  const [saved, setSaved] = useState(() => new Set()), [note, setNote] = useState("");
  const composer = useRef(null);
  const place = PLACES.find(p => p.key === stepKey) || null;
  const subject = place ? placeSubject(place.type === "els" ? "post" : place.type, place.id) || { type: place.type, id: place.id } : { type: "community", id: "community" };
  const kind = place ? placeKind(place.type, place.id) : "community";
  const go = useCallback(key => { setNote(""); setParams(p => { const n = new URLSearchParams(p); n.set("step", key); return n; }, { replace: false }); window.scrollTo({ top: 0 }); }, [setParams]);

  const like = id => setRows(rs => rs.map(r => r.id === id ? { ...r, liked: !r.liked, likes: Math.max(0, (r.likes || 0) + (r.liked ? -1 : 1)) } : r));
  const send = key => ({ text, parentId }) => setRows(rs => [...rs, { id: "n" + rs.length + Date.now(), place: key, parentId, author: "את/ה", text, at: new Date().toISOString(), likes: 0 }]);
  const fromTag = key => { const p = PLACES.find(x => x.key === key); return { id: p.key, label: `${PLACE_LABEL[placeKind(p.type, p.id)]} «${p.title}»`, href: hrefOf(p.key, "") }; };

  const actions = useMemo(() => commentContextActions({ type: place ? place.type : "community", id: place ? place.id : "community" }, { saved: place ? saved.has(place.key) : false }).map(a => ({
    ...a, onSelect: () => {
      if (a.id === "comment") { if (place) { composer.current?.focus(); composer.current?.scrollIntoView({ block: "center", behavior: "smooth" }); } else setNote("בקהילה כותבים בתוך המקום עצמו. אפשר לפתוח את המקום מהתג «נכתב ב…»."); }
      else if (a.id === "save") { if (place) setSaved(s => { const n = new Set(s); n.has(place.key) ? n.delete(place.key) : n.add(place.key); return n; }); setNote("בפריוויו השמירה היא הדגמה בלבד. היא לא נכתבת."); }
      else if (a.id === "share") { const taken = openBarShare({ url: location.href, title: place?.title || "קהילת תורת הרמז", type: "post", label: place ? PLACE_LABEL[kind] : "הקהילה" }); if (!taken) setNote("חלון השיתוף נפתח כאן מסרגל הפעולות."); }
      else go(NEXT[place ? place.key : "community"]);
    },
  })), [place, kind, saved, go]);
  // The bar's registration comes through the shell context (registerToolDock), so this lazy room imports no frame module of its own (Speed Law: the frame chunk count stays).
  const { registerToolDock } = use2029Shell();
  const projection = useMemo(() => ({ surface: "community", actions }), [actions]);
  useEffect(() => registerToolDock(projection), [registerToolDock, projection]);
  const hasDock = true;

  useEffect(() => { const id = location.hash.replace(/^#/, ""); if (id) document.getElementById(id)?.scrollIntoView({ block: "center" }); }, [stepKey]);
  const guest = !auth?.user?.id;

  return <main className="cjr r29" dir="rtl" lang="he" data-step={stepKey}>
    <nav className="cjr-steps" aria-label="מסלול ההדגמה">
      {[...PLACES, { key: "community", type: "community", id: "community", title: "הקהילה" }].map((p, i) => <button key={p.key} type="button" className="r29-chip" aria-current={p.key === stepKey ? "step" : undefined} aria-pressed={p.key === stepKey} onClick={() => go(p.key)}>
        {i + 1}. {p.key === "community" ? "בקהילה" : PLACE_LABEL[placeKind(p.type, p.id)]}</button>)}
    </nav>
    <p className="cjr-note" role="status">{note || (hasDock ? "הסרגל התחתון מציע תגובה, שמירה, שיתוף והמשך לפי המקום." : "")}</p>
    {place ? <>
      <header className="cjr-head"><small>{place.lead}</small><h1>{place.title}</h1>
        <p>{place.key === "post" ? "כאן יושב גוף הפוסט. החדר שמתחתיו זהה בכל מקום באתר." : "כאן יושב תוכן המקום. החדר שמתחתיו זהה בכל מקום באתר."}</p></header>
      {place.key === "post" ? <p className="cjr-cmp"><button type="button" className="r29-btn is-quiet" aria-pressed={params.get("old") === "1"} onClick={() => setParams(p => { const n = new URLSearchParams(p); params.get("old") === "1" ? n.delete("old") : n.set("old", "1"); return n; })}>{params.get("old") === "1" ? "חזרה לחדר האחיד" : "השוואה: החדר הקיים בפוסט"}</button></p> : null}
      {place.key === "post" && params.get("old") === "1" ? <React.Suspense fallback={null}><LegacyPostRoom postId={5147} href="/" title={place.title} /></React.Suspense> : <UnifiedCommentRoom2029 demo guest={false} place={{ ...subject, kind }} rows={rows.filter(r => r.place === place.key)} onLike={like} onSend={send(place.key)} composerRef={composer} loginHref="/login" />}
      <p className="cjr-next"><button type="button" className="r29-btn" onClick={() => go(NEXT[place.key])}>{actions.find(a => a.id === "continue")?.label}</button>
        <span>{placeWritable(subject.type) ? "" : "בפועל הכתיבה כבויה עד שהשרת מאמת את המקום (הצעת SQL, לא הוחלה)."}</span></p>
    </> : <>
      <header className="cjr-head"><small>קהילת תורת הרמז</small><h1>כל התגובות במקום אחד</h1>
        <p>אותה תגובה, אותו שרשור ואותם לייקים. התג «נכתב ב…» מוביל למקום המדויק.</p></header>
      <section className="ucr r29" aria-label="תגובות מכל המקומות"><ol className="ucr-list">
        {[...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).filter(r => !r.parentId).map(r => {
          const p = PLACES.find(x => x.key === r.place), tag = fromTag(r.place), replies = rows.filter(x => x.parentId === r.id);
          return <li key={r.id} className="ucr-thread">
            <div className="ucr-row"><span className="ucr-avatar" aria-hidden="true">{(publicSpeakerName(r.author) || "ח").slice(0, 1)}</span><div className="ucr-main">
              <p className="ucr-who"><strong>{publicSpeakerName(r.author) || "חבר הקהילה"}</strong><time dateTime={r.at}>{new Date(r.at).toLocaleString("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time></p>
              <p className="ucr-text">{r.text}</p>
              <div className="ucr-actions"><button type="button" className="ucr-act" aria-pressed={Boolean(r.liked)} onClick={() => like(r.id)}><span aria-hidden="true">{r.liked ? "♥" : "♡"}</span>{r.likes ? <b className="ucr-n">{r.likes}</b> : null}</button>
                <Link className="ucr-from" to={hrefOf(p.key, r.id)}>נכתב ב{tag.label}</Link>
                {replies.length ? <span className="cjr-rc">{replies.length} תגובות בשרשור</span> : null}</div></div></div>
          </li>;
        })}
      </ol><p className="ucr-demo">נתוני הדגמה · מה שנכתב כאן נשאר בדפדפן ואינו נשלח</p></section>
      <p className="cjr-next"><button type="button" className="r29-btn" onClick={() => go("post")}>חזרה להתחלה</button></p>
    </>}
  </main>;
}
