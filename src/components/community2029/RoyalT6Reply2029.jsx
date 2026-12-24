// Royal Community tour v6 — writing a reply, as in the chat (337, 24.12.2026). PREVIEW ONLY.
// The same composer pieces as the chat: the rich-text field (CommunityRichText2029), the «תשובה ל…» line, the counter, the quote, the same classes.
// It NEVER sends: there is no write path here. «פרסום» puts the text into the open conversation as a local draft that says so and disappears on refresh.
// In the live chat the same button publishes the reply into the thread, after the chat's own checks; a mail thread takes its replies by mail, so it has no composer.
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CommunityRichText2029 from "./CommunityRichText2029.jsx";
import { plainMessageText } from "../../lib/community/messageFormatting.js";

export const MAX_REPLY6 = 1500;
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

export function Composer6({ target, onCancel, onSend, inline = false }) {
  const [draft, setDraft] = useState(target?.quote ? `‹‹${target.quote}››\n` : "");
  const [notice, setNotice] = useState("");
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus?.({ preventScroll: false }); }, []);
  const plain = plainMessageText(draft).trim();
  const send = () => {
    if (!plain || plainMessageText(draft).length > MAX_REPLY6) return;
    onSend(draft);
    setDraft(""); setNotice("זו תצוגה מקדימה: התגובה נראית בשיחה כטיוטה ואינה נשמרת. בצ׳אט החי הכפתור הזה מפרסם אותה בשרשור.");
  };
  return <section className="sod29-community-composer t6-composer" data-compact="true" data-expanded="true" aria-label="כתיבת תגובה" data-inline={inline || undefined}>
    <label className="sod29-community-sr-only" htmlFor={"t6-draft-" + target.id}>מה תרצו להגיב?</label>
    <div className="sod29-community-reply-target"><span>תשובה ל{target.authorName}</span><button type="button" onClick={onCancel}>ביטול תשובה</button></div>
    <div className="sod29-community-compose-row"><div className="sod29-community-compose-input">
      <CommunityRichText2029 inputRef={ref} id={"t6-draft-" + target.id} value={draft} onChange={setDraft} expanded onKeyDown={e => { if (e.key === "Escape" && !draft) onCancel(); }} placeholder="הוסף תגובה…" />
    </div></div>
    <div className="sod29-community-composer-bottom"><small>{plainMessageText(draft).length}/{MAX_REPLY6}</small>
      <div className="sod29-community-composer-actions"><button type="button" className="sod29-community-primary" disabled={!plain || plainMessageText(draft).length > MAX_REPLY6} onClick={send}>פרסום</button></div>
    </div>
    {notice ? <p className="sod29-community-status t6-composer-note" role="status">{notice}</p> : null}
  </section>;
}

// A composer placed in the reply slot of its message (as the chat does), or inline when there is no slot.
export function ReplyHost6({ target, scope, onCancel, onSend }) {
  const slot = useSlot(target?.id, scope);
  if (!target) return null;
  const node = <Composer6 key={target.id} target={target} onCancel={onCancel} onSend={onSend} />;
  return slot ? createPortal(node, slot) : null;
}
