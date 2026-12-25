import React, { lazy, useEffect, useState } from "react";
import { Route, useLocation } from "react-router-dom";
import { KingdomExamples, KingdomOver } from "./Frame.jsx";
const Gematria = lazy(() => import("../../../src/pages/CalculatorPro2029Page.jsx")), Num = lazy(() => import("../../../src/pages/Number2029Page.jsx")), Els = lazy(() => import("../../../src/pages/Els2029Page.jsx")), Search = lazy(() => import("../../../src/pages/PublicServices2029Page.jsx")), World = lazy(() => import("../../../src/pages/World2029Page.jsx"));
export const KingdomPages = () => [<Route key="g" path="/gematria" element={<Gematria />} />, <Route key="s" path="/number" element={<Search kind="number-search" />} />, <Route key="n" path="/number/:value" element={<Num />} />, <Route key="e" path="/code" element={<Els />} />, <Route key="w" path="/world" element={<World />} />];
// The frame is drawn by each page, so what stands over it waits until it is there, and looks again when the page changes.
export function KingdomShell({ children }) {
  const { pathname } = useLocation(), [, look] = useState(0);
  useEffect(() => { const ids = [0, 60, 300, 1200, 3000].map(ms => setTimeout(() => look(n => n + 1), ms)); return () => ids.forEach(clearTimeout); }, [pathname]);
  return <>{children}<KingdomOver /><KingdomExamples /></>;
}
