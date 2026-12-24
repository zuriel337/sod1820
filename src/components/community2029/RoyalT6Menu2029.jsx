// Royal Community stream — the two community areas of the menu, each with a mark where something new came in since the reader last looked (337, 24.12.2026).
// «צ׳אט הקהילה» leads to the existing chat (one way: from here to the chat; the chat itself is untouched). «קהילת הרמז» is this page, the stream that every
// source of the site flows into. A mark shows how many; it is read aloud as part of the entry's name.
import React from "react";
import { Link } from "react-router-dom";
import { markText } from "../../lib/community/communityRoyalTour6Seen.js";

const Mark = ({ m }) => (m && m.n > 0 ? <span className="r29-badge is-new t6-mark" aria-hidden="true">{markText(m)}</span> : null);
const spoken = (label, m) => (m && m.n > 0 ? `${label}, ${m.n === 1 ? "הודעה חדשה אחת" : `${markText(m)} הודעות חדשות`}` : label);

export default function Menu6({ marks, chatHref = "/community", onChat, onRemez }) {
  return <nav className="t6-menu" aria-label="אזורי הקהילה">
    <Link className="r29-chip t6-menu-item" to={chatHref} onClick={onChat} aria-label={spoken("צ׳אט הקהילה", marks.chat)} title="חיפוש, לייקים ועמודי כותבים">צ׳אט הקהילה<Mark m={marks.chat} /></Link>
    <button type="button" className="r29-chip t6-menu-item" aria-current="page" onClick={onRemez} aria-label={spoken("קהילת הרמז", marks.remez)}>קהילת הרמז<Mark m={marks.remez} /></button>
  </nav>;
}
