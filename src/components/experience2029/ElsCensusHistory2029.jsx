import React, { useEffect, useMemo, useState } from "react";
import CanonicalProgress from "../CanonicalProgress.jsx";

const sources = {
  visitors: "יומן הצופן הוותיק",
  search_log: "קיר החיפושים",
  my_history: "היסטוריית החשבון שלי",
  archive_events: "אירועים היסטוריים נוספים",
  archive_operations: "תוצאות תהליך החיפוש",
  archive_research: "היסטוריית סביבת המחקר",
};
const localSources = ["archive_events", "archive_operations", "archive_research"];
const pageSize = 60;
const formatDate = value => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }) : "מועד חסר";
const names = {
  search: "חיפוש", cross_search: "הצלבה", regular: "חיפוש רגיל", els_discovery: "גילוי",
  completed: "הושלם", empty: "ללא תוצאות", failed: "נכשל", partial: "חלקי",
  cancelled: "בוטל", tracking_stopped: "המעקב הופסק", started: "התחיל ללא סיום מתועד",
};

function readArchive(data) {
  if (data?.version !== 1 || !data.sources || Object.keys(data.sources).some(key => !localSources.includes(key)))
    throw new Error("קובץ ההיסטוריה אינו תקין");
  const result = {};
  for (const source of localSources) {
    const rows = data.sources[source];
    if (!Array.isArray(rows) || rows.length > 20000) throw new Error("מקור היסטוריה חסר או אינו תקין");
    result[source] = rows.map(row => {
      if (!row || typeof row !== "object") throw new Error("רשומת היסטוריה אינה תקינה");
      return { term: typeof row.term === "string" ? row.term : null, at: typeof row.at === "string" ? row.at : null,
        kind: typeof row.kind === "string" ? row.kind : null, scope: row.scope, skip: row.skip };
    });
  }
  return result;
}

export default function ElsCensusHistory2029({ request }) {
  const [source, setSource] = useState("visitors");
  const [query, setQuery] = useState("");
  const [archive, setArchive] = useState(null);
  const [limit, setLimit] = useState(pageSize);
  const [state, setState] = useState({ rows: [], next: null, loading: true, error: false });
  const [cursor, setCursor] = useState(null);
  const [fileStatus, setFileStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const isArchive = localSources.includes(source);
  const local = isArchive && Boolean(archive);
  useEffect(() => {
    if (local) return undefined;
    const controller = new AbortController();
    setState(previous => ({ ...previous, loading: true, error: false }));
    const params = new URLSearchParams({ source });
    if (source === "visitors" || isArchive) params.set("offset", cursor ?? "0");
    if (source === "search_log" && cursor) params.set("before", cursor);
    request(params, controller.signal).then(
      data => !controller.signal.aborted && setState(previous => ({ rows: cursor == null ? data.rows : [...previous.rows, ...data.rows],
        next: data.next, snapshotAt: data.snapshot_at, loading: false, error: false })),
      () => !controller.signal.aborted && setState(previous => ({ ...previous, loading: false, error: true })),
    );
    return () => controller.abort();
  }, [source, cursor, local, isArchive, request, retry]);

  const rows = local ? archive?.[source] || [] : state.rows;
  const shown = useMemo(() => rows.filter(row => !query.trim() || (row.term || "").includes(query.trim())), [rows, query]);
  return <section className="sod29-section r29" dir="rtl" aria-labelledby="els-history-title">
    <div className="sod29-section-head"><div>
      <h2 id="els-history-title">היסטוריית חיפושי צופן</h2>
      <p className="sod29-muted">מוצגים חיפושים גם ללא שמירת צופן. כמה מקורות עשויים לתעד אותה פעולה.</p>
    </div></div>
    <div className="sod29-grid">
      <label className="r29-field sod29-card">מקור
        <select className="r29-input" value={source} onChange={e => {
          setSource(e.target.value); setCursor(null); setLimit(pageSize);
          setState({ rows: [], next: null, error: false, loading: true });
        }}>{Object.entries(sources).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
      </label>
      <label className="r29-field sod29-card">סינון במונחים שכבר נטענו
        <input className="r29-input" type="search" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <label className="r29-field sod29-card">טעינת ארכיון פרטי משלים
        <input className="r29-input" type="file" accept="application/json,.json" onChange={async e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            if (file.size > 4 * 1024 * 1024) throw new Error("קובץ ההיסטוריה גדול מדי");
            setArchive(readArchive(JSON.parse(await file.text())));
            setFileStatus("הארכיון נטען לזיכרון הדפדפן.");
          } catch { setFileStatus("טעינת הארכיון נכשלה."); }
        }} />
      </label>
    </div>
    {fileStatus ? <p role="status">{fileStatus}</p> : null}
    {isArchive && state.snapshotAt && !local ? <p className="sod29-muted">צילום ארכיון מ־{formatDate(state.snapshotAt)}</p> : null}
    {!local && state.loading ? <CanonicalProgress compact title="טוען היסטוריית צפנים" phase="קריאת המקור שנבחר" /> : null}
    {!local && state.error ? <p role="alert">{isArchive ? "המקור אינו זמין דרך השרת. אפשר לטעון קובץ היסטוריה פרטי." : "מקור ההיסטוריה לא זמין כרגע."} <button type="button" className="r29-btn" onClick={() => setRetry(value => value + 1)}>טעינה מחדש</button></p> : null}
    <div className="sod29-list">{shown.slice(0, limit).map((row, index) => <div className="sod29-row" key={index}>
      <div><strong><bdi>{row.term || "המונח לא נשמר"}</bdi></strong>
        <small>{[formatDate(row.at), names[row.kind], ({ torah: "תורה", tanakh: "תנ״ך" })[row.scope],
          Number.isSafeInteger(row.skip) && row.skip > 0 ? `דילוג ${row.skip}` : null].filter(Boolean).join(" · ")}</small></div>
    </div>)}</div>
    {!shown.length && (local ? archive : !state.loading && !state.error) ? <p>אין רשומות מתאימות במקור שנטען.</p> : null}
    {shown.length > limit || !local && state.next != null ? <button type="button" className="r29-btn" disabled={!local && state.loading} onClick={() => {
      setLimit(value => value + pageSize);
      if (shown.length <= limit && !local) setCursor(state.next);
    }}>עוד רשומות</button> : null}
  </section>;
}
