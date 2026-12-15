import React, { useEffect, useId, useState } from "react";
import { selfPublishMatrix } from "../../lib/elsMatrices.js";
import { savedMatrixMatchesAxis, savedMatrixWorkspaceHref, elsAxisReadingMatches } from "../../lib/elsSavedMatrix.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import "./royal2029.css";
import "./elsSavedLibrary2029.css";

// The public transport accepts at most 4,000 characters for both insert and update.
const maxDescriptionLength = PUBLIC_READING_RELEASE ? 4000 : 6000;

function SavedCipherPublication({ row, busy, pending, onPending, onPublished }) {
  const [error, setError] = useState(false);
  const publish = async () => {
    onPending(true);
    setError(false);
    try {
      const result = await selfPublishMatrix(row.id, true, "central_library_v1");
      if (!result?.ok || result.visibility !== "public" || !(result.status === "published" || (result.status === "pending" && result.self_published === true))) { setError(true); return; }
      onPublished({ ...row, ...result });
    } catch {
      setError(true);
    } finally {
      onPending(false);
    }
  };
  return <details className="els29-native-saved-publication">
    <summary>פרסום הגרסה השמורה</summary>
    <p className="els29-native-muted">הגרסה השמורה, ההסבר ושם התצוגה יופיעו לציבור בתיק הציבורי ובמדור החוקרים. הצגה בספרייה ובצפנים האחרונים לאחר אימות טכני דורשת גם אישור מנהל. כדי לפרסם גם שינויים חדשים, שמרו את השינויים תחילה.</p>
    <button type="button" className="r29-btn is-quiet" disabled={pending || busy} aria-busy={pending || undefined} data-els-control="publish_finding" onClick={publish}>
      {pending ? "מפרסם…" : "פרסם ובקש הבלטה"}
    </button>
    {error ? <p role="alert">הפרסום לא הושלם. אפשר לנסות שוב.</p> : null}
  </details>;
}

export default function ElsSavePanel2029({ visible, state, matrix, user, pending, busy, result, onSave, onWorkspace, isAdmin, onPublishPending, onPublished, loginHref = "/login", restoredForm, onDraftChange, draftControls }) {
  const uid = useId();
  const [title, setTitle] = useState("");
  const [axisReading, setAxisReading] = useState("");
  const [description, setDescription] = useState("");
  const [publishInLibrary, setPublishInLibrary] = useState(false);
  const ready = state?.verification?.state === "MATCH";
  const descriptionLength = description.trim().length;
  const descriptionValid = descriptionLength >= 1 && descriptionLength <= maxDescriptionLength;
  const validAxisReading = !axisReading.trim() || axisReading.trim() === (state?.termRaw || state?.term) || elsAxisReadingMatches(state, axisReading);
  const opened = savedMatrixMatchesAxis(matrix, state);
  const updating = opened && matrix.owner_user_id === user?.id && matrix.visibility === "private"
    && !matrix.self_published && matrix.status !== "published";
  const copying = opened && !updating;
  const savedRow = savedMatrixMatchesAxis(result?.row, state) ? result.row : opened ? matrix : null;
  const publishableSaved = user && savedRow?.owner_user_id === user.id && savedRow.visibility === "private"
    && !savedRow.self_published && ["draft", "pending"].includes(savedRow.status);
  const identity = `${state?.scope}|${state?.term}|${state?.axis?.hitId}`;
  useEffect(() => {
    if (restoredForm && restoredForm.hitId === state?.axis?.hitId) {
      setTitle(restoredForm.title || ""); setDescription(restoredForm.description || ""); setPublishInLibrary(false);
      return;
    }
    setTitle(updating ? matrix.title || state.termRaw || state.term : state?.termRaw || state?.term || "");
    setAxisReading((opened ? matrix?.positions?.axisReading : null) || state?.termRaw || state?.term || "");
    setDescription(copying ? "" : state?.provenance?.desc || "");
    setPublishInLibrary(false);
  }, [identity, matrix?.id, updating, copying, opened, restoredForm]);
  useEffect(() => setPublishInLibrary(false), [visible, user?.id]);

  const formId = `${uid}-save`, titleId = `${uid}-title`, descId = `${uid}-desc`, hintId = `${uid}-hint`;
  const resultMessage = result?.ok
    ? (result.status === "updated" ? "הממצא השמור עודכן." : result.row?.status === "published" && result.row?.visibility === "public" ? "הצופן נשמר ופורסם בספריית האתר." : result.row?.status === "pending" && result.row?.self_published && result.row?.visibility === "public" ? "הצופן פורסם בתיק הציבורי ובמדור החוקרים. בקשת ההבלטה ממתינה למנהל." : result.row?.visibility === "public" && result.row?.self_published ? "הצופן מופיע בתיק הציבורי." : result.row?.visibility === "private" ? "הצופן נשמר כפרטי." : "הצופן נשמר. מצב הפרסום טרם אומת.")
    : result?.error === "selection_changed" ? "הממצא השתנה בזמן השמירה. נסו לשמור את הממצא הנוכחי."
    : result?.error === "auth_required" ? "נדרשת התחברות לחשבון כדי לשמור."
    : "השמירה לא הושלמה. ההסבר נשאר כאן — אפשר לנסות שוב.";
  const saveLabel = updating ? "עדכן ממצא" : !publishableSaved && publishInLibrary ? "שמור ופרסם" : copying ? "שמירת עותק" : "שמירת צופן";
  // The shared Royal layer (royal2029.css, Design V2 §14.4/§14.13) draws every control here; this file adds no look of its own.
  return <div className="r29 els29-native-save" hidden={!visible}>
    <div className="els29-native-rail-scroll els29-native-save-body">
      <p className="els29-native-muted">{updating ? "השינויים יישמרו באותו צופן פרטי." : copying ? "השמירה יוצרת עותק משלך, פרטי כברירת מחדל. אם תבחרו לפרסם, הצופן, ההסבר ושם התצוגה יופיעו לציבור בתיק הציבורי ובמדור החוקרים. הבלטה דורשת אישור מנהל." : isAdmin ? "הצופן נשמר פרטי כברירת מחדל. אפשר לבחור לפרסם בספרייה." : "כברירת מחדל הצופן נשמר פרטי. בפרסום לציבור, הצופן, ההסבר ושם התצוגה יופיעו בתיק הציבורי ובמדור החוקרים. הצגה בספרייה ובצפנים האחרונים לאחר אימות טכני דורשת גם אישור מנהל."}</p>
      {!user ? <div className="els29-native-save-guest">
        <p className="els29-native-muted">אפשר לחפש ולבדוק צפנים בלי חשבון. כדי לשמור או לפרסם, היכנסו לחשבון.</p>
        <a className="r29-btn is-primary" href={loginHref}>היכנסו לחשבון כדי לשמור</a>
      </div> : <form id={formId} onSubmit={(event) => {
        event.preventDefault();
        if (ready && !pending && !busy && descriptionValid && validAxisReading) onSave({ title: title.trim(), ...(axisReading.trim() && axisReading.trim() !== (state.termRaw || state.term) ? { axisReading: axisReading.trim() } : {}), desc: description.trim(), isPublic: !updating && !publishableSaved && publishInLibrary,
          ...(!updating && !publishableSaved && publishInLibrary ? { libraryConsent: "central_library_v1", consentOwner: user.id } : {}) });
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
      {draftControls}
      {publishableSaved ? <SavedCipherPublication key={`${user.id}:${savedRow.id}`} row={savedRow}
        busy={busy || !ready} pending={pending} onPending={onPublishPending} onPublished={onPublished} /> : null}
      {result ? <div className="els29-native-save-result">
        <p className="r29-status els29-native-save-status" data-state={result.ok ? "success" : "error"} role={result.ok ? "status" : "alert"}>{resultMessage}</p>
        {result.ok ? <div className="r29-btn-group">
          <a className="r29-btn is-quiet" href={savedMatrixWorkspaceHref(result.row || { id: result.id })}>פתח את הצופן השמור</a>
          {result.row?.status === "published" && result.row?.visibility === "public" && result.row?.slug ? <a className="r29-btn is-quiet" href={`/codes/${encodeURIComponent(result.row.slug)}`}>לקריאת הצופן בספרייה</a> : null}
          {result.row?.status !== "published" && result.row?.self_published === true && result.row?.visibility === "public" && result.row?.slug
            ? <a className="r29-btn is-quiet" href={`/codes/${encodeURIComponent(result.row.slug)}`}>פתח את הפרסום</a> : null}
        </div> : null}
      </div> : null}
      <div className="r29-btn-group">
        {user ? <a className="r29-btn is-quiet" href="/els?library=mine">הצפנים שלי</a> : null}
        <a className="r29-btn is-quiet" href="/els?library=public">צפנים שפורסמו</a>
        {onWorkspace ? <button type="button" className="r29-btn is-quiet" disabled={!ready || busy} onClick={onWorkspace}>הוסף למחקר</button> : null}
      </div>
    </div>
    {user ? <div className="els29-native-save-actions">
      {!updating && !publishableSaved ? <button type="button" className="r29-check" role="checkbox" aria-checked={publishInLibrary} disabled={pending} onClick={() => setPublishInLibrary(value => !value)}>
        <span className="r29-check-box" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
        <span>{isAdmin ? "פרסם בספרייה המרכזית" : "פרסם ובקש הבלטה"} (פתוח לכולם)</span>
      </button> : null}
      <button type="submit" form={formId} className="r29-btn is-primary" aria-busy={pending || undefined}
        data-els-control={!updating && !publishableSaved && publishInLibrary ? "publish_finding" : undefined}
        disabled={!ready || pending || busy || !descriptionValid || !validAxisReading}>{pending ? "שומר את הצופן…" : saveLabel}</button>
      {!ready ? <p className="r29-hint">בחרו מופע מאומת במטריצה כדי לשמור.</p> : null}
    </div> : null}
  </div>;
}
