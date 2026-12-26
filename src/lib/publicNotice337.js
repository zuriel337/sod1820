// Is the public-research notice on the screen right now? Only a search that was made beside it may reach the public search wall (ZURIEL 26.12.2026).
// The number is the version of the notice; another wording that changes what is shown needs another number, in SQL too.
export const PUBLIC_NOTICE = 1;
// The wall opens only in a build that says so, after the approved SQL is live. Until then a search is written exactly as today, and is never public.
export const PUBLIC_WALL = import.meta.env?.VITE_PUBLIC_SEARCH_WALL === "1";
let mounted = 0;
export const holdNotice = () => { mounted += 1; let held = true; return () => { if (held) { held = false; mounted -= 1; } }; };
export const noticeVersion = () => (mounted > 0 ? PUBLIC_NOTICE : null);
