import { publicReadingActionsLocked } from "../publicReadingRelease2029.js";
// The one open/closed state of the Post's follow panel (ZURIEL 25.11.2026): the bell in the action row and the invitation line before the comments both open
// THE SAME panel. Tiny on purpose (no Supabase, no engine): the heavy follow code loads only when the panel opens.
let open = false;
const listeners = new Set();
const emit = () => { for (const listener of [...listeners]) listener(); };
export const postFollowOpen = () => open;
export const openPostFollow = () => { if (!open) { open = true; emit(); } };
export const closePostFollow = () => { if (open) { open = false; emit(); } };
export const subscribePostFollow = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };

// The public follow switch of the Post (ZURIEL 26.11.2026): a separate activation package, DORMANT here. While it is false the Post's follow panel follows the public
// reading lock exactly as before (publicReadingActionsLocked: closed to the public, open to the admin). Flipping it is the code step of the activation package
// (docs/reviews/follow-public-activation-20261126/README.md) and needs its own exact approval, after the database steps of that package.
// Activated (ZURIEL 29.11.2026, "בוא נפעיל את המעקבים"): after the series migration, the Post's panel is open to the public for cat:/author:/series: only.
export const POST_FOLLOW_PUBLIC_2029 = true;
export const postFollowLocked = (isAdmin) => publicReadingActionsLocked(isAdmin) && !POST_FOLLOW_PUBLIC_2029;
// WatchButton: the Post panel's own source may follow a category, a writer or a series (the existing engine, the existing topics) only when the switch is on.
export function postPanelFollowAllowed(source, topic) {
  if (!POST_FOLLOW_PUBLIC_2029 || typeof topic !== "string" || topic !== topic.trim() || /[\x00-\x1f\x7f]/.test(topic)) return false;
  if (source === "writer-2029") return /^author:\S.{0,119}$/.test(topic);
  const category = /^cat:\S.{0,119}$/.test(topic);
  const series = /^series:(?=.{1,120}$)[a-z0-9]+(?:-[a-z0-9]+)*$/.test(topic);
  if (source === "posts_category_footer_2029") return category;
  if (source === "posts_series_footer_2029") return series;
  if (source === "posts_search_2029") return category || series;
  return source === "post_follow_panel_2029" && (category || series || /^author:\S.{0,119}$/.test(topic));
}
