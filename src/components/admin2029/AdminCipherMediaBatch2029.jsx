import React, { useRef, useState } from "react";
import supabase from "../../lib/supabaseApi2029.js";
import { applyApprovedCipherMedia, CIPHER_MEDIA_DRIVE_ID_PATTERN, readApprovedCipherMedia, requestApprovedCipherMediaFromDrive } from "../../lib/admin2029/adminCipherMediaBatch2029.js";

const MESSAGES = {
  archive_hash: "הקובץ שנבדק אינו הארכיון שאושר.",
  drive_unavailable: "השרת לא הצליח לקרוא את החבילה המוכנה. אפשר לנסות שוב.",
  admin_required: "נדרשת כניסה מחדש בחשבון מנהל.",
  gate_unavailable: "מסלול ההחלה עדיין ממתין להפעלה בשרת.",
  transaction_refused: "השרת עצר את ההצמדה. יש לבדוק הרשאה, זהויות ומצב קדם.",
  asset_readback: "גיבוב התמונה באחסון שונה מהחבילה. ההצמדה נעצרה.",
  asset_upload: "לא ניתן לאמת תמונה באחסון. אפשר לנסות שוב עם אותה חבילה.",
};

export default function AdminCipherMediaBatch2029() {
  const [assets, setAssets] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const fragment = typeof window === "undefined" ? "" : window.location.hash;
  const driveId = new URLSearchParams(fragment.slice(1)).get("cipher-media-batch") || "";
  const hasDrivePackage = CIPHER_MEDIA_DRIVE_ID_PATTERN.test(driveId);

  async function selectArchive(event) {
    const file = event.target.files?.[0];
    if (!file || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setStatus("בודק את החבילה…");
    setError("");
    setAssets(null);
    setReceipt(null);
    try {
      setAssets(await readApprovedCipherMedia(file));
      setStatus("64 תמונות תואמות לחבילה שאושרה.");
    } catch (cause) {
      setStatus("");
      setError(MESSAGES[cause.message] || "בדיקת הארכיון נכשלה. יש לבחור את קובץ ה־ZIP המקורי.");
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  async function apply(fromDrive) {
    if ((!fromDrive && !assets) || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setStatus(fromDrive ? "השרת בודק את החבילה ומעדכן את הצפנים…" : "בודק זכאות ומצב קיים…");
    try {
      const result = fromDrive
        ? await requestApprovedCipherMediaFromDrive(supabase, driveId)
        : await applyApprovedCipherMedia(supabase, assets, completed => {
          setStatus(`אומתו באחסון ${completed} מתוך 64 תמונות`);
        });
      setReceipt(result);
      setStatus(`64 תמונות אומתו. ${result.changed} צפנים עודכנו ו־${result.alreadyApplied} כבר היו מעודכנים.`);
    } catch (cause) {
      setStatus("");
      setError(MESSAGES[cause.message] || "ההחלה נעצרה. אפשר לנסות שוב עם אותה חבילה.");
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  return <section className="adm29-panel" aria-labelledby="adm29-cipher-media-heading">
    <h3 id="adm29-cipher-media-heading">64 תמונות ל־16 צפנים</h3>
    {hasDrivePackage ? <>
      <p>השרת יקרא את החבילה המאושרת, יאמת את התמונות וישייך אותן לצפנים.</p>
      <button type="button" className="r29-btn is-gold" disabled={busy || Boolean(receipt)} onClick={() => apply(true)}>אשר והחל</button>
    </> : <p>פתח את קישור ההחלה של החבילה המאושרת, או בחר קובץ ZIP.</p>}
    <details>
      <summary>בחירת ZIP ידנית</summary>
      <label htmlFor="adm29-cipher-media-file">חבילת תמונות מאושרת</label>{" "}
      <input id="adm29-cipher-media-file" type="file" accept=".zip,application/zip" disabled={busy} onChange={selectArchive} />
      <button type="button" className="r29-btn is-quiet" disabled={!assets || busy || Boolean(receipt)} onClick={() => apply(false)}>החל מהקובץ שנבחר</button>
    </details>
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
    {receipt && <a className="r29-btn is-quiet" href="/codes">פתח את ספריית הצפנים</a>}
  </section>;
}
