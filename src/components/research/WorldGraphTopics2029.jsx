import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchEntityListByType } from "../../lib/research/entityHubProjection.js";
import { fetchCanonicalGraphEntityFindings } from "../../lib/research/entityGraphFinding.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { worldRelationCounterpart } from "../../lib/research/world2029Presentation.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";

const PAGE_SIZE = 4;
const RELATION_LABELS = {
  contains: "הכלה", represents: "ייצוג", opposite_of: "ניגוד",
  relates_to: "קשר מתועד", seeded_by: "מקור ראשוני",
};

function TopicRelations({ node }) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let active = true;
    fetchCanonicalGraphEntityFindings(node.id, { anchorNode: node, client: getPublicResearchClient(), relationLimit: 40 })
      .then((findings) => {
        if (active) setState({ rows: findings.flatMap((finding) => {
          const target = worldRelationCounterpart(finding, node.id);
          return target?.label ? [{ finding, target }] : [];
        }) });
      })
      .catch(() => { if (active) setState({ error: true }); });
    return () => { active = false; };
  }, [node]);
  if (!state) return <p role="status">טוען קשרי עץ…</p>;
  if (state.error) return <p role="status">קשרי העץ אינם זמינים כרגע.</p>;
  if (!state.rows.length) return <p>לא נמצאו קשרים בחלון הקריאה.</p>;
  return <ul>{state.rows.map(({ finding, target }) => <li key={finding.id}>
    {RELATION_LABELS[finding.source?.method] || "קשר בעץ"} · {target.href
      ? <Link to={target.href}>{target.label}</Link> : target.type === "number" && /^\d+$/.test(target.label)
        ? <Link to={`/number/${target.label}`}>{target.label}</Link> : target.label}
  </li>)}</ul>;
}

function GraphTopicCard({ node }) {
  const [open, setOpen] = useState(false);
  return <article>
    <div><span>{node.type === "theme" ? "נושא בעץ" : "מושג בעץ"}</span></div>
    <h3>{node.label}</h3>
    <ContentCardDate2029 label="נוסף לעץ" value={node.created_at} />
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>קשרים בעץ</summary>
      {node.description ? <p>{node.description}</p> : null}
      {open ? <TopicRelations node={node} /> : null}
    </details>
  </article>;
}

export default function WorldGraphTopics2029({ query }) {
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ rows: [], pending: true });
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchEntityListByType({ worldSubjects: true, client: getPublicResearchClient(), q: query,
        limit: PAGE_SIZE, offset, signal: controller.signal }).then((page) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({ rows: offset ? [...previous.rows, ...page.rows] : page.rows, hasMore: page.hasMore }));
      }).catch(() => {
        if (!controller.signal.aborted) setState((previous) => ({ ...previous, pending: false, error: true }));
      });
    }, query && !offset ? 260 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, offset, retry]);

  return <section aria-labelledby="world-graph-topics-title">
    <h3 id="world-graph-topics-title">נושאים ומושגים בעץ</h3>
    <div className="sod29-world-public-material-grid">{state.rows.map((node) => <GraphTopicCard node={node} key={node.id} />)}</div>
    {state.pending ? <p role="status">טוען נושאים ומושגים…</p> : null}
    {state.error ? <p role="status">הנושאים מהעץ אינם זמינים כרגע. <button type="button"
      onClick={() => { setState((current) => ({ ...current, pending: true, error: false })); setRetry((value) => value + 1); }}>נסה שוב</button></p> : null}
    {!state.pending && !state.error && !state.rows.length ? <p>לא נמצאו נושאים או מושגים בחיפוש.</p> : null}
    {state.hasMore && !state.error ? <button type="button" className="sod29-action" disabled={state.pending}
      onClick={() => { setState((current) => ({ ...current, pending: true, error: false })); setOffset(state.rows.length); }}>
      עוד נושאים ומושגים
    </button> : null}
  </section>;
}
