// The Hall in the review: the product's own frame, its own Hall, its own laboratories and its own room of the methods, on the address they have in the
// product (/heichal). Everything is the product's component; the two views that the workshop has open only by their own address (v=raziel, v=approval). `/` shows the part of the
// home page that belongs to the Hall, and nothing else of the home.
import React, { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import Sod2029Shell from "../../../src/components/experience2029/Sod2029Shell.jsx";
import { HomeGates } from "../../../src/components/heichal/royal20/Hall.jsx";
const Hall = lazy(() => import("../../../src/pages/Heichal2029Page.jsx").then(m => ({ default: m.RoyalHeichalPreview }))), Lab = lazy(() => import("../../../src/components/heichal/methods/MethodsLab2029.jsx"));
const load = pick => lazy(() => import("../methods/Raziel.jsx").then(m => ({ default: pick(m) }))), EXTRA = [{ id: "raziel", title: "רזיאל חוקר", View: load(m => m.default) }, { id: "approval", title: "לאישורך", View: load(m => m.Approval) }];
const Words = lazy(() => import("../words/Words.jsx")), Door = lazy(() => import("../words/Words.jsx").then(m => ({ default: m.Door })));
const Room = () => { const { search } = useLocation(), at = new URLSearchParams(search), extra = EXTRA.filter(x => at.get("lab") === "methods" && at.get("v") === x.id); return <Suspense fallback={<p role="status">פותחים את ההיכל</p>}>{at.get("lab") === "words" ? <Words /> : extra.length ? <Lab extra={extra} /> : <>{!search && <Door />}<Hall canonical /></>}</Suspense>; };
export default function HallRoom() { return <Sod2029Shell wide surface="heichal" title="היכל המחקר" introVariant="none" pageOwnsEmblem><Room /></Sod2029Shell>; }
export const HomeRoom = () => <Sod2029Shell wide surface="home" title="דף הבית" introVariant="none" pageOwnsEmblem><p className="rw-home">כך נראית הכניסה להיכל בתוך דף הבית. שאר דף הבית לא השתנה, ולכן אינו כאן.</p><HomeGates /></Sod2029Shell>;
