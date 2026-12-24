// The Hall in the review: the product's own frame, its own Hall and its own room of the methods, on the address they have in the product (/heichal). The
// product page itself (Heichal2029Page.jsx) reads the live database, which a review never does. The two views that only the workshop has stand beside the others.
import React, { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import Sod2029Shell, { use2029Shell } from "../../../src/components/experience2029/Sod2029Shell.jsx";
import Hall from "../../../src/components/heichal/royal20/Hall.jsx";
import Outside from "../outside.jsx";
const Lab = lazy(() => import("../../../src/components/heichal/methods/MethodsLab2029.jsx"));
const load = pick => lazy(() => import("../methods/Raziel.jsx").then(m => ({ default: pick(m) }))), EXTRA = [{ id: "raziel", title: "רזיאל חוקר", View: load(m => m.default) }, { id: "approval", title: "לאישורך", View: load(m => m.Approval) }];
function Room() { const shell = use2029Shell(), room = new URLSearchParams(useLocation().search).get("lab"); return room === "methods" ? <Suspense fallback={<p role="status">פותחים את שיטות המחקר</p>}><Lab extra={EXTRA} /></Suspense> : room ? <Outside /> : <Hall go={shell.go} openWorkspace={shell.openWorkspace} />; }
export default function HallRoom() { return <Sod2029Shell wide surface="heichal" title="היכל המחקר" introVariant="none" pageOwnsEmblem><Room /></Sod2029Shell>; }
