// Whether the inner spaces of the one community are open (ZURIEL 29.12.2026, 337). Closed with REMEZ_OPEN: the stream then reads and draws exactly what it did before.
// Open only in the isolated review build (its own flag) until the community is opened by one reviewed commit with the exact approval of the owner (CLAUDE.md §0.4).
// Kept apart from communitySpaces.js, which is pure and runs in node tests; this file reads the build's flag, so only the browser build imports it.
import { REMEZ_OPEN } from "./communityHierarchy2029.js";

export const SPACES_ON = REMEZ_OPEN || import.meta.env.VITE_COMMUNITY_ONE_PREVIEW === "true";

// Preview only: three looks for the stream spaces to choose from (?look=a|b|c). Never in a product build.
export const SPACES_LOOKS = import.meta.env.VITE_COMMUNITY_ONE_PREVIEW === "true";
