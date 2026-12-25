// Royal Community tour 6 — the findings line (review only: it rests on the frozen findings snapshot until package 20A has a live source).
import React from "react";
import { findingLine, numbersOfUnit } from "../../lib/community/communityRoyalTour6Findings.js";

export { numbersOfUnit };
// The findings of a number, as one quiet line under the conversation: open to the public, and how many were approved. Never a card.
export function FindingLine6({ numbers, onOpen }) {
  const lines = numbers.map(findingLine).filter(Boolean).slice(0, 3);
  if (!lines.length) return null;
  return <p className="t6-findings" aria-label="ממצאים על המספרים בשיחה">
    {lines.map(l => <button key={l.number} type="button" onClick={() => onOpen(l.number)}><b>{l.number}</b><span>{l.total} ממצאים{l.approved ? ` · ${l.approved} אושרו` : ""}</span></button>)}
  </p>;
}
