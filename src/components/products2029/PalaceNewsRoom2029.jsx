// The room of "חדש בארמון": its place, its title and its line. A page shows it at once, before the news itself has arrived, so the measures that
// hold the place are written here and not in the stylesheet of the news (a new CSS file of /map would also be listed by the entry of every page).
import React from "react";

export default function PalaceNewsRoom2029({ level = 2, children }) {
  const H = `h${level}`;
  return <section className="pn29" aria-labelledby="pn29-title" style={{ display: "grid", gap: "clamp(26px,4vw,44px)", marginBottom: 48, font: "400 1.0625rem/1.6 var(--s29-font-body)", color: "var(--s29-ink)" }}>
    <header style={{ display: "grid", gap: 6, maxWidth: "44em" }}><H id="pn29-title" style={{ margin: 0, fontFamily: "var(--s29-font-ui)" }}>חדש בארמון</H>
      <p style={{ margin: 0, color: "var(--s29-muted)" }}>מה נפתח, מה פתוח, ומה עוד נבנה. כל חדר מתעדכן כאן מעצמו כשהוא נפתח.</p></header>
    {children}
  </section>;
}
