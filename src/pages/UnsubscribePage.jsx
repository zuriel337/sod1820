import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TYPEFACE } from "../lib/designTokens.js";
import { use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { SUPABASE_URL, SUPABASE_ANON } from "../lib/supabase.js";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import "../components/experience2029/royal2029.css";

const VIEWS = {
  loading: { icon: "mail", title: "", text: "מעבד את הבקשה…" },
  done: { icon: "check", title: "הוסרת מרשימת התפוצה", text: "" },
  error: { icon: "issue", title: "הבקשה לא הושלמה", text: "לא התקבל אישור הסרה. אפשר לנסות שוב כשהחיבור זמין." },
  invalid: { icon: "issue", title: "קישור לא תקין", text: "הקישור אינו תקין או פג תוקפו. אם התכוונת להסיר את עצמך — פנה אלינו ונדאג לכך." },
};

// 🚫 עמוד ההסרה מרשימת התפוצה (/unsubscribe) — מוגש מהאתר (Vercel) כדי שיירנדר כ-HTML אמיתי
// בעברית תקינה. Supabase דורס HTML מפונקציות ל-text/plain (אנטי-פישינג), לכן העמוד האנושי כאן,
// והוא קורא ל-newsletter-unsubscribe במצב-JSON (?format=json) שמאמת HMAC ומכבה active. עץ אחד:
// אותה פונקציה, בלי לשכפל לוגיקה — הדף רק מציג את התוצאה.
export default function UnsubscribePage() {
  const P = use2029Palette();
  const [sp] = useSearchParams();
  const [state, setState] = useState("loading"); // loading | done | invalid
  const [email, setEmail] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { applySeo({ title: "הסרה מרשימת התפוצה · סוד 1820", description: "הסרה מרשימת הדיוור של סוד 1820.", path: "/unsubscribe", noindex: true }); }, []);

  useEffect(() => {
    const e = sp.get("e") || "";
    const t = sp.get("t") || "";
    if (!e || !t) { setState("invalid"); return; }
    const controller = new AbortController();
    setState("loading");
    const url = `${SUPABASE_URL}/functions/v1/newsletter-unsubscribe?e=${encodeURIComponent(e)}&t=${encodeURIComponent(t)}&format=json`;
    fetch(url, { signal: controller.signal, headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, accept: "application/json" } })
      .then(async r => { if (r.status >= 500) throw new Error("temporarily-unavailable"); return r.json(); })
      .then(d => { if (controller.signal.aborted) return; if (d?.ok) { setEmail(d.email || ""); setState("done"); } else setState("invalid"); })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [sp, attempt]);

  const view = VIEWS[state];
  return (
    <section className="r29 unsub29" dir="rtl" style={{ minHeight: "60vh", display: "grid", placeContent: "center", justifyItems: "center", gap: 14, padding: "40px 18px", textAlign: "center", color: P.ink }}>
      <span className="r29-medal" style={{ "--r29-medal": "64px" }} aria-hidden="true"><NavigationIcon2029 name={view.icon} size={30} /></span>
      {view.title ? <h1 style={{ color: P.accentText, fontFamily: TYPEFACE.display, fontSize: 26, fontWeight: 800, lineHeight: 1.35, margin: 0 }}>{view.title}</h1> : null}
      <p role={state === "error" ? "alert" : "status"} style={{ color: P.inkSoft, fontFamily: TYPEFACE.body, fontSize: 16, lineHeight: 1.8, margin: 0, maxWidth: "34em" }}>
        {state === "done" ? <>{email ? <>הכתובת <b dir="ltr" style={{ color: P.accentText }}>{email}</b> </> : "הכתובת שלך "}לא תקבל עוד עדכונים. תמיד אפשר לחזור ולהירשם.</> : view.text}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, marginTop: 8 }}>
        {state === "error" ? <button type="button" className="r29-btn is-primary" onClick={() => setAttempt(n => n + 1)}>לנסות שוב</button> : null}
        <Link className={`r29-btn ${state === "error" ? "is-quiet" : "is-primary"}`} to="/">לאתר סוד 1820 <span aria-hidden="true">←</span></Link>
      </div>
    </section>
  );
}
