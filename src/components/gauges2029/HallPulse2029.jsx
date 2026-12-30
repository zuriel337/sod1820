// The pulse of the Hall (ZURIEL 337, 25.12.2026): the seat of the thread, and the light of a room. This is all that Hall.jsx imports; the thread and its readers load after the readable
// content. Every place keeps its size from the first frame, so a light that comes on moves nothing.
import React, { useEffect, useState } from "react";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import { readResearchPulse } from "../../lib/researchPulse2029.js";
import RoyalGaugeSlot2029, { gaugeDrawing } from "./RoyalGaugeSlot2029.jsx";
import { HALL_TOOLS, hallLights, lightWords } from "./hallLights2029.js";
import "./hallPulse2029.css";
const Thread = gaugeDrawing(() => import("./TrendThread2029.jsx")), Ring = gaugeDrawing(() => import("./NumberRing2029.jsx"));
function useReadable() {
  const [ready, setReady] = useState(false);
  useEffect(() => afterReadableContent2029(window.location.pathname, () => setReady(true)), []);
  return ready;
}
export const HallThread = () => <div className="hp337-seat"><RoyalGaugeSlot2029 screen="heichal" drawing={Thread} height="100%" /></div>;
/** The ring of the number that stands in a room: how many of its findings were approved. */
export const HallRing = ({ number }) => <RoyalGaugeSlot2029 key={number} screen="number" value={number} drawing={Ring} height="100%" />;
/** The rooms that are lit now. A failed or an old answer lights nothing. */
export function useHallLights() {
  const ready = useReadable(), [lit, setLit] = useState({});
  useEffect(() => { let live = true; if (ready) readResearchPulse(24).then(d => { if (live) setLit(hallLights(d)); }, () => {}); return () => { live = false; }; }, [ready]);
  return lit;
}
const ids = rooms => rooms.map(r => r.id);
/** The light itself: in the arch of a wing, behind the sign of a room, or over its picture. Drawing only; the words stand beside it. */
export const HallLight = ({ lit, rooms, at }) => (lightWords(lit, ids(rooms)) ? <span className="hp337-light" data-at={at} aria-hidden="true" /> : null);
/** The words that say what the light is. A room or a wing that can be lit keeps the place of its words also when it is dark. */
export const HallWords = ({ lit, rooms }) => (ids(rooms).some(id => HALL_TOOLS[id]) ? <em className="hp337-words">{lightWords(lit, ids(rooms))}</em> : null);
