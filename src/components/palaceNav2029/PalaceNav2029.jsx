// The seat of the golden thread in the frame. This file is all that a page pays for at first: the thread itself comes after the readable content (the reader the
// site already has for that), into a place whose height the frame keeps from the first drawing, so nothing moves when it arrives.
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
let Thread = null;
export default function PalaceNav2029(props) {
  const { pathname } = useLocation(), [, drawn] = useState(0), home = pathname === "/" || pathname === "/2029";
  useEffect(() => { if (Thread || home) return undefined; let on = true; const stop = afterReadableContent2029(pathname, () => { import("./PalaceThread2029.jsx").then(m => { Thread = m.default; if (on) drawn(n => n + 1); }, () => {}); }); return () => { on = false; stop(); }; }, [pathname, home]);
  return Thread && !home ? <Thread {...props} /> : null;
}
