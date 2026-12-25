// What the readings of the map share: whether the small menu or the map is open, and where the visitor stands. Nothing is stored and nothing is asked of the server.
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useLiveLocks } from "../featureState.js";
import { buildKingdom, placeOf } from "./palaceMap.js";
let state = { over: false, menu: false, seen: true, inside: null }, asked = null; const heard = new Set();
export const set = patch => { state = { ...state, ...patch }; heard.forEach(f => f()); };
const hear = f => { heard.add(f); return () => heard.delete(f); }, get = () => state;
// The lists did not arrive: the rooms are shown without what is inside them, and the next opening asks again.
export const loadInside = () => (asked ||= import("./inside.js").then(m => set({ inside: m.inside }), () => { asked = null; set({ inside: () => null }); }));
const DEEP = /[?&]lab=methods|^\/(2029\/)?book\/ahavat-torah\//;
export function usePalaceNav() {
  const store = useSyncExternalStore(hear, get), flags = useLiveLocks(), { pathname, search, hash } = useLocation(), address = `${pathname}${search}${hash}`, number = pathname.match(/\/number\/(\d{1,9})/)?.[1] || null, deep = DEEP.test(address);
  useEffect(() => { if (deep) loadInside(); }, [deep]);
  const kingdom = useMemo(() => buildKingdom({ flags, number, inside: store.inside }), [flags, number, store.inside]), place = useMemo(() => placeOf(kingdom, address), [kingdom, address]);
  return { kingdom, place, address, store };
}
