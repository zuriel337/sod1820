// 337 · אחת־עשרה התחנות של נהר 16 המאושר, על גדות הנהר. הרישומים, המקורות והאיורים הם של Family.jsx בלבד.
// גדה אחת לאיורים וגדה מולה לתמונות המקור, כדי שלעולם לא יתחלפו. לחיצה על כל אחד מהם פותחת את התיעוד הקיים, עם המקור והקישור.
import React from "react";
import Family, { RIVER16_RECORDS } from "../experience2029/media/river16/Family.jsx";

export default function River16Records2029({ open, href, onOpen, onClose }) {
  return (
    <>
      {[...RIVER16_RECORDS].reverse().map((record) => {
        const label = `${record.badge}, ${record.title}, ${record.date}`;
        return (
          <React.Fragment key={record.index}>
            <figure className="tr29-doc tr29-record" data-side="a" data-river-stop="a">
              <button type="button" className="tr29-doc-open" onClick={() => onOpen(record.index)} aria-label={`${label}, לתיעוד ולמקור`}>
                <img {...record.illustration} alt="" loading="lazy" decoding="async" />
              </button>
              <figcaption><b>{record.badge}</b><strong>{record.title}</strong><span><time dir="ltr">{record.date}</time> <small>איור להמחשה</small></span></figcaption>
            </figure>
            <figure className="tr29-doc tr29-evidence" data-side="b" data-river-stop="b">
              <button type="button" className="tr29-doc-open" onClick={() => onOpen(record.index)} aria-label={`תמונת המקור: ${record.caption}`}>
                <img {...record.source} alt="" loading="lazy" decoding="async" />
              </button>
              <figcaption><small>{record.caption}</small></figcaption>
            </figure>
          </React.Fragment>
        );
      })}
      {open != null && RIVER16_RECORDS[open] && <Family index={open} en={false} back={onClose} href={href} />}
    </>
  );
}
