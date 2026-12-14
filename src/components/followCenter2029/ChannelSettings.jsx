import React, { useState } from "react";

export default function ChannelSettings({
  userId,
  intensity,
  linkPhone,
  onLinked,
  saveCadence,
  choices,
  phoneChoice,
  setPhoneChoice,
}) {
  const [phone, setPhone] = useState(""),
    [code, setCode] = useState(""),
    [queued, setQueued] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch {
      setMessage("הפעולה לא הושלמה. אפשר לנסות שוב.");
    } finally {
      setBusy(false);
    }
  };
  async function link() {
    const { requestWaLinkCode, verifyWaLinkCode } = await import(
      "../../lib/commandCenter.js"
    );
    const { supabase } = await import("../../lib/supabase.js");
    if ((await supabase.auth.getSession()).data?.session?.user?.id !== userId)
      throw Error("account");
    const result = queued
      ? await verifyWaLinkCode(phone, code)
      : await requestWaLinkCode(phone);
    if (!result?.ok) throw Error("link");
    if (queued || result.already_linked) {
      setCode("");
      setPhone("");
      setQueued(false);
      await onLinked();
      setMessage("המספר מקושר. אפשר לבחור אם להפעיל סיכומים.");
    } else {
      setQueued(true);
      setMessage("הבקשה לקוד נקלטה. הזינו את הקוד שתקבלו בוואטסאפ.");
    }
  }
  return (
    <div>
      {intensity ? (
        <label>
          תדירות הסיכום{" "}
          <select
            value={intensity}
            disabled={busy}
            onChange={(e) => {
              const level = e.target.value;
              run(async () => {
                if (!(await saveCadence(level))) throw Error("save");
                setMessage("התדירות נשמרה.");
              });
            }}
          >
            {intensity === "high" ? (
              <option value="high">עד פעם ביום</option>
            ) : null}
            <option value="normal">עד פעם ביום</option>
            <option value="low">עד פעם בשבוע</option>
          </select>
        </label>
      ) : null}
      {choices.length > 1 ? (
        <label>
          מספר מאומת לסיכומים{" "}
          <select
            value={phoneChoice}
            onChange={(e) => setPhoneChoice(e.target.value)}
          >
            <option value="">בחירת מספר</option>
            {choices.map((x) => (
              <option key={x.id} value={x.id}>
                מסתיים ב־{x.last4}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {linkPhone ? (
        <details>
          <summary>אימות מספר לוואטסאפ</summary>
          <label>
            טלפון{" "}
            <input
              dir="ltr"
              type="tel"
              autoComplete="tel"
              value={phone}
              disabled={queued || busy}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          {queued ? (
            <label>
              קוד האימות{" "}
              <input
                dir="ltr"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
          ) : null}
          <button
            type="button"
            disabled={
              busy ||
              (queued ? !/^\d{6}$/.test(code) : !/^\+?\d{8,15}$/.test(phone))
            }
            onClick={() => run(link)}
          >
            {queued ? "אימות הקוד" : "שלחו לי קוד אימות"}
          </button>
          {queued ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setCode("");
                setQueued(false);
              }}
            >
              שינוי מספר או קוד חדש
            </button>
          ) : null}
        </details>
      ) : null}
      <span role="status">{message}</span>
    </div>
  );
}
