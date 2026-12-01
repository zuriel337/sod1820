import React from "react";

export default function CipherMeaning2029({ context, origin = "" }) {
  if (!context?.links.length && !context?.dates.length) return null;
  return <div className="cipher-meaning">
    {context.links.length ? <ul aria-label="מספרי מאסטר בצופן">
      {context.links.map(link => <li key={link.value}>
        <a href={`${origin}/number/${link.value}`}><bdi>{link.value}</bdi></a>
        {" · "}<a href={`${origin}/gematria?q=${encodeURIComponent(link.expression)}`}>{link.expression}</a>
        {link.meaning ? <span> · {link.meaning}</span> : null}
        <small>{link.method} · {link.provenance === "saved_anchor" ? "עוגן שמור" : "מופיע בתיאור הצופן"}</small>
        {link.input !== null ? <small>היפוך דילוג <a href={`${origin}/number/${link.input}`}><bdi>{link.input}</bdi></a></small> : null}
      </li>)}
    </ul> : null}
    {context.dates.length ? <details className="cipher-meaning-frequency">
      <summary>משיח זה תדר</summary>
      <p>לפי קריאת צוריאל, תאריך בצופן עשוי להיקרא כתחנת גילוי בתהליך מתמשך. הצופן מוצג כעדות ורמז, ללא קביעה על מועד עתידי או על אדם מסוים.</p>
      <p><small>אזכורי הזמן במקור · {context.dates.join(" · ")}</small></p>
      <p><small>מקור הפרשנות · החלטת צוריאל מ־22.7.2026 והרחבתה מ־7.9.2026. מסגרת ההצגה · ״עדות ולא ניבוי״.</small></p>
    </details> : null}
  </div>;
}
