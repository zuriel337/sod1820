/* SOD1820 service worker — Push בלבד.
   אין fetch handler ואין caching בכוונה — כך לא מתנגש ב-UpdateBanner
   (בדיקת גרסה קיימת) ולא משנה את התנהגות הטעינה של האתר. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

importScripts("/sod-push-events.js");
