// Collections of the personal library (12.5): create one, and put a saved item in it. ResearchProvider owns the data and its sync;
// this only calls addCollection, updateCollection, removeCollection and assignCollection. An item is in one collection, as in the data today.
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

// Inside one opened collection: its name, and its removal. Removing takes away the collection only; its items stay saved, as the reducer does.
function CollectionEdit2029({ collection, others, research }) {
  const id = useId();
  const [mode, setMode] = useState(""), [name, setName] = useState(collection.name), [note, setNote] = useState("");
  const close = text => { setMode(""); setNote(text); };
  const rename = event => {
    event.preventDefault();
    const clean = nameOf(name).slice(0, NAME_MAX);
    if (!clean) return;
    if (others.some(other => same(other.name, clean))) { setNote("כבר יש אוסף בשם הזה."); return; }
    if (clean === collection.name) { close(""); return; }
    if (research?.updateCollection?.(collection.id, { name: clean })) close("השם שונה."); else setNote("השם לא שונה. נסו שוב.");
  };
  if (mode === "rename") return <form className="sod29-actions sod29-collection-edit" onSubmit={rename}>
    <input id={id} aria-label={`שם חדש לאוסף ${collection.name}`} value={name} maxLength={NAME_MAX} autoFocus onChange={event => { setName(event.target.value); setNote(""); }} />
    <button type="submit" className="sod29-action" disabled={!nameOf(name)}>שמירת השם</button>
    <button type="button" className="sod29-workspace-unfollow" onClick={() => { setName(collection.name); close(""); }}>ביטול</button>
    <small role="status">{note}</small>
  </form>;
  if (mode === "remove") return <div className="sod29-actions sod29-collection-edit" role="group" aria-label={`מחיקת האוסף ${collection.name}`}>
    <small>האוסף יימחק. הפריטים שבו נשארים שמורים.</small>
    <button type="button" className="sod29-action" onClick={() => { if (!research?.removeCollection?.(collection.id)) close("האוסף לא נמחק. נסו שוב."); }}>מחיקת האוסף</button>
    <button type="button" className="sod29-workspace-unfollow" autoFocus onClick={() => close("")}>ביטול</button>
  </div>;
  return <div className="sod29-actions sod29-collection-edit">
    <button type="button" className="sod29-workspace-unfollow" onClick={() => { setName(collection.name); setNote(""); setMode("rename"); }}>שינוי שם</button>
    <button type="button" className="sod29-workspace-unfollow" onClick={() => { setNote(""); setMode("remove"); }}>מחיקה</button>
    <small role="status">{note}</small>
  </div>;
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
          <CollectionEdit2029 collection={collection} others={collections.filter(other => other.id !== collection.id)} research={research} />
        </details></li>;
      })}
    </ul> : empty}
  </section>;
}
