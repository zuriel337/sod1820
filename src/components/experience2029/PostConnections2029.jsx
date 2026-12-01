import React, { useEffect, useState } from "react";
import "./postCategories2029.css";
import "./royal2029.css";

// Canonical public connections in the Post details. Preserve the existing chip addresses
// for exact return, and load the underlying readers only on open or on a deep link.
export const POST_CONNECTIONS_ANCHOR_2029 = "post-public-connections";
export const POST_CONNECTIONS_VISIBLE_2029 = 4;
export const postConnectionAnchor2029 = (finding) => `post-connection-${finding.id}`;

export default function PostConnections2029({ post = null, findings = [], onOpen, focusId = "", read = null, sourceRef }) {
  const given = Array.isArray(findings) ? findings.filter(item => item?.href && item?.label) : [];
  const [loaded, setLoaded] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!post) return undefined;
    let alive = true;
    (async () => {
      try {
        const reader = read || (await import("../../lib/research/postGraphConnections2029.js")).readPublicPostConnections;
        const result = await reader(post, { root: sourceRef?.current });
        if (alive) setLoaded(result);
      } catch { if (alive) setLoaded({ items: [], partial: true }); }
    })();
    return () => { alive = false; };
  }, [post, read, sourceRef]);
  const rows = [];
  const keys = new Set();
  for (const item of [...given, ...(loaded?.items || [])]) {
    if (!item.href || !item.label || keys.has(item.href) || keys.has(item.id)) continue;
    keys.add(item.href);
    keys.add(item.id);
    rows.push(item);
  }
  const groups = [
    { label: "מספרים", rows: rows.filter(item => item.kind === "מספר" || /^\/(?:2029\/)?number\//.test(item.href)) },
    { label: "ממצאים", rows: rows.filter(item => item.kind === "ממצא") },
    { label: "חיבורים נוספים", rows: rows.filter(item => !["מספר", "ממצא"].includes(item.kind) && !/^\/(?:2029\/)?number\//.test(item.href)) },
  ].filter(group => group.rows.length);
  const hidden = groups.flatMap(group => group.rows.slice(POST_CONNECTIONS_VISIBLE_2029));
  const targetHidden = focusId && hidden.some(item => postConnectionAnchor2029(item) === focusId);
  const expanded = open || targetHidden;
  if (loaded && !groups.length && !loaded.partial) return null;
  return <nav id={POST_CONNECTIONS_ANCHOR_2029} className="post-connections r29 is-open" aria-label="חיבורי הפוסט" data-experience-capability="post-public-connections" aria-busy={!loaded}>
    {groups.map(group => <div key={group.label} className="post-connections-group">
      <span className="post-connections-kicker">{group.label}</span>
      <div className="k29-cats post-connections-list">
        {(expanded ? group.rows : group.rows.slice(0, POST_CONNECTIONS_VISIBLE_2029)).map(item => <a key={item.id} id={postConnectionAnchor2029(item)}
          className={item.kind === "ממצא" ? "r29-card post-connection-finding" : "k29-cat"} href={item.href}
        title={item.reason || undefined} data-post-connection={item.id} onClick={event => onOpen?.(event, item.href, item)}>
          {item.label}{item.value ? <b>{item.value}</b> : null}
        </a>)}
      </div>
    </div>)}
    {hidden.length && !expanded ? <button type="button" className="k29-cat post-connections-more" aria-expanded="false" onClick={() => setOpen(true)}>עוד {hidden.length}</button> : null}
    {loaded?.partial ? <p role="status">חלק מהחיבורים אינם זמינים כאן.</p> : null}
  </nav>;
}
