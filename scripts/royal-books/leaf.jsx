// The published review cannot reach the PDF store: the same page comes from an image beside it. The product keeps BookPdfPage2029.jsx.
import React, { useState } from "react";
export default function Leaf({ manifest, page }) {
  const [missing, setMissing] = useState("");
  const key = `${manifest.slug}-${page}`;
  return missing === key ? <p style={{ padding: "18vh 24px", textAlign: "center", fontFamily: "Rubik,Arial,sans-serif" }}>העמוד הזה אינו בתצוגה. <a href={`${manifest.pdfUrl}#page=${page}`} target="_blank" rel="noreferrer">לפתוח את עמוד {page} במקור</a></p>
    : <img key={key} src={`./leaves/${key}.webp`} alt={`${manifest.title}, עמוד ${page} בסריקה`} style={{ display: "block", width: "100%", height: "auto", minHeight: 300 }} onError={() => setMissing(key)} />;
}
