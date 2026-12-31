// Gate: ניהול תוכן. Quick access only (ZURIEL 1.12.2026: "אין להציג את כל עולם המחקר בתוך מרכז הניהול. רק פעולות ניהול
// וקישורים למקומות המתאימים"). Editing happens where the content lives (the admin unit editor inside the post, the World review,
// the Heichal); this gate lists what was published lately and opens the right place.
import React, { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { getPostsFromSupabase } from "../../lib/supabaseApi2029.js";
import { Fold, ReadState, Reading, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const AdminCipherMediaBatch2029 = lazy(() => import("./AdminCipherMediaBatch2029.jsx"));

const AdminDimensionFiveRooms2029 = lazy(() => import("./AdminDimensionFiveRooms2029.jsx"));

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
  const asked = typeof window !== "undefined" && window.location.hash.startsWith("#cipher-media-batch=");   // the approved package opens from its own link
  const posts = useAdminRead(() => getPostsFromSupabase({ limit: 12, page: 1, orderBy: "date" }), []);
  return <div className="adm29-gate-body" data-admin-content="true">
    <nav className="adm29-panel" aria-label="מקומות התוכן">
      <ul className="adm29-places">{PLACES.map(p => <li key={p.to}><Link to={p.to}><strong>{p.label}</strong><small>{p.note}</small></Link></li>)}</ul>
    </nav>
    <section className="adm29-panel" aria-label="פורסם לאחרונה">
      <h3>פורסם לאחרונה</h3>
      <ReadState state={posts} label="פוסטים אחרונים">{d => <>
        <ul className="adm29-rows">{(d.posts || []).map(p => <li key={p.id}>
          <span><Link to={`/post/${p.slug}`}>{p.title || p.slug}</Link><small>{when(p.date)}{Array.isArray(p.categories) && p.categories.length ? ` · ${p.categories.slice(0, 2).join(" · ")}` : ""}</small></span>
          <Link className="r29-btn is-quiet" to={`/post/${p.slug}`}>פתח לעריכה</Link>
        </li>)}</ul>
        <p className="adm29-note is-centred">{fmt(d.total)} פוסטים ציבוריים. טיוטות ופוסטים שנותבו לפורום אינם ברשימה הזו.</p>
      </>}</ReadState>
    </section>
    <div className="adm29-quiet">
      <Fold id="cipher-media" title="64 תמונות ל־16 צפנים" start={asked} seek={asked}>{() => <Suspense fallback={<Reading label="פותח את התמונות" />}><AdminCipherMediaBatch2029 /></Suspense>}</Fold>
      <Fold id="dimension-five" title="מימד חמש: חדרי הסרטונים">{() => <Suspense fallback={<Reading label="פותח את החדרים" />}><AdminDimensionFiveRooms2029 /></Suspense>}</Fold>
      <Fold id="media" title="מדיה וגלריה">
        <p className="adm29-note is-centred">העלאת תמונות, אצירת גלריה וקריאת טקסט מתמונה פועלות בשרת, ועדיין אין להן מסך כאן. המקום שלהן ממתין להחלטה: בשער הזה או בתוך הפוסט.</p>
      </Fold>
    </div>
  </div>;
}
