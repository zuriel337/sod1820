// "חיבורים" on a writer page (337, 24.12.2026): from the writer's own public material to the number pages, the topics and the one tree. Only links the material already proves:
// the numbers are those of the writer's public gematria, the topics are the writer's topic rows with an address, the tree link is the shared world address filtered to this writer.
import React from "react";
import { Link } from "react-router-dom";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { connectionNumbers, connectionTopics } from "./contributorConnections2029.js";

export default function ContributorConnections2029({ view, slug = "" }) {
  const history = view?.discoveries?.availability === "ok" ? view.discoveries.history : [];
  const numbers = connectionNumbers(history), topics = connectionTopics(view?.items), allTopics = (view?.items || []).filter(item => item?.type === "topics" && item.href).length, name = view?.profile?.name || "הכותב";
  if (!numbers.length && !topics.length) return null;
  const tree = numbers.length && /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,95}$/u.test(slug) ? numberWorldHref({ value: numbers[0].value, kind: "findings", researcher: slug }) : null;
  return <section className="r29 pc-connections" aria-labelledby="pc-connections-title">
    <h2 id="pc-connections-title">חיבורים</h2>
    {numbers.length ? <div className="pc-conn-row"><h3>מספרים של {name}</h3>
      <ul>{numbers.map(item => <li key={item.value}><Link className="r29-chip" to={`${NUMBER_PAGE_BASE}/${item.value}`}><bdi className="pc-number">{item.value}</bdi>{item.count > 1 ? <small>{item.count}</small> : null}</Link></li>)}</ul></div> : null}
    {topics.length ? <div className="pc-conn-row"><h3>טופיקים</h3>
      <ul>{topics.map(item => <li key={item.id}><a className="r29-chip" href={item.href}>{item.title}</a></li>)}{allTopics > topics.length ? <li><Link className="r29-chip" to="?section=topics">כל <bdi>{allTopics}</bdi> הטופיקים</Link></li> : null}</ul></div> : null}
    {tree ? <p className="pc-conn-tree"><Link to={tree}>הממצאים של {name} בעץ האחד ←</Link></p> : null}
  </section>;
}
