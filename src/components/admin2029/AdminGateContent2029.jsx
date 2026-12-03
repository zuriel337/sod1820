// Gate: ניהול תוכן. Quick access only (ZURIEL 1.12.2026: "אין להציג את כל עולם המחקר בתוך מרכז הניהול. רק פעולות ניהול
// וקישורים למקומות המתאימים"). Editing happens where the content lives (the admin unit editor inside the post, the World review,
// the Heichal); this gate lists what was published lately and opens the right place.
import React, { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { getPostsFromSupabase } from "../../lib/supabaseApi2029.js";
import { ReadState, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const AdminCipherMediaBatch2029 = lazy(() => import("./AdminCipherMediaBatch2029.jsx"));

const PLACES = [
  { to: "/2029/posts", label: "כל הפוסטים", note: "עריכה בתוך הפוסט: כלי היחידה למנהל" },
  { to: "/", label: "דף הבית", note: "נעוץ, מוסתר ותגלית מובחרת, מתוך הבית" },
  { to: "/broadcasts", label: "עדכוני האתר", note: "ערוצים ושידורים" },
  { to: "/world", label: "העולם", note: "ביקורת ממצאים למנהל" },
  { to: "/heichal", label: "ההיכל", note: "תצוגת מנהל" },
  { to: "/code", label: "הצופן", note: "צפנים שהוגשו לספרייה" },
  { to: "/books", label: "הספרים", note: "קריאה" },
  { to: "/or-geula", label: "אור הגאולה", note: "סרטונים" },
];

export default function AdminGateContent2029() {
  const posts = useAdminRead(() => getPostsFromSupabase({ limit: 12, page: 1, orderBy: "date" }), []);
  return <div className="adm29-gate-body" data-admin-content="true">
    <section className="adm29-panel" aria-label="מקומות התוכן">
      <h3>לאן הולכים</h3>
      <div className="adm29-gates compact">{PLACES.map(p => <Link key={p.to} to={p.to} className="adm29-gate-card" style={{ textDecoration: "none" }}>
        <span className="adm29-gate-name">{p.label}</span><span className="adm29-gate-meta">{p.note}</span>
      </Link>)}</div>
    </section>
    <section className="adm29-panel" aria-label="פורסם לאחרונה">
      <h3>פורסם לאחרונה</h3>
      <ReadState state={posts} label="פוסטים אחרונים">{d => <>
        <ul className="adm29-rows">{(d.posts || []).map(p => <li key={p.id}>
          <span><Link to={`/post/${p.slug}`}>{p.title || p.slug}</Link><small>{when(p.date)}{Array.isArray(p.categories) && p.categories.length ? ` · ${p.categories.slice(0, 2).join(" · ")}` : ""}</small></span>
          <Link className="r29-btn is-quiet" to={`/post/${p.slug}`}>פתח לעריכה</Link>
        </li>)}</ul>
        <p className="adm29-note">{fmt(d.total)} פוסטים ציבוריים. טיוטות ופוסטים שנותבו לפורום אינם ברשימה הזו.</p>
      </>}</ReadState>
    </section>
    <Suspense fallback={null}><AdminCipherMediaBatch2029 /></Suspense>
    <section className="adm29-panel" aria-label="מדיה">
      <h3>מדיה וגלריה</h3>
      <p className="adm29-note">העלאה, אצירה ו־OCR קיימים בשרת (media-upload-intent, gallery-ocr, upload-image) וטרם חוברו לממשק 2029. חיבורם ממתין להחלטה על המקום: כאן או בתוך הפוסט.</p>
    </section>
  </div>;
}
