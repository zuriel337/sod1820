// Royal Community tour v2 — the Home front, miniaturised (337, 24.12.2026). PREVIEW ONLY. Props in, markup out.
// The order is the owner's (journal 806521a7): crown and ticker, search, "העת הזאת", a compact entry to the river, the reality stream, the community.
// It draws ONE projection of the same entries (ids only; no copy of any text into a second store). The parts that already live on the Home front are drawn
// as quiet slots, because this tour redesigns only what changes: the "now" summary, the reality stream and the community strip.
import React, { useMemo } from "react";
import { homeView, sourceOf } from "../../lib/community/communityRoyalTour2029.js";
import { Line, Num, Credit, initialOf } from "./RoyalTourParts2029.jsx";
import { AddedLine } from "./RoyalTourMetrics2029.jsx";

export default function HomeMini({ entries, viewer, metrics = null }) {
  const h = useMemo(() => homeView(entries), [entries]);
  return <div className="rt-home">
    <div className="rt-phone" role="group" aria-label="חזית הבית, מוקטנת">
      <header className="rt-home-crown"><span className="rt-crest" aria-hidden="true">◆</span><b>סוד 1820</b></header>
      {viewer.admin && <p className="rt-slot is-ticker">טיקר · {h.tickerNote}</p>}
      <p className="rt-search"><span>חיפוש מספר, מילה או ביטוי</span></p>
      <p className="rt-slot">העת הזאת</p>
      <section className="rt-home-now" aria-labelledby="rt-hn">
        <h3 id="rt-hn">עכשיו</h3>
        {h.lead.map(e => <Line key={e.id} entry={e} />)}
        <p className="rt-home-more">לכל מה שחדש</p>
      </section>
      {h.stream.length > 0 && <section className="rt-home-stream" aria-labelledby="rt-hs">
        <h3 id="rt-hs">זרם המציאות</h3>
        <ul>{h.stream.map(e => <li key={e.id}><img src={e.image} alt="" loading="lazy" decoding="async" /><span>{e.title}</span></li>)}</ul>
      </section>}
      <section className="rt-home-community" aria-labelledby="rt-hc">
        <h3 id="rt-hc">קהילת הרמז</h3>
        <AddedLine view={metrics} />
        <ul>{h.community.map(e => <li key={e.id} data-hue={sourceOf(e.source).hue}>
          <span className="rt-initial" aria-hidden="true">{initialOf(e.credit || sourceOf(e.source).label)}</span>
          <div><b>{e.title}</b><small>{e.credit || sourceOf(e.source).label}</small></div>
          {e.numbers[0] && <Num n={e.numbers[0]} size="s" />}
        </li>)}</ul>
      </section>
    </div>
    {viewer.admin && <aside className="rt-home-note" aria-label="הערת מנהל">
      <b>מנהל</b>
      <p>שלוש השורות, חמשת התמונות וכרטיסי הקהילה נבנים מאותה הקרנה של הממצאים: מזהים בלבד, והכותרת, הקרדיט והזמן נקראים מהמקור. אין עותק של התוכן.</p>
      <p>עד לקבלה מחדשים את חלונית עכשיו רק דרך המקורות והקוראים הקיימים; אין מנגנון עדכונים נוסף ואין עקיפת הקפאה (רשומות 99b7c1fe ו־5a86125f).</p>
    </aside>}
  </div>;
}
