import React, { useRef, useState } from "react";
import supabase from "../../lib/supabaseApi2029.js";
import { applyApprovedCipherMedia, readApprovedCipherMedia } from "../../lib/admin2029/adminCipherMediaBatch2029.js";

const MESSAGES = {
  archive_hash: "הקובץ שנבחר אינו הארכיון שאושר.",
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

  async function apply() {
    if (!assets || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setStatus("בודק זכאות ומצב קיים…");
    try {
      const result = await applyApprovedCipherMedia(supabase, assets, completed => {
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
    <p>בחר את קובץ ה־ZIP שאושר ובדוק אותו לפני ההחלה.</p>
    <label htmlFor="adm29-cipher-media-file">חבילת תמונות מאושרת</label>{" "}
    <input id="adm29-cipher-media-file" type="file" accept=".zip,application/zip" disabled={busy} onChange={selectArchive} />
    <button type="button" className="r29-btn is-quiet" disabled={!assets || busy || Boolean(receipt)} onClick={apply}>אשר והחל</button>
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
    {receipt && <a className="r29-btn is-quiet" href="/codes">פתח את ספריית הצפנים</a>}
  </section>;
}
