import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { postCommentAuthorHref, readCipherCommunityComments } from "./postComments2029.js";
import "./postComments2029.css";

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

  if (result.loading) return <p className="r29-status" role="status">טוען תגובות…</p>;
  if (result.error) return <p className="r29-status" role="alert">לא הצלחנו לטעון את התגובות.</p>;
  return <CipherCommentList2029 rows={result.rows} />;
}

export function CipherCommentList2029({rows, renderAction}) {
  return <div className="sod29-post-comments r29">
    {rows.length ? <ol className="sod29-post-comment-list">
      {rows.map(comment => {
        const author = comment.author || "חבר הקהילה";
        const authorHref = postCommentAuthorHref(comment.authorKey);
        return <li key={comment.id} className={comment.parentId ? "is-reply" : undefined}>
          <header>
            {authorHref ? <Link className="sod29-post-comment-author" to={authorHref}><strong>{author}</strong></Link> : <strong>{author}</strong>}
            {comment.date && Number.isFinite(Date.parse(comment.date)) ? <time dateTime={comment.date}>{dateFormat.format(new Date(comment.date))}</time> : null}
          </header>
          <p dir="auto">{comment.text}</p>
          {renderAction?.(comment)}
        </li>;
      })}
    </ol> : <p>אין תגובות גלויות לצופן הזה.</p>}
    {!renderAction && <p className="r29-hint">שליחת תגובות לצופן עדיין סגורה.</p>}
  </div>;
}
