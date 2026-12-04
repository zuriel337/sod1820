import React, { useEffect, useId, useState } from "react";
import { selfPublishMatrix } from "../../lib/elsMatrices.js";
import { savedMatrixMatchesAxis, savedMatrixWorkspaceHref, elsAxisReadingMatches } from "../../lib/elsSavedMatrix.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import "./royal2029.css";
import "./elsSavedLibrary2029.css";

// The public transport accepts at most 4,000 characters for both insert and update.
const maxDescriptionLength = PUBLIC_READING_RELEASE ? 4000 : 6000;

function SavedCipherPublication({ row, user, busy, pending, onPending, onPublished }) {
  const [error, setError] = useState(false);
  const publish = async () => {
    onPending(true);
    setError(false);
    try {
      const result = await selfPublishMatrix(row.id, true);
      if (!result?.ok) { setError(true); return; }
      onPublished({ ...row, ...result, self_published: true, visibility: "public" });
    } catch {
      setError(true);
    } finally {
      onPending(false);
    }
  };
  if (row.visibility === "public" && (row.status === "published" || (row.self_published && ["draft", "pending"].includes(row.status)))) {
    return <div className="r29-btn-group">
      <p className="els29-native-muted">{row.status === "published" ? "הממצא כבר מופיע בספרייה." : "הממצא כבר פורסם בדף החוקר."}</p>
      {row.slug ? <a className="r29-btn is-quiet" href={`/codes/${encodeURIComponent(row.slug)}`}>פתח את הפרסום</a> : null}
    </div>;
  }
  if (row.owner_user_id !== user.id || row.visibility !== "private" || row.self_published || !["draft", "pending"].includes(row.status)) {
    return <p className="els29-native-muted">פרסום בדף שלי זמין לממצאים פרטיים ששמרתם ושפתוחים לפרסום.</p>;
  }
  return <div className="els29-native-save-actions">
    <p className="els29-native-muted">הגרסה השמורה של ״{row.title || row.search_term}״, כולל ההסבר והממצאים שלה, תהיה פתוחה לכולם בדף שלי. כדי לכלול שינויים שעשיתם במטריצה, שמרו אותם לפני הפרסום.</p>
    <button type="button" className="r29-btn is-primary" disabled={pending || busy} aria-busy={pending || undefined} onClick={publish}>
      {pending ? "מפרסם…" : "פרסם בדף שלי"}
    </button>
    {error ? <p role="alert">הפרסום לא הושלם. אפשר לנסות שוב.</p> : null}
  </div>;
}

export default function ElsSavePanel2029({ visible, state, matrix, user, pending, busy, result, onSave, onWorkspace, intent = "save", isAdmin, onPublishPending, onPublished, loginHref = "/login", restoredForm, onDraftChange, draftControls }) {
  const uid = useId();
  const [title, setTitle] = useState("");
  const [axisReading, setAxisReading] = useState("");
  const [description, setDescription] = useState("");
  const [publishOnPage, setPublishOnPage] = useState(false);
  const publishing = intent === "publish";
  const ready = state?.verification?.state === "MATCH";
  const descriptionLength = description.trim().length;
  const descriptionValid = descriptionLength >= 1 && descriptionLength <= maxDescriptionLength;
  const validAxisReading = !axisReading.trim() || axisReading.trim() === (state?.termRaw || state?.term) || elsAxisReadingMatches(state, axisReading);
  const opened = savedMatrixMatchesAxis(matrix, state);
  const updating = opened && matrix.owner_user_id === user?.id && matrix.visibility === "private"
    && !matrix.self_published && matrix.status !== "published";
  const copying = opened && !updating;
  const savedPublication = publishing && (savedMatrixMatchesAxis(result?.row, state) ? result.row : opened ? matrix : null);
  const publishToLibrary = publishing && !savedPublication && isAdmin;
  const identity = `${state?.scope}|${state?.term}|${state?.axis?.hitId}`;
  useEffect(() => {
    if (restoredForm && restoredForm.hitId === state?.axis?.hitId) {
      setTitle(restoredForm.title || ""); setDescription(restoredForm.description || ""); setPublishOnPage(false);
      return;
    }
    setTitle(updating ? matrix.title || state.termRaw || state.term : state?.termRaw || state?.term || "");
    setAxisReading((opened ? matrix?.positions?.axisReading : null) || state?.termRaw || state?.term || "");
    setDescription(copying ? "" : state?.provenance?.desc || "");
    setPublishOnPage(false);
  }, [identity, matrix?.id, updating, copying, opened, restoredForm]);
  useEffect(() => setPublishOnPage(false), [intent, visible, user?.id]);

  const formId = `${uid}-save`, titleId = `${uid}-title`, descId = `${uid}-desc`, hintId = `${uid}-hint`;
  const resultMessage = result?.ok
    ? (result.status === "updated" ? "הממצא השמור עודכן." : result.row?.status === "published" ? "הצופן נשמר ופורסם בספריית האתר." : result.row?.visibility === "public" && result.row?.self_published ? "הצופן נשמר ופורסם בדף שלי. אפשר לשתף את הקישור. הוספה לספרייה המרכזית נעשית בנפרד, באישור המנהל." : "הצופן נשמר פרטי. רק אתם יכולים לפתוח אותו.")
    : result?.error === "selection_changed" ? "הממצא השתנה בזמן השמירה. נסו לשמור את הממצא הנוכחי."
    : result?.error === "auth_required" ? "נדרשת התחברות לחשבון כדי לשמור."
    : "השמירה לא הושלמה. ההסבר נשאר כאן — אפשר לנסות שוב.";
  const saveLabel = publishing ? (publishToLibrary ? "פרסם בספרייה" : "פרסם בדף שלי")
    : updating ? "עדכן ממצא" : copying ? "שמירת עותק" : "שמירת צופן";
  // The shared Royal layer (royal2029.css, Design V2 §14.4/§14.13) draws every control here; this file adds no look of its own.
  return <div className="r29 els29-native-rail-scroll els29-native-save" hidden={!visible}>
    <strong>{publishing ? "פרסום הצופן" : updating ? "עדכון הממצא השמור" : "שמירת הצופן"}</strong>
    {publishing ? (user && !savedPublication ? <p className="els29-native-muted">
      {publishToLibrary ? "הממצא המאומת יישמר ויהיה גלוי לכולם בספרייה המרכזית." : "הממצא המאומת יישמר ויהיה גלוי לכולם בדף שלי. אפשר לבקש להוסיף אותו לספרייה המרכזית לאחר הפרסום."}
    </p> : null) : <p className="els29-native-muted">{updating ? "הממצאים וההסבר יעדכנו את אותה רשומה, שנשארת פרטית." : copying ? "הצופן המקורי נשאר בידי מי ששמר אותו. השמירה יוצרת עותק משלך." : "השמירה כוללת את הציר, הממצאים והגדרות התצוגה. כברירת מחדל הצופן נשמר פרטי וגלוי רק לכם. אם תבחרו לפרסם אותו בדף שלי, כל אדם וגוגל יוכלו לפתוח ולשתף אותו, בלי אישור. הוספה לספרייה המרכזית היא בקשה נפרדת שמאשר המנהל."}</p>}
    {draftControls}
    {!user ? <div className="els29-native-save-guest">
      <p className="els29-native-muted">{publishing ? "כדי לפרסם ממצא, היכנסו לחשבון או הירשמו." : "אפשר לחפש ולבדוק צפנים בלי חשבון. כדי לשמור צופן ולחזור אליו, צריך להיכנס או להירשם."}</p>
      <a className="r29-btn is-primary" href={loginHref}>{publishing ? "היכנסו לחשבון כדי לפרסם" : "היכנסו לחשבון כדי לשמור"}</a>
    </div> : savedPublication ? <SavedCipherPublication key={`${user.id}:${savedPublication.id}`} row={savedPublication} user={user}
      busy={busy || !ready} pending={pending} onPending={onPublishPending} onPublished={onPublished} /> : <form id={formId} onSubmit={(event) => {
      event.preventDefault();
      if (ready && !pending && !busy && descriptionValid && validAxisReading && (!publishing || publishOnPage)) onSave({ title: title.trim(), ...(axisReading.trim() && axisReading.trim() !== (state.termRaw || state.term) ? { axisReading: axisReading.trim() } : {}), desc: description.trim(), isPublic: !updating && publishOnPage });
    }}>
      <div className="r29-field">
        <label htmlFor={titleId}>שם הצופן</label>
        <input id={titleId} className="r29-input" value={title} onChange={event => { const value = event.target.value; setTitle(value); onDraftChange?.({ hitId: state?.axis?.hitId, title: value, description }); }} maxLength={160} disabled={pending || updating} />
      </div>
      <details>
        <summary>חלוקת הציר למילים</summary>
        <div className="r29-field">
          <label htmlFor={`${uid}-axis`}>הביטוי כפי שתרצו לקרוא אותו</label>
          <input id={`${uid}-axis`} className="r29-input" value={axisReading} maxLength={200} disabled={pending || !ready}
            aria-invalid={!validAxisReading || undefined} onChange={event => setAxisReading(event.target.value)} />
          <p className="r29-hint">{validAxisReading ? axisReading.trim().split(/[\s־]+/u).join(" · ") : "האותיות צריכות להתאים לציר המאומת. אפשר לשנות את הרווחים."}</p>
        </div>
      </details>
      <div className="r29-field">
        <label htmlFor={descId}>מה רואים בצופן?</label>
        <textarea id={descId} className="r29-input" value={description} onChange={event => { const value = event.target.value; setDescription(value); onDraftChange?.({ hitId: state?.axis?.hitId, title, description: value }); }} rows={5} maxLength={maxDescriptionLength} required disabled={pending} aria-describedby={hintId} aria-invalid={descriptionLength > maxDescriptionLength || undefined} placeholder="תארו את המילים, ההצלבות ומה תרצו לבדוק בהמשך…" />
        <p id={hintId} className="r29-hint">
          {descriptionLength > maxDescriptionLength ? `כדי לשמור, קצרו את ההסבר ל־${maxDescriptionLength.toLocaleString("he-IL")} תווים לכל היותר.`
            : description.length === maxDescriptionLength ? `הגעת למגבלת ${maxDescriptionLength.toLocaleString("he-IL")} תווים.`
            : descriptionLength < 1 ? "כתבו הסבר קצר כדי לשמור." : null}
        </p>
      </div>
    </form>}
    {/* The sticky actions share the sheet's scroll container even when the fields start below its visible area. */}
    {user && !savedPublication ? <div className="els29-native-save-actions">
      {!updating ? <button type="button" className="r29-check" role="checkbox" aria-checked={publishOnPage} disabled={pending} onClick={() => setPublishOnPage(value => !value)}>
        <span className="r29-check-box" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
        <span>{publishToLibrary ? "אישור לפרסום בספרייה (פתוח לכולם)" : "פרסם בדף שלי (פתוח לכולם)"}</span>
      </button> : null}
      <button type="submit" form={formId} className="r29-btn is-primary" aria-busy={pending || undefined} disabled={!ready || pending || busy || !descriptionValid || !validAxisReading || (publishing && !publishOnPage)}>{pending ? publishing ? "מפרסם את הממצא…" : updating ? "מעדכן את הממצא…" : "שומר את הצופן…" : saveLabel}</button>
      {!ready ? <p className="r29-hint">בחרו מופע מאומת במטריצה כדי לשמור.</p> : null}
    </div> : null}
    {result ? <div className="els29-native-save-result">
      <p className="r29-status els29-native-save-status" data-state={result.ok ? "success" : "error"} role={result.ok ? "status" : "alert"}>{resultMessage}</p>
      {result.ok ? <div className="r29-btn-group">
        <a className="r29-btn is-quiet" href={savedMatrixWorkspaceHref(result.row || { id: result.id })}>פתח את הצופן השמור</a>
        {result.row?.status === "published" && result.row?.visibility === "public" && result.row?.slug ? <a className="r29-btn is-quiet" href={`/codes/${encodeURIComponent(result.row.slug)}`}>לקריאת הצופן בספרייה</a> : null}
      </div> : null}
    </div> : null}
    <div className="r29-btn-group">
      {user ? <a className="r29-btn is-quiet" href="/els?library=mine">הצפנים שלי</a> : null}
      <a className="r29-btn is-quiet" href="/els?library=public">צפנים שפורסמו</a>
      {onWorkspace ? <button type="button" className="r29-btn is-quiet" disabled={!ready || busy} onClick={onWorkspace}>הוסף למחקר</button> : null}
    </div>
  </div>;
}
