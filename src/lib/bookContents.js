// "To the contents of the book" (`/book/<slug>#contents`) opens the entrance of the book with its contents in view, for every book alike.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { wasReturnedEntry } from "./historyEntryMemory2029.js";

export function useContentsPlace() {
  const { hash, key } = useLocation();
  useEffect(() => { if (hash !== "#contents" || wasReturnedEntry()) return undefined; const frame = requestAnimationFrame(() => document.getElementById("contents")?.scrollIntoView({ block: "start", behavior: "instant" })); return () => cancelAnimationFrame(frame); }, [hash, key]);
}
