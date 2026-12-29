import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { postCommentAuthorHref, readCipherCommunityComments } from "./postComments2029.js";
import "./postComments2029.css";
import WaitingLine from "../WaitingLine.jsx";

const dateFormat = new Intl.DateTimeFormat("he-IL", { dateStyle: "medium" });

export default function CipherComments2029({ cipherId }) {
  const [result, setResult] = useState({ loading: true, rows: [] });
  useEffect(() => {
    let active = true;
    readCipherCommunityComments(cipherId, getPublicResearchClient()).then(
      rows => { if (active) setResult({ rows }); },
      () => { if (active) setResult({ error: true, rows: [] }); },
    );
    return () => { active = false; };
  }, [cipherId]);

  if (result.loading) return <WaitingLine className="r29-status">טוען תגובות…</WaitingLine>;
  if (result.error) return <p className="r29-status" role="alert">לא הצלחנו לטעון את התגובות.</p>;
  return <div className="sod29-post-comments r29">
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
    </ol> : <p>אין תגובות גלויות לצופן הזה.</p>}
    <p className="r29-hint">שליחת תגובות לצופן עדיין סגורה.</p>
  </div>;
}
