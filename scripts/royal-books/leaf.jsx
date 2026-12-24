// The published review cannot reach the PDF store: the same page comes from a pack of scans beside it. The product keeps BookPdfPage2029.jsx.
import React, { useEffect, useState } from "react";
const kept = new Map(), read = name => { if (!kept.has(name)) kept.set(name, fetch(`./leaves/${name}`).then(r => (r.ok ? r.json() : Promise.reject(new Error(name)))).catch(error => { kept.delete(name); throw error; })); return kept.get(name); };
export default function Leaf({ manifest, page }) {
  const [shown, setShown] = useState(null), key = `${manifest.slug}-${page}`;
  useEffect(() => { let on = true; read("list.json").then(list => read(list[manifest.slug][page])).then(pack => on && setShown({ key, src: `data:image/webp;base64,${pack[page]}` }), () => on && setShown({ key })); return () => { on = false; }; }, [key]);
  const note = { padding: "18vh 24px", minHeight: 300, textAlign: "center", fontFamily: "Rubik,Arial,sans-serif" };
  if (shown?.key !== key) return <p role="status" style={note}>העמוד נפתח…</p>;
  return shown.src ? <img src={shown.src} alt={`${manifest.title}, עמוד ${page} בסריקה`} style={{ display: "block", width: "100%", height: "auto", minHeight: 300 }} />
    : <p style={note}>העמוד הזה אינו בתצוגה. <a href={`${manifest.pdfUrl}#page=${page}`} target="_blank" rel="noreferrer">לפתוח את עמוד {page} במקור</a></p>;
}
