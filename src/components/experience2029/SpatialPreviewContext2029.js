import { createContext, lazy } from "react";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";

// Only this protected deployment supplies a default. The local provider still
// takes precedence, and the existing route enforces lock_world.
const preview = typeof __SPATIAL_PREVIEW_HOST__ !== "undefined"
  && __SPATIAL_PREVIEW_HOST__ && !PUBLIC_READING_RELEASE
  && typeof window !== "undefined" && window.location.hostname === __SPATIAL_PREVIEW_HOST__
  ? lazy(() => import("../../pages/SpatialGematria2029Page.jsx"))
  : null;

export const SpatialPreviewContext = createContext(preview);
