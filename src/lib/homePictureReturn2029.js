// חזרה מהזרם המלא אל אותה תמונה בדף הבית, באותו גובה במסך. בעל העוגן (#reality-image-…) הוא הזרם של הבית, והוא ממרכז את התמונה;
// כאן רק נשמר איפה היא עמדה ברגע היציאה, והמקום מוחזק במנגנון החזרה הקיים (holdPlace) עד שהדף נטען. קישור ישיר לתמונה אינו מושפע.
import { useLayoutEffect } from "react";
import { useNavigationType } from "react-router-dom";
import { holdPlace } from "./historyEntryMemory2029.js";

const KEY = "sod29:home-picture";
const nodeId = (image) => `reality-image-${image}`;

export function useHomePictureReturn2029(image) {
  const kind = useNavigationType();
  useLayoutEffect(() => {
    const save = (event) => {
      const stream = event.target.closest?.("a[href]") && event.target.closest("#reality-stream");
      const node = stream && stream.querySelector(".is-current[id^='reality-image-']");
      if (node) try { sessionStorage.setItem(KEY, JSON.stringify({ id: node.id, top: node.getBoundingClientRect().top })); } catch { /* אחסון חסום */ }
    };
    document.addEventListener("click", save, true);
    return () => document.removeEventListener("click", save, true);
  }, []);
  useLayoutEffect(() => {
    if (!image || kind !== "POP") return undefined;
    let left = null;
    try { left = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { left = null; }
    if (left?.id !== nodeId(image) || !Number.isFinite(left.top)) return undefined;
    return holdPlace(NaN, { anchor: { id: left.id, path: [], offset: left.top, base: left.top }, settled: () => document.activeElement?.id === left.id }); // הזרם של הבית ממקד את התמונה ואז ממרכז אותה: עד אז המקום מוחזק
  }, [image, kind]);
}
