import React from "react";

/** The edition a book is read from and who made the scan, with a door to the record in that library when it is known. */
export default function EditionLine({ edition }) {
  return <>{edition.line}. {edition.scan}{edition.record && <>, <a href={edition.record.url} style={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 5 }} target="_blank" rel="noreferrer">רשומה {edition.record.id}</a></>}.</>;
}
