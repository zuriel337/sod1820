// Royal Community tour v6 — writing a reply, as in the chat (337, 24.12.2026). PREVIEW ONLY.
// The same composer pieces as the chat: the rich-text field (CommunityRichText2029), the «תשובה ל…» line, the counter, the quote, the same classes.
// What «פרסום» does is decided by replyMode (communityRoyalTour6Reply.js), with the chat's own lock and sign-in: in the read-only review build it is a local draft that says so;
// in the published artifact, for a verified signed-in member, it publishes through the chat's publisher. A mail thread takes its replies by mail, so it has no composer.
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CommunityRichText2029 from "./CommunityRichText2029.jsx";
import { Link } from "react-router-dom";
import { plainMessageText } from "../../lib/community/messageFormatting.js";
import { MAX_REPLY6, MODE_NOTE6 } from "../../lib/community/communityRoyalTour6Reply.js";
import { communityShareOwnWords } from "../../lib/community/communityShareHandoff.js";

export { MAX_REPLY6 };
// onReply(row, quote?) comes from the view; absent where replying is not offered (mail, site publications).
export const Reply6Context = createContext(null);
export const useReply6 = () => useContext(Reply6Context);

// The composer opens inside the message it answers (the existing «reply slot» of every message), or at the foot of the open thread.
export function useSlot(id, scope) {
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    if (!id) { setSlot(null); return undefined; }
    const find = () => {
      const all = [...document.querySelectorAll("[data-reply-slot]")].filter(el => el.dataset.replySlot === id);
      // with a thread open, the copy inside the sheet is the one in front of the reader; otherwise the one in the stream
      return (scope === "sheet" ? all.find(el => el.closest(".t6-panel")) : all.find(el => !el.closest(".t6-panel"))) || null;
    };
    setSlot(find());
    const t = setTimeout(() => setSlot(find()), 60);
    return () => clearTimeout(t);
  }, [id, scope]);
  return slot;
}

export function Composer6({ target, mode, loginHref, onCancel, onSend }) {
  const [draft, setDraft] = useState(target?.quote ? `‹‹${target.quote}››\n` : "");
  const [notice, setNotice] = useState(MODE_NOTE6[mode] || "");
  const [sending, setSending] = useState(false);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus?.({ preventScroll: false }); }, []);
  useEffect(() => { setNotice(MODE_NOTE6[mode] || ""); }, [mode]);
  const len = plainMessageText(draft).length, plain = plainMessageText(draft).trim();
  const ownWords = communityShareOwnWords(draft);
  const blocked = mode === "wait" || mode === "unverified" || mode === "guest";
  const send = async () => {
    if (!plain || len > MAX_REPLY6 || !ownWords || sending || blocked) return;
    setSending(true);
    const res = await onSend(draft, len);
    setSending(false);
    if (res?.kind === "failed") return setNotice("לא הצלחנו לפרסם את התגובה. הטיוטה נשמרה לניסיון חוזר.");
    if (res?.kind === "blocked") return setNotice(MODE_NOTE6[res.reason] || "אי אפשר לשלוח את התגובה כרגע.");
    setDraft("");
    if (res?.kind === "draft") setNotice(MODE_NOTE6.preview);
  };
  return <section className="sod29-community-composer t6-composer" data-compact="true" data-expanded="true" data-mode={mode} aria-label="כתיבת תגובה">
    <label className="sod29-community-sr-only" htmlFor={"t6-draft-" + target.id}>מה תרצו להגיב?</label>
    <div className="sod29-community-reply-target"><span>תשובה ל{target.authorName}</span><button type="button" onClick={onCancel}>ביטול תשובה</button></div>
    <div className="sod29-community-compose-row"><div className="sod29-community-compose-input">
      <CommunityRichText2029 inputRef={ref} id={"t6-draft-" + target.id} value={draft} onChange={setDraft} expanded disabled={sending} onKeyDown={e => { if (e.key === "Escape" && !draft) onCancel(); }} placeholder="הוסף תגובה…" />
    </div></div>
    {draft && !ownWords ? <p className="sod29-community-own-words" role="status">כתבו כמה מילים משלכם (מחשבה, שאלה או הסבר) לצד הקישור, ואז אפשר לפרסם.</p> : null}
    <div className="sod29-community-composer-bottom"><small>{len}/{MAX_REPLY6}</small>
      <div className="sod29-community-composer-actions"><button type="button" className="sod29-community-primary" disabled={!plain || len > MAX_REPLY6 || !ownWords || sending || blocked} onClick={send}>{sending ? "שולח…" : "פרסום"}</button></div>
    </div>
    {notice ? <p className="sod29-community-status t6-composer-note" role="status" data-mode={mode}>{notice}{mode === "guest" && loginHref ? <> <Link to={loginHref}>נרשמים בשנייה ←</Link></> : null}</p> : null}
  </section>;
}

// A composer placed in the reply slot of its message (as the chat does), or inline when there is no slot.
export function ReplyHost6({ target, scope, mode, loginHref, onCancel, onSend }) {
  const slot = useSlot(target?.id, scope);
  if (!target) return null;
  const node = <Composer6 key={target.id} target={target} mode={mode} loginHref={loginHref} onCancel={onCancel} onSend={onSend} />;
  return slot ? createPortal(node, slot) : null;
}
