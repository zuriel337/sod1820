import { createContext } from "react";

// Only the local entry supplies a page. The World link and the existing
// fallback route therefore share one decision, including in release builds.
export const SpatialPreviewContext = createContext(null);
