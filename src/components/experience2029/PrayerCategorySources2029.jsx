import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicPostHref, publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "../../lib/research/publicPostBoundary.js";

// Editorial source references. Resolve the current public row before showing a label or link.
const groups = [
  ["רפואה", [[31, "לנוסח התפילה לרפואה של הינוקא", "prayer-ending"], [192, "סדר תפילה לרפואה שלמה"]]],
  ["זיווג", [[2602, "תפילה לזיווג לגבר"], [2603, "תפילה לזיווג לאישה"]]],
  ["פרנסה", [[1794, "שיעור 1021 על סגולה לפרנסה"]]],
  ["שמירה", [[1700, "תפילה לחייל ועלוני תשובה ושלום"]]],
  ["גאולה", [[1184, "תפילה להחיש את הגאולה"], [1201, "שמע ישראל ותפילה לגאולה בעלון"]]],
  ["תפילות נוספות", [[1160, "חוברות עקידת יצחק"], [981, "שלוש איגרות הבעש״ט"], [1177, "סדר י״ג תיקונים"],
    [1077, "אנא בכוח"], [1190, "תפילה להמתקת הדינים"], [1181, "תפילה לזכות לצניעות וקדושה"]]],
];
const ids = groups.flatMap(([, items]) => items.map(([id]) => id));

export default function PrayerCategorySources2029() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const { data, error } = await getPublicResearchClient().from("posts")
        .select("id,wp_id,slug,source,link,tags").in("id", ids)
        .or(publicPostOnlyFilter()).abortSignal(controller.signal);
      if (!controller.signal.aborted && !error) setRows((data || []).filter(row => !hasSuppressedPublicPostTag(row)));
    };
    load().catch(() => {}); // The ordinary category and its search remain available if this optional read fails.
    return () => controller.abort();
  }, []);
  const byId = new Map(rows.map(row => [row.id, row]));
  if (!byId.size) return null;
  return <span role="navigation" aria-label="תפילות ומקורות לפי נושא">
    {groups.map(([topic, items]) => {
      const links = items.flatMap(([id, label, unit]) => {
        const row = byId.get(id);
        const href = row && (unit ? publicPostUnitHref(row, unit) : publicPostHref(row));
        return href ? [<Link key={id} to={href}>{label}</Link>] : [];
      });
      if (!links.length) return null;
      return <span key={topic} style={{ display: "block" }}><strong>{topic}</strong>{" · "}
        {links.map((link, i) => <React.Fragment key={link.key}>{i > 0 && " · "}{link}</React.Fragment>)}
      </span>;
    })}
  </span>;
}
