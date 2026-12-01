import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { worldOrbitReturnHref } from "../../lib/research/numberWorldMaterial2029.js";

const legacyHash = "#world-weekly-connection";
const oliveMountFinding = "a79afbf4-0b2d-416e-a695-162da2158fbd";

export default function WorldWeeklyConnection2029() {
  // Keep previously shared entry points working without rendering a second card.
  return useLocation().hash === legacyHash ? <Navigate to={worldOrbitReturnHref(oliveMountFinding)} replace /> : null;
}
