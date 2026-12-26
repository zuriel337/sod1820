// OWNER PREVIEW ONLY · one picture out of the private packs (royal-foundation-preview.vite.config.mjs). A pack is read once, when its first picture is shown.
import React, { useEffect, useState } from "react";
import { PACKS } from "virtual:library-private";

const reading = {}, made = {};
const read = pack => (reading[pack] ??= fetch(new URL(`pics/${pack}.json`, document.baseURI)).then(answer => { if (!answer.ok) throw new Error(`library_pictures_${answer.status}`); return answer.json(); }).catch(error => { delete reading[pack]; throw error; }));
const url = (name, data) => (made[name] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: "image/webp" })));

export default function LibraryPicture({ name, alt, className }) {
  const [src, setSrc] = useState(made[name] || null), [fault, setFault] = useState(false);
  useEffect(() => { let on = true; setSrc(made[name] || null); setFault(false); if (!made[name]) read(PACKS[name]).then(files => on && setSrc(url(name, files[name])), () => on && setFault(true)); return () => { on = false; }; }, [name]);
  return src ? <img src={src} alt={alt} className={className} decoding="async" /> : <span className={`rfl-pending ${className || ""}`} role="status">{fault ? "התמונה לא נטענה" : "טוען תמונה…"}</span>;
}
