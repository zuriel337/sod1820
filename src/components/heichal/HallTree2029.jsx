// What the one tree says about the number that is open in a room of the Hall. Public readers only, read when the line is opened, and three things are never
// mixed: what was verified and approved, what waits for a check, and a link that is only recorded. Nothing is written here and no link is made.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WatchButton from "../WatchButton.jsx";
import { fetchCanonicalGraphEntityFindings } from "../../lib/research/entityGraphFinding.js";
import { readPublicTopicCardsForNumber, resolveEntityHubNode } from "../../lib/research/entityHubProjection.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { treeOf } from "./hallTree.js";

const keep = { sodResearchIntent: "continue" }, MORE = 6;
async function read(number) {
  const client = getPublicResearchClient(), missing = [], part = async (name, job) => { try { return await job(); } catch { missing.push(name); return []; } };
  const [topics, findings, graph] = await Promise.all([
    part("topics", () => readPublicTopicCardsForNumber(client, number)),
    part("findings", async () => (await (await import("../../lib/research/worldPublicFindingReader.js")).fetchWorldPublicFindingsPage({ client, value: number, pageSize: 25, numberMaterial: true })).rows),
    part("graph", async () => { const node = await resolveEntityHubNode({ type: "number", key: String(number) }); return node ? fetchCanonicalGraphEntityFindings(node.id, { relationLimit: 60, mediaRelationLimit: 1, anchorNode: node }) : []; }),
  ]);
  return { ...treeOf(number, { topics, findings, graph }), failed: missing.length === 3, partial: missing.length > 0 };
}
function Part({ title, note, rows }) {
  const [all, setAll] = useState(false); if (!rows.length) return null;
  return <section><h3>{title}<small>{note}</small></h3><ul>{(all ? rows : rows.slice(0, MORE)).map(row => <li key={row.key}>{row.href ? <Link to={row.href} state={keep}>{row.label}</Link> : <b>{row.label}</b>}{row.say && <small>{row.say}</small>}</li>)}</ul>
    {!all && rows.length > MORE && <button type="button" onClick={() => setAll(true)}>עוד {rows.length - MORE}</button>}</section>;
}
export default function HallTree2029({ number }) {
  const [state, setState] = useState(null), [again, retry] = useState(0);
  useEffect(() => { let on = true; setState(null); read(number).then(next => on && setState(next)); return () => { on = false; }; }, [number, again]);
  if (!state) return <p role="status">קוראים את הקשרים של {number}…</p>;
  if (state.failed) return <p role="status">הקשרים לא נקראו כרגע. <button type="button" onClick={() => retry(again + 1)}>לנסות שוב</button></p>;
  const none = !state.verified.length && !state.waiting.length && !state.recorded.length;
  return <>
    {none && <p>עדיין אין בעץ קשרים ציבוריים של {number}.</p>}
    <Part title="קשרים מאומתים" note="אושרו לפרסום" rows={state.verified} />
    <Part title="הצעות קשר" note="פורסמו, וטרם אומתו" rows={state.waiting} />
    <Part title="רשומים בעץ" note="רישום של קשר אינו אימות שלו" rows={state.recorded} />
    {state.partial && <p role="status">חלק מהקשרים לא נקרא כרגע. <button type="button" onClick={() => retry(again + 1)}>לנסות שוב</button></p>}
    <div className="hall-tree-on"><Link to="/world?focus=context" state={keep}>להמשיך בעץ האחד</Link><WatchButton variant="2029" topic={`number:${number}`} source="hall" label={`מעקב אחרי ${number}`} /></div>
  </>;
}
