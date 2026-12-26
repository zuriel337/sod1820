// PREVIEW BRANCH ONLY, never merged. Which look this window wears: Royal Essence, or today's. The comparison page sets it; it lasts while the window moves between rooms.
import { useSyncExternalStore } from "react";
let look = window.name.startsWith("royal-look:today") ? "today" : "essence";
const heard = new Set();
window.addEventListener("royal-look", event => { look = event.detail === "today" ? "today" : "essence"; window.name = "royal-look:" + look; heard.forEach(tell => tell()); });
export const useEssenceLook = () => useSyncExternalStore(tell => { heard.add(tell); return () => heard.delete(tell); }, () => look);
