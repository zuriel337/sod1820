// What the three readings of the map share: which alternative is on, what is open, and the lights. Kept in this browser only, and only for the preview.
import { useMemo, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useLiveLocks } from "../../../src/lib/featureState.js";
import { useAuth } from "../../../src/lib/AuthContext.jsx";
import { useResearch } from "../../../src/lib/research/ResearchProvider.jsx";
import { surface } from "../../../src/data/productRegistrations2029.js";
import { buildKingdom, placeOf } from "./kingdom.js";
import pulse from "./pulse.json";

export const VARIANTS = [["tree", "עץ הממלכה", "התפריט הוא עץ. הענף שבו אתם נמצאים מואר."], ["palace", "הארמון החי", "התפריט הוא ארמון. נוגעים באגף ונכנסים בחלון."], ["step", "צעד אחורה", "נוגעים בשם החדר, והחדר עצמו נעשה חלון בארמון."], ["today", "התפריט של היום", "כפי שהוא באתר, להשוואה."]];
const KEY = "royal-kingdom", kept = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } })();
let state = { variant: "tree", view: "tree", journeys: false, sample: false, chosen: false, ...kept, over: null, focus: null }; const heard = new Set();
export const set = patch => { state = { ...state, ...patch }; try { const { variant, view, journeys, sample, chosen } = state; localStorage.setItem(KEY, JSON.stringify({ variant, view, journeys, sample, chosen })); } catch { /* the frame keeps nothing */ } heard.forEach(f => f()); };
export const get = () => state;
export const useStore = () => useSyncExternalStore(f => { heard.add(f); return () => heard.delete(f); }, get);

// A new room, registered once, exactly as the site registers one. Nothing else in this folder knows about it.
const JOURNEYS = [surface({ id: "product:journeys", routes: ["/journeys"], subjects: ["research"], owner: "preview", flag: null, state: "OPEN", fixtures: [], product: { title: "היכל המסעות", line: "אגף לדוגמה: נרשם פעם אחת, והופיע בכל התצוגות.", tier: "hall", href: "/journeys", visual: "journey", progress: null } })], NONE = [];
// Example pins, for a preview that has no account. They are marked as an example wherever they show.
const SAMPLE = ["/heichal?lab=gatam", "/number/358", "/number/1820", "/book/ahavat-torah/museum", "/world?view=connections"].map(href => ({ href }));
// The public activity of a space comes only from the public reader, which names a section only above its floor. A light carries no figure.
const LIT = { community: "people", number: "number", posts: "posts", heichal: "hall", calculator: "calculator", els: "cipher", world: "world", books: "books" };

export function useKingdom() {
  const store = useStore(), flags = useLiveLocks(), { pathname, search, hash } = useLocation(), { user } = useAuth(), research = useResearch(), address = `${pathname}${search}${hash}`;
  const kingdom = useMemo(() => buildKingdom({ flags, extra: store.journeys ? JOURNEYS : NONE }), [flags, store.journeys]);
  const place = useMemo(() => placeOf(kingdom, address), [kingdom, address]);
  const pins = store.sample ? SAMPLE : user ? research?.pinned || NONE : NONE;
  const lights = useMemo(() => {
    const mine = new Map(), live = new Set(pulse.sections.map(s => LIT[s]).filter(Boolean)), here = new Set(place.path);
    for (const pin of pins) { const at = placeOf(kingdom, pin.href || pin.url || (pin.type === "number" ? `/number/${pin.value ?? pin.id}` : "/")); for (const n of at.path) mine.set(n, (mine.get(n) || 0) + 1); }
    return node => ({ here: here.has(node), at: place.node === node, mine: mine.get(node) || 0, live: live.has(node.id), building: node.state !== "open" });
  }, [kingdom, place, pins]);
  return { kingdom, place, lights, store, sample: store.sample, live: pulse.read };
}
export const wordsOf = l => [l.at ? "אתם כאן" : "", l.mine ? `${l.mine === 1 ? "נעיצה אחת שלי" : `${l.mine} נעיצות שלי`}` : "", l.live ? "פעילות ציבורית ביממה" : "", l.building ? "בבנייה" : ""].filter(Boolean).join(", ");
