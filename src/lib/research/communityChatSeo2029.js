// The search/share title of the community chat, one string for the browser (CommunityLive2029) and the server document (api/og.js).
// ZURIEL's own phrase "קוד המציאות בזמן אמת" is not part of it (owner request 6.12.2026; 8.12.2026, journal 1143f9af). The interface name "צ'אט הקהילה" (H1, menu) is unchanged.
// Used as a full title: the site name is not appended a second time (the brand appears once, as "סוד 1820").
import { SITE_BRAND, SITE_NAME } from "../seo.js";

export const COMMUNITY_CHAT_SEO_TITLE = `צ׳אט הקהילה | ${SITE_BRAND}`;
export const COMMUNITY_CHAT_SEO_DESCRIPTION = `שיחות, שאלות וגילויים בקהילת ${SITE_NAME}.`;
