// Royal Community tour v6 — the pieces of the stream (337, 24.12.2026). PREVIEW ONLY: props in, markup out. One message component (LiveMessage) for every message.
import React from "react";
import { LiveMessage } from "./CommunityLive2029.jsx";
import { sourceOf } from "../../lib/community/communityRoyalSources2029.js";
import { kindOf, KINDS } from "../../lib/community/siteVsCommunity2029.js";
import { rowOf, replyTrace } from "../../lib/community/communityRoyalTour6.js";
import { useReply6 } from "./RoyalT6Reply2029.jsx";
import GematriaEntry6 from "./RoyalT6Gematria2029.jsx";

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
  // Gematria a member added to the library: its own entry (numeral and phrases), not a chat message.
  if (msg.source === "gematria") return <GematriaEntry6 msg={msg} />;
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

const Voice = ({ id }) => { const v = sourceOf(id), k = kindOf(id); return <span className="rt-voice" data-hue={v.hue} data-kind={k}><i aria-hidden="true" />{v.label}{k === "site" && <small className="rt-kind">{KINDS.site.label}</small>}</span>; };

export const ThreadHead6 = ({ unit }) => <p className="t6-headline">
  <Voice id={unit.source} />
  {unit.thread && <span className="t6-count"><b>{unit.count}</b> הודעות · {unit.writers.length} כותבים</span>}
</p>;

