import React, { useMemo, useState } from "react";
import { publicStorageMedia } from "../../lib/mediaEgressGuard.js";
import { savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import {
  censusDecisionRequirement, censusQuality, censusState, cipherAuditLabels, cipherCensusDecisions, cipherCensusStates,
  filterCipherCensus, previewCipherWithholding, projectCensusDecisions, projectCipherApproval, validateCensusDecisions,
} from "../../lib/elsCensusReview.js";
import "./royal2029.css";

const SOURCES = { admin: "ניהול", community: "קהילה", import: "ייבוא", research: "מחקר" };
const NUMBER = new Intl.NumberFormat("he-IL");
const DATE = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "medium" });
const PAGE = 30;
const format = n => n == null ? "חסר" : NUMBER.format(n);
const findingStates = { match: "אומת", source_match: "רצף מהמקור אומת", mismatch: "סתירה", no_coordinates: "חסר מיקום",
  bad_coordinates: "מיקום לא תקין" };
const formatDate = s => s && !Number.isNaN(Date.parse(s)) ? DATE.format(new Date(s)) : "תאריך חסר";
const auditLabel = audit => cipherAuditLabels[audit?.anchor?.state] || "ממתין לתוצאת אימות";

function downloadJson(value, name) {
  const href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
const requirementMessages = {
  owner_privacy_confirmation: "נדרש אישור הבעלים להעברה לפרטי.",
  owner_publication: "נדרשת פעולת פרסום של הבעלים.",
  owner_publication_then_admin: "נדרשים פרסום בידי הבעלים ואישור ספרייה.",
  admin_public_withholding: "נדרש אישור מנהל להסתרה מהספרייה ומדף החוקר.",
};
const decisionOptions = Object.entries(cipherCensusDecisions).map(([key, label]) => <option key={key} value={key}>{label}</option>);

function Field({ label, children, inGrid = false }) {
  return <label className={inGrid ? "r29-field sod29-card" : "r29-field"}><span className="r29-field-label">{label}</span>{children}</label>;
}

function ArchivedMatrix({ url }) {
  const [open, setOpen] = useState(false);
  if (!url) return null;
  const media = publicStorageMedia(url);
  const localCard = /^\/cipher-cards\/[a-f0-9-]+\.png$/i.test(url) ? url : null;
  const src = media?.kind === "image" ? media.href : localCard;
  if (!src) return null;
  return <details onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="r29-btn">צילום המטריצה שנשמר</summary>
    {open ? <img src={src} alt="צילום המטריצה השמורה" loading="lazy" referrerPolicy="no-referrer"
      style={{ display: "block", maxInlineSize: "100%", blockSize: "auto" }} /> : null}
  </details>;
}

function SavedFindings({ row }) {
  const findings = Array.isArray(row.audit?.findings) ? row.audit.findings
    : (Array.isArray(row.positions?.findings) ? row.positions.findings.map(finding => ({ term: finding.t })) : []);
  if (!findings.length) return null;
  return <details><summary className="r29-btn">ממצאים שמורים ({format(findings.length)})</summary>
    <ul>{findings.map((finding, index) => <li key={index}>
      <bdi>{finding.term || "מונח חסר"}</bdi> · {findingStates[finding.state] || "ממתין לאימות"}
      {finding.start != null ? <> · התחלה {format(finding.start)} · דילוג {format(finding.skip)} · {finding.dir === -1 ? "אחורה" : "קדימה"}</> : null}
      {finding.diagnosis?.observed ? <> · האותיות במיקום השמור <bdi>{finding.diagnosis.observed}</bdi></> : null}
      {finding.diagnosis?.reason === "outside_corpus" ? <> · מחוץ להיקף הקורפוס השמור</> : null}
      {finding.diagnosis?.alternatives?.some(item => item.reason === "same_coordinates_in_tanakh") ? <> · אותן קואורדינטות תואמות בתנ״ך</>
        : finding.diagnosis?.alternatives?.length ? <> · אותר מיקום חלופי אפשרי</> : null}
    </li>)}</ul>
  </details>;
}

function MatrixPreview({ matrix, stored }) {
  return <details>
    <summary className="r29-btn">{stored ? "תצוגת המטריצה המאומתת" : "תצוגת מטריצה סביב הציר המאומת"}</summary>
    <p className="sod29-muted">תצוגת אותיות מהקורפוס · הציר באות מודגשת · ממצאים מסומנים בקו.</p>
    <pre dir="rtl" tabIndex={0} aria-label="אותיות המטריצה" style={{ overflow: "auto", maxBlockSize: "45vh", fontSize: 16, lineHeight: 1.65 }}>
      {matrix.rows.map(({ chars, marks }, row) => <React.Fragment key={row}>{[...chars].map((ch, col) => {
        const mark = Number(marks[col]);
        const content = mark & 1 ? <strong>{ch}</strong> : ch;
        return <React.Fragment key={col}>{mark & 2 ? <u>{content}</u> : content}{" "}</React.Fragment>;
      })}{"\n"}</React.Fragment>)}
    </pre>
  </details>;
}

export function ElsCensusView({ rows, snapshotAt, matrixOrigin = "", onLoadAudit }) {
  const [filters, setFilters] = useState({ query: "", state: "", source: "", audit: "", sort: "newest" });
  const [limit, setLimit] = useState(PAGE);
  const [simulate, setSimulate] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [decisions, setDecisions] = useState({});
  const [target, setTarget] = useState("");
  const [notice, setNotice] = useState("");
  const effectiveRows = useMemo(() => simulate ? rows.map(row => previewCipherWithholding(row, decisions[row.id])) : rows, [rows, simulate, decisions]);
  const shown = useMemo(() => filterCipherCensus(effectiveRows, filters), [effectiveRows, filters]);
  const decisionRows = useMemo(() => projectCensusDecisions(rows, decisions), [rows, decisions]);
  const approval = useMemo(() => projectCipherApproval(rows, snapshotAt), [rows, snapshotAt]);
  const selectedIds = rows.filter(row => selected.has(row.id)).map(row => row.id);
  const selectedCount = selectedIds.length;
  const updateFilter = (key, value) => {
    setFilters(previous => ({ ...previous, [key]: value }));
    setLimit(PAGE);
  };
  const select = (ids, enabled) => setSelected(current => {
    const changed = new Set(current);
    for (const id of ids) enabled ? changed.add(id) : changed.delete(id);
    return changed;
  });
  const decide = (ids, value) => setDecisions(current => {
    const changed = { ...current };
    for (const id of ids) {
      if (value) changed[id] = value;
      else delete changed[id];
    }
    return changed;
  });
  const download = () => {
    downloadJson({ version: 1, snapshot_at: snapshotAt || null, decisions: decisionRows }, "החלטות-צפנים-337.json");
    setNotice("הוכן קובץ החלטות לאישור.");
  };
  const restore = async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setDecisions(validateCensusDecisions(JSON.parse(await file.text()), rows));
      setNotice("ההחלטות נטענו מהקובץ.");
    } catch (error) {
      setNotice(error instanceof SyntaxError ? "לא ניתן לקרוא את קובץ ההחלטות." : error.message);
    }
  };

  return <section className="sod29-section r29" dir="rtl" aria-labelledby="cipher-census-title" data-cipher-census>
    <div className="sod29-section-head"><div>
      <h2 id="cipher-census-title">מפקד הצפנים</h2>
      <p className="sod29-muted">{format(rows.length)} צפנים שמורים · {format(effectiveRows.filter(row => censusState(row) === "library").length)} בספרייה המרכזית
        {snapshotAt ? ` · צילום מ־${formatDate(snapshotAt)}` : ""}</p>
      <p className="sod29-muted">הבחירות נשמרות בקובץ החלטות לאישור. פרסום צופן פרטי בדף החוקר דורש פעולה של הבעלים.</p>
    </div></div>
    {approval.repairs.length || approval.unresolved.length ? <details>
      <summary>חבילת אישור · {format(approval.repairs.length)} הצעות שחזור ו־{format(approval.unresolved.length)} לבירור</summary>
      <button type="button" className="r29-btn" onClick={() => downloadJson(approval, "אישור-שחזור-337.json")}>הורדת חבילת האישור</button>
      <ul>{approval.unresolved.map(row => <li key={row.id}>
        <a href={matrixOrigin + savedMatrixWorkspaceHref(row)}>{row.title || "צופן שמור"}</a> · {cipherAuditLabels[row.state] || row.state}
        {row.possibilities != null ? ` · ${format(row.possibilities)} אפשרויות` : ""}
      </li>)}</ul>
    </details> : null}
    <div className="sod29-grid">
      <Field label="חיפוש צופן" inGrid><input className="r29-input" type="search" value={filters.query} onChange={e => updateFilter("query", e.target.value)} /></Field>
      <Field label="מעמד נוכחי" inGrid><select className="r29-input" value={filters.state} onChange={e => updateFilter("state", e.target.value)}>
        <option value="">כל המצבים</option>{Object.entries(cipherCensusStates).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></Field>
      <Field label="מקור" inGrid><select className="r29-input" value={filters.source} onChange={e => updateFilter("source", e.target.value)}>
        <option value="">כל המקורות</option>{Object.entries(SOURCES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></Field>
      <Field label="אימות הציר" inGrid><select className="r29-input" value={filters.audit} onChange={e => updateFilter("audit", e.target.value)}>
        <option value="">כל תוצאות האימות</option>{Object.entries(cipherAuditLabels).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        <option value="unavailable">ממתין לתוצאת אימות</option>
        <option value="finding_conflict">סתירה בממצא משני</option><option value="geometry_conflict">סתירה בגאומטריה</option>
      </select></Field>
      <Field label="מיון" inGrid><select className="r29-input" value={filters.sort} onChange={e => updateFilter("sort", e.target.value)}>
        <option value="newest">חדש לישן</option><option value="oldest">ישן לחדש</option><option value="quality">ציון איכות</option><option value="rarity">אומדן נדירות</option>
      </select></Field>
      <Field label="ציון איכות מינימלי" inGrid><select className="r29-input" value={filters.quality || ""} onChange={e => updateFilter("quality", e.target.value)}>
        <option value="">כל הציונים</option><option value="25">25 ומעלה</option><option value="60">60 ומעלה</option><option value="100">100 ומעלה</option><option value="missing">ציון חסר</option>
      </select></Field>
      <Field label="אומדן נדירות מינימלי" inGrid><select className="r29-input" value={filters.rarity || ""} onChange={e => updateFilter("rarity", e.target.value)}>
        <option value="">כל האומדנים</option><option value="5">1 ל־5 ומעלה</option><option value="20">1 ל־20 ומעלה</option><option value="100">1 ל־100 ומעלה</option><option value="missing">אומדן חסר</option>
      </select></Field>
      <Field label="מתאריך" inGrid><input className="r29-input" type="date" value={filters.from || ""} onChange={e => updateFilter("from", e.target.value)} /></Field>
      <Field label="עד תאריך" inGrid><input className="r29-input" type="date" value={filters.to || ""} onChange={e => updateFilter("to", e.target.value)} /></Field>
      <Field label="מספר עוגן" inGrid><input className="r29-input" inputMode="numeric" value={filters.anchor || ""} onChange={e => updateFilter("anchor", e.target.value)} /></Field>
      <Field label="כפילויות" inGrid><select className="r29-input" value={filters.duplicate || ""} onChange={e => updateFilter("duplicate", e.target.value)}>
        <option value="">כל הרשומות</option><option value="exact">ציר זהה</option><option value="possible">כפילות אפשרית</option><option value="unique">ללא כפילות מזוהה</option>
      </select></Field>
    </div>
    <div className="sod29-actions">
      <label className="r29-check"><input type="checkbox" checked={simulate} onChange={e => setSimulate(e.target.checked)} />תצוגה לאחר ההסתרות המוצעות</label>
      <button type="button" className="r29-btn" disabled={!shown.length} onClick={() => select(shown.map(row => row.id), true)}>בחירת כל {format(shown.length)} התוצאות</button>
      <button type="button" className="r29-btn" disabled={!selectedCount} onClick={() => setSelected(new Set())}>ניקוי בחירה</button>
    </div>
    {selectedCount ? <div className="sod29-actions">
      <Field label={`החלטה עבור ${format(selectedCount)} צפנים מסומנים`}><select className="r29-input" value={target} onChange={e => setTarget(e.target.value)}>
        <option value="">בחר מעמד</option>{decisionOptions}<option value="clear">הסרת החלטה מוצעת</option>
      </select></Field>
      <button type="button" className="r29-btn" disabled={!target} onClick={() => {
        decide(selectedIds, target === "clear" ? "" : target);
        setNotice(`עודכנו החלטות העבודה ל־${format(selectedCount)} צפנים.`);
        setSelected(new Set());
      }}>קביעת החלטה לקבוצה</button>
      <button type="button" className="r29-btn" onClick={() => {
        decide(selectedIds, "hidden");
        setNotice(`סומנו ${format(selectedCount)} צפנים להסתרה מהספרייה ומכל דף ציבורי.`);
        setSelected(new Set());
      }}>סימון הקבוצה להסתרה ציבורית</button>
    </div> : null}
    <div className="sod29-actions">
      <button type="button" className="r29-btn" disabled={!decisionRows.length} onClick={download}>הורדת {format(decisionRows.length)} החלטות לאישור</button>
      <Field label="טעינת קובץ החלטות"><input className="r29-input" type="file" accept=".json,application/json" onChange={restore} /></Field>
      {onLoadAudit ? <Field label="טעינת תוצאות אימות"><input className="r29-input" type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try { setNotice(onLoadAudit(JSON.parse(await file.text()))); }
        catch { setNotice("לא ניתן לטעון את קובץ האימות."); }
      }} /></Field> : null}
    </div>
    <p className="sod29-muted" role="status">{notice || `מוצגים ${format(Math.min(limit, shown.length))} מתוך ${format(shown.length)} תוצאות הסינון`}</p>
    <div className="sod29-list">
      {shown.slice(0, limit).map(row => {
        const quality = censusQuality(row);
        const findings = Array.isArray(row.audit?.findings)
          ? row.audit.findings.reduce((counts, item) => ({ ...counts, [item.state]: (counts[item.state] || 0) + 1 }), {})
          : row.audit?.findings || {};
        const requirement = decisions[row.id] ? requirementMessages[censusDecisionRequirement(row, decisions[row.id])] : null;
        return <article className="sod29-card" key={row.id} data-cipher-id={row.id}>
          <label className="r29-check">
            <input type="checkbox" checked={selected.has(row.id)} onChange={e => select([row.id], e.target.checked)} />
            <strong>{row.title || row.search_term || "צופן ללא כותרת"}</strong>
          </label>
          <p className="sod29-muted">{[cipherCensusStates[censusState(row)], formatDate(row.created_at), SOURCES[row.source], !row.has_owner && !row.owner_user_id ? "אין בעלים רשומים" : null].filter(Boolean).join(" · ")}</p>
          <p>{auditLabel(row.audit)} · דילוג {format(row.skip_distance)} · {row.scope === "tanakh" ? "תנ״ך" : "תורה"}</p>
          <p className="sod29-muted">ציון איכות {format(quality.score)} · אומדן נדירות {format(quality.rarity)} · חשיבות רשומה {format(quality.importance)}</p>
          <div className="sod29-actions">
            <a className="r29-btn" href={matrixOrigin + savedMatrixWorkspaceHref({ id: row.id })} target={matrixOrigin ? "_blank" : undefined} rel={matrixOrigin ? "noopener noreferrer" : undefined}>פתיחת מטריצה בכלי הצופן</a>
            {row.visibility === "public" ? <button type="button" className="r29-btn" onClick={() => decide([row.id], "hidden")}>סימון להסתרה ציבורית</button> : null}
            <Field label="החלטה מוצעת"><select className="r29-input" aria-label={`החלטה מוצעת: ${row.title || row.search_term || row.id}`} value={decisions[row.id] || ""} onChange={e => decide([row.id], e.target.value)}>
              <option value="">ללא החלטה</option>{decisionOptions}
            </select></Field>
          </div>
          {requirement ? <p className="sod29-muted">{requirement}</p> : null}
          {row.anchor_numbers?.length ? <p className="sod29-muted">מספרי עוגן {row.anchor_numbers.map(format).join(" · ")}</p> : null}
          <SavedFindings row={row} />
          <ArchivedMatrix url={row.positions?.shapeUrl || row.image_url} />
          {row.audit?.preview ? <MatrixPreview matrix={row.audit.preview} stored={row.audit.geometry === "matches"} /> : null}
          {row.audit && !row.audit.preview ? <p className="sod29-muted">אין תצוגה מדויקת לציר ברשומה זו. פתיחה בכלי עשויה להציג שחזור בקירוב.</p> : null}
          {row.audit ? <details>
            <summary className="r29-btn">פרטי אימות</summary>
            <p>מיקום {format(row.audit.anchor?.start ?? row.audit.anchor?.hit?.start ?? row.audit.anchor?.replayCandidate?.start)} · {({ "1": "קדימה", "-1": "אחורה" })[row.audit.anchor?.dir ?? row.audit.anchor?.hit?.dir ?? row.audit.anchor?.replayCandidate?.dir] || "כיוון לא הוכרע"} · {format(row.audit.anchor?.selections)} אפשרויות לציר</p>
            <p>מופעים משניים תקינים {format(findings.match)} · רצפי מקור תקינים {format(findings.source_match)} · סתירות {format(findings.mismatch)} · ללא מיקום {format(findings.no_coordinates)}</p>
            {row.audit.reference ? <p>תחילת הציר: {row.audit.reference}</p> : null}
            <p>גאומטריה {({ matches: "תואמת", conflict: "סותרת", unavailable: "חסרה או תלויה בציר" })[row.audit.geometry]} · מפגשי אות משותפת {format(Array.isArray(row.audit.intersections) ? row.audit.intersections.length : row.audit.intersections)}</p>
            {row.audit.duplicate ? <p>מופע ציר זהה שמור גם ברשומה אחרת.</p> : null}
            {row.audit.missingEngineDetail ? <p>חסר פירוט היסטורי של המנוע.</p> : null}
            {row.home_hidden ? <p>מוסתר מעדכוני הבית.</p> : null}
          </details> : null}
        </article>;
      })}
    </div>
    {shown.length > limit ? <button className="r29-btn" type="button" onClick={() => setLimit(current => current + PAGE)}>הצגת צפנים נוספים</button> : null}
  </section>;
}
