import { createContext, lazy } from "react";

// The protected build and local provider share one route and lock_world.
const preview = typeof __SPATIAL_PREVIEW_HOST__ !== "undefined"
  && __SPATIAL_PREVIEW_HOST__ && typeof window !== "undefined"
  && window.location.hostname === __SPATIAL_PREVIEW_HOST__
  ? lazy(() => import("../../pages/SpatialGematria2029Page.jsx"))
  : null;

export const SpatialPreviewContext = createContext(preview);
