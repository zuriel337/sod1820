// Collections of the personal library (12.5): create one, and put a saved item in it. ResearchProvider owns the data and its sync;
// this only calls addCollection and assignCollection, which had no caller. An item is in one collection, as in the data today.
// `empty` is what the page shows when there are none.
import React, { useId, useState } from "react";

const NAME_MAX = 80;
const nameOf = value => String(value ?? "").trim().replace(/\s+/g, " ");
const same = (a, b) => nameOf(a).toLocaleLowerCase("he") === nameOf(b).toLocaleLowerCase("he");
const inAccount = research => research?.syncStatus === "synced" && !research.syncPending;

// Beside one saved item. With no collections there is nothing to choose from, so nothing is drawn.
export function CollectionPicker2029({ item, research }) {
  const [failed, setFailed] = useState(false);
  const collections = Array.isArray(research?.collections) ? research.collections : [];
  if (!item?.id || !collections.length) return null;
  const known = collections.some(collection => collection.id === item.coll);
  return <><select className="sod29-workspace-unfollow" aria-label={`אוסף עבור ${item.title || "פריט שמור"}`} value={known ? item.coll : ""}
    onChange={event => setFailed(!research.assignCollection?.(item.id, event.target.value || null))}>
    <option value="">ללא אוסף</option>
    {collections.map(collection => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
  </select>{failed ? <small role="status">השיוך לא נשמר. נסו שוב.</small> : null}</>;
}

export default function ResearchCollections2029({ research, onOpen, empty = null }) {
  const id = useId();
  const [name, setName] = useState(""), [result, setResult] = useState(null);
  const collections = Array.isArray(research?.collections) ? research.collections : [];
  const saved = Array.isArray(research?.saved) ? research.saved : [];
  const create = event => {
    event.preventDefault();
    const clean = nameOf(name).slice(0, NAME_MAX);
    if (!clean) return;
    if (collections.some(collection => same(collection.name, clean))) { setResult("exists"); return; }
    const made = research?.addCollection?.(clean);
    setResult(made ? "made" : "failed");
    if (made) setName("");
  };
  // "In the account" is only said on the sync owner's word.
  const status = result === "exists" ? "כבר יש אוסף בשם הזה." : result === "failed" ? "האוסף לא נוצר. נסו שוב."
    : result === "made" ? inAccount(research) ? "האוסף נשמר בחשבון ✓" : "האוסף נוצר וממתין לסנכרון." : "";
  return <section className="sod29-workspace-research-bucket" data-research-bucket="collections">
    <div className="sod29-workspace-section-head"><strong>אוספים</strong><small>{collections.length}</small></div>
    <form className="sod29-actions" onSubmit={create}>
      <input id={id} aria-label="שם לאוסף חדש" placeholder="שם לאוסף חדש" value={name} maxLength={NAME_MAX}
        onChange={event => { setName(event.target.value); setResult(null); }} />
      <button type="submit" className="sod29-action" disabled={!nameOf(name)}>יצירת אוסף</button>
      <small role="status">{status}</small>
    </form>
    {collections.length ? <ul className="sod29-workspace-list">
      {collections.map(collection => {
        const items = saved.filter(item => item.coll === collection.id);
        return <li key={collection.id}><details className="sod29-raziel-center-reading"><summary>{collection.name} · {items.length} שמורים</summary>
          {items.length ? <ul className="sod29-workspace-list">{items.map(item => <li key={item.id}>
            <button type="button" className="sod29-workspace-follow-open" onClick={() => onOpen?.(item)}>{item.title || "פתח פריט שמור"}</button></li>)}</ul>
            : <small>האוסף ריק. בוחרים אוסף ליד כל פריט שמור.</small>}
        </details></li>;
      })}
    </ul> : empty}
  </section>;
}
