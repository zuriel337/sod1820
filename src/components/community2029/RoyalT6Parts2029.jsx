// Royal Community tour v6 — the pieces of the stream (337, 24.12.2026). PREVIEW ONLY: props in, markup out. One message component (LiveMessage) for every message.
import React from "react";
import { LiveMessage } from "./CommunityLive2029.jsx";
import { Voice } from "./RoyalTourParts2029.jsx";
import { rowOf, replyTrace } from "../../lib/community/communityRoyalTour6.js";
import { findingLine } from "../../lib/community/communityRoyalTour6Findings.js";
import { useReply6 } from "./RoyalT6Reply2029.jsx";

const NO_PROFILES = Object.freeze({});
// A chat message is shared through its thread path (root … itself); a mail has no public page of its own.
const pathOf = (unit, msg) => {
  if (msg.source !== "chat") return undefined;
  const by = new Map(unit.msgs.map(x => [x.msg.sourceRef, x]));
  const path = [];
  for (let cur = by.get(msg.sourceRef); cur && path.length < 30; cur = cur.replyTo ? by.get(cur.replyTo.sourceRef) : null) path.unshift(cur.msg.id);
  return path.length ? path : undefined;
};

// One message of a unit, with the trace of the message it answers when (and only when) the source proved the link.
export function Msg6({ unit, item, index = 0, trace = true }) {
  const { msg, replyTo } = item;
  const t = trace ? replyTrace(replyTo) : null;
  const reply = useReply6();
  const row = rowOf(msg);
  // Only a community message can be answered here (as in the chat); a mail is answered by mail and a group message in its group.
  const canReply = Boolean(reply) && msg.source === "chat";
  const drafts = canReply ? reply.draftsFor(row.id) : [];
  return <div className="t6-msg" data-source={msg.source} data-kind={msg.kind} data-writer={msg.slug || msg.writer || undefined} style={{ "--t6-i": index }}>
    {t && <p className="t6-trace" data-reply-to={replyTo.sourceRef}><span aria-hidden="true">↩</span> בתשובה ל־<b>{t.writer}</b>{t.excerpt ? <q>{t.excerpt}</q> : null}</p>}
    {msg.source === "mail" && msg.basis && !unit.thread && msg.subject ? <h3 className="t6-subject" dir="auto">{msg.subject}</h3> : null}
    <LiveMessage row={row} instance="t6-" accountProfiles={NO_PROFILES} linkAuthor={false} sharePath={pathOf(unit, msg)} onReply={canReply ? reply.onReply : undefined} replyInPreview={canReply} />
    {drafts.map(d => <div className="t6-draft" key={d.id} data-published={d.published || undefined}><p className="t6-draft-note">{d.published ? "פורסם בקהילה עכשיו" : "טיוטה בתצוגה מקדימה · לא נשמרה ולא פורסמה"}</p>
      <LiveMessage row={d} instance="t6d-" accountProfiles={NO_PROFILES} linkAuthor={false} /></div>)}
  </div>;
}

export const ThreadHead6 = ({ unit }) => <p className="t6-headline">
  <Voice id={unit.source} />
  {unit.thread && <span className="t6-count"><b>{unit.count}</b> הודעות · {unit.writers.length} כותבים</span>}
</p>;

// The findings of a number, as one quiet line under the conversation: open to the public, and how many were approved. Never a card.
export function FindingLine6({ numbers, onOpen }) {
  const lines = numbers.map(findingLine).filter(Boolean).slice(0, 3);
  if (!lines.length) return null;
  return <p className="t6-findings" aria-label="ממצאים על המספרים בשיחה">
    {lines.map(l => <button key={l.number} type="button" onClick={() => onOpen(l.number)}><b>{l.number}</b><span>{l.total} ממצאים{l.approved ? ` · ${l.approved} אושרו` : ""}</span></button>)}
  </p>;
}
