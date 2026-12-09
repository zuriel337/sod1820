// D14/D15 (ZURIEL 9.12.2026): content-free counts shown next to "באתר עכשיו". A key the reader did not return is a row without a number ("—"), never a zero.
// Reads only what admin_realtime_now already returns; no new events, no per-user or per-message data.
const whole = v => (Number.isInteger(v) && v >= 0 ? v : null);

export function presenceExtraRows(d) {
  const x = d && typeof d === "object" ? d : {};
  return [
    { id: "community_visitors", label: "בקהילה עכשיו", value: whole(x.community_visitors) },
    { id: "community_messages_last_hour", label: "הודעות בשעה האחרונה", value: whole(x.community_messages_last_hour) },
    { id: "community_messages_total", label: "סך הודעות בקהילה", value: whole(x.community_messages_total) },
    { id: "number_link_opens", label: "פתיחות מספר (קישור)", value: whole(x.number_link_opens), hint: whole(x.number_link_visitors) == null ? null : `${whole(x.number_link_visitors)} מבקרים` },
    { id: "post_number_opens", label: "פתיחות מספר מפוסט", value: whole(x.post_number_opens), hint: whole(x.post_number_visitors) == null ? null : `${whole(x.post_number_visitors)} מבקרים` },
    { id: "panel_opens", label: "פתיחות חלונית ניווט", value: whole(x.panel_opens), hint: whole(x.panel_visitors) == null ? null : `${whole(x.panel_visitors)} מבקרים` },
  ];
}
