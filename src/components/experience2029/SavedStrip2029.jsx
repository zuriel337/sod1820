import React, { useEffect, useState } from "react";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { emptyKept, recentKept, keptPlace } from "../../lib/research/savedStrip2029.js";
import { workspaceResearchHref } from "../../lib/research/razielWorkspaceProjection2029.js";
import "./royal2029.css";
import "./savedStrip2029.css";

const Pin = () => <svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true"><path d="M8 3h8l-1 7 4 5H5l4-5zM12 15v7"/></svg>;

// The last saved and pinned items, wherever the person is: one projection of the ONE research runtime, shown inside "כאן" and at the top of the personal area.
// Nothing is saved, unpinned or deleted here. A guest sees what this device keeps, and it says so.
export default function SavedStrip2029({ limit = 4, currentHref = "", onOpen, onAll, heading = "השמורים האחרונים", allLabel = "לאוצר המחקרים שלי", emptyText = null }) {
  const auth = useAuth(), research = useResearch();
  const guest = !auth.loading && !auth.user?.id;
  const [device, setDevice] = useState([]);
  useEffect(() => {
    let alive = true;
    setDevice([]);
    if (guest) Promise.resolve(research.localOnlyResearch?.("kept")).then(rows => { if (alive) setDevice(rows || []); }, () => {});
    return () => { alive = false; };
  }, [guest, research.localOnlyResearch]);
  if (auth.loading) return null;
  const { rows, total } = recentKept(guest ? { saved: device.map(row => row.entity) } : research, { limit, currentHref });
  if (!rows.length) return emptyText ? <p className="saved29-empty" role={guest || research.syncStatus === "synced" ? undefined : "status"}>{emptyKept({ guest, syncStatus: research.syncStatus, emptyText })}</p> : null;
  return <section className="r29 saved29" aria-label={heading} data-saved-strip={guest ? "device" : "account"}>
    <h3 className="saved29-h">{heading}<small>{keptPlace({ guest, syncStatus: research.syncStatus, syncPending: research.syncPending })}</small></h3>
    <ul>{rows.map(row => {
      const href = workspaceResearchHref(row.entity);
      return <li key={row.id}><button data-action-id="saved.open" type="button" aria-current={row.current ? "true" : undefined} disabled={!href} onClick={() => href && onOpen?.(href)}>
        {row.pinned ? <Pin /> : <NavigationIcon2029 name="save" size={17} />}
        <bdi>{row.title}</bdi>{row.value != null ? <b>{row.value.toLocaleString("he-IL")}</b> : null}{row.pinned ? <span className="saved29-sr">מוצמד</span> : null}
      </button></li>;
    })}</ul>
    {onAll && total > 0 ? <button data-action-id="saved.all" type="button" className="saved29-all" onClick={onAll}>{total > rows.length ? `לכל ${total} השמורים` : allLabel}</button> : null}
  </section>;
}
