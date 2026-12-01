// Royal background loading belongs to App2029. The Home asset selectors are retained for historical acceptance; the cover is below the opening in #337.
import { HOME_ATMOSPHERE_2029 } from "./brandAssets2029.js";

// Same breakpoint as homeComposition2029.css (@media (max-width:760px)).
export const HOME_ATMOSPHERE_MOBILE_MAX_WIDTH = 760;

export function homeAtmospherePreloadHref({ release, pathname, storedPreset, narrow }) {
  if (!release) return null;
  if (!["/", "/2029", "/2029/"].includes(pathname)) return null;
  // themePreset2029 falls back to "dark" for an absent or invalid value.
  const preset = ["light", "parchment", "dark"].includes(storedPreset) ? storedPreset : "dark";
  if (preset !== "dark") return null;
  return narrow ? HOME_ATMOSPHERE_2029.mobile : HOME_ATMOSPHERE_2029.desktop;
}

// The Home's pinned card: its catalog read and cover start from here too (homePinnedLeadEarly2029.js, reached through the Home route module that
// the router loads anyway, on demand, so the entry gains no static import and no other page's code changes). Same scope as the Home route of
// the public release; a WordPress ?p= address on "/" opens a Post, not the Home.
export function homePinnedLeadEarlyWanted({ release, pathname, search = "" }) {
  if (!release || !["/", "/2029", "/2029/"].includes(pathname)) return false;
  try { return !new URLSearchParams(search).get("p"); } catch { return true; }
}
