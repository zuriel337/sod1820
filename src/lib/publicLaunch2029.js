import { PUBLIC_READING_RELEASE, PUBLIC_READING_PRODUCTION_ARTIFACT } from "./publicReadingRelease2029.js";
// ZURIEL emergency production lock, 2026-10-22:
// canonical Production remains Legacy. Explicit /2029 preview routes may continue,
// but canonical Legacy entries must never hand off to 2029 without a new exact
// SHA + deployment-id Human Gate approval and a separately reviewed lock change.
export const CORE_PUBLIC_LAUNCH_2029 = false;

// The release candidate's protected Preview is a public-reading acceptance
// environment. This scoped build restriction never opens shared capabilities.
export const PUBLIC_LAUNCH_READ_ONLY_PREVIEW = import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true"
  || PUBLIC_READING_RELEASE;

export function publicLaunchActionsLocked(isAdmin) {
  return PUBLIC_LAUNCH_READ_ONLY_PREVIEW && !(PUBLIC_READING_RELEASE && isAdmin === true);
}

// Existing owned account/storage actions are independent of model/research gates.
// Verified is supplied by AuthContext after Auth.getUser, never user metadata.
export function personalActionsLocked(auth = {}) {
  return PUBLIC_READING_RELEASE
    ? auth.loading === true || auth.verified !== true || !auth.user?.id
    : publicLaunchActionsLocked(auth.isAdmin);
}

// Restore the existing Community capabilities only in the published artifact.
// Each operation still uses canonical Auth and the server ownership checks.
export function communityActionsLocked(isAdmin) {
  return PUBLIC_READING_PRODUCTION_ARTIFACT ? false : publicLaunchActionsLocked(isAdmin);
}

// Review is an isolated read-only build. URL parameters never opt a product build in.
export const OWNER_REVIEW = import.meta.env?.VITE_ROYAL_FOUNDATION_PREVIEW === "true"
  && import.meta.env?.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true"
  && import.meta.env?.VITE_ROYAL_HERE_REVIEW === "owner-only"
  && typeof window !== "undefined"
  && ["127.0.0.1", "localhost", "royal-product-337.yosiviner7.chatgpt.site",
    import.meta.env?.VITE_ROYAL_REVIEW_HOST].filter(Boolean).includes(window.location.hostname);
export const OWNER_HALL = OWNER_REVIEW && import.meta.env?.VITE_ROYAL_HEICHAL_20 === "owner-only";

// Owner's temporary presentation state. Feature flags and access checks stay independent.
export const WORLD_MAINTENANCE = import.meta.env?.VITE_ROYAL_FOUNDATION_PREVIEW === "true";
