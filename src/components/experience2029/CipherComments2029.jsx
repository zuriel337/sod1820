import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { postCommentAuthorHref, readCipherCommunityComments } from "./postComments2029.js";
import "./postComments2029.css";
import WaitingLine from "../WaitingLine.jsx";

const Discussion = import.meta.env?.ROYAL_GROUP_REVIEW === true
  ? React.lazy(() => import("../community2029/CommunityDiscussion2029.jsx")) : null;
const dateFormat = new Intl.DateTimeFormat("he-IL", { dateStyle: "medium" });

export default function CipherComments2029({ cipherId, cipher, inCommunity = false }) {
  const slug = Discussion && cipher?.tier === "library" && cipher.sourceKind === "published_saved_cipher"
    && cipher.id === cipherId && cipher.sourceRef === "els_records:" + cipherId ? cipher.slug : null;
  const [result, setResult] = useState({ loading: true, rows: [] });
  useEffect(() => {
    let active = true;
    const client = getPublicResearchClient();
    const read = slug ? import("../../lib/community/communityDiscussion2029.js")
      .then(m => m.readCipherHistory(m.cipherSubject(cipherId,slug),client))
      : readCipherCommunityComments(cipherId,client);
    read.then(
      rows => { if (active) setResult({ rows }); },
      () => { if (active) setResult({ error: true, rows: [] }); },
    );
    return () => { active = false; };
  }, [cipherId,slug]);

  if (result.loading) return <WaitingLine className="r29-status">טוען תגובות…</WaitingLine>;
  if (result.error) return <p className="r29-status" role="alert">לא הצלחנו לטעון את התגובות.</p>;
  return <div className="sod29-post-comments r29">
    {slug && !inCommunity && <Link className="r29-btn is-quiet" to="/community/chat?review=groups#groups"
      state={{communityCipher:{id:cipherId,slug}}}>לשיחה בקהילת הרמז ←</Link>}
    {slug && <Discussion cipher={cipher} expanded/>}
    {slug && result.rows.length > 0 && <h3>תגובות קודמות לצופן</h3>}
    {result.rows.length ? <ol className="sod29-post-comment-list">
      {result.rows.map(comment => {
        const author = comment.author || "חבר הקהילה";
        const authorHref = postCommentAuthorHref(comment.authorKey);
        return <li key={comment.id} className={comment.parentId ? "is-reply" : undefined}>
          <header>
            {authorHref ? <Link className="sod29-post-comment-author" to={authorHref}><strong>{author}</strong></Link> : <strong>{author}</strong>}
            {comment.date && Number.isFinite(Date.parse(comment.date)) ? <time dateTime={comment.date}>{dateFormat.format(new Date(comment.date))}</time> : null}
          </header>
          <p dir="auto">{comment.text}</p>
        </li>;
      })}
    </ol> : !slug && <p>אין תגובות גלויות לצופן הזה.</p>}
    {!slug && <p className="r29-hint">שליחת תגובות לצופן עדיין סגורה.</p>}
  </div>;
}
