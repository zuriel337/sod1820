import React from "react";

// The community action row's own glyphs, drawn like the thumb in ReactionBar (18px, 1.7 stroke, currentColor), so reply, quote, like,
// dislike and share read as one family. Kept in a file of their own: no new import for the page frame (Speed Law).
const props = { viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" };

export function ReplyIcon2029() {
  return <svg {...props}><path d="M9 7 4 12l5 5" /><path d="M4 12h9a7 7 0 0 1 7 7v0" /></svg>;
}

export function QuoteIcon2029() {
  return <svg {...props}><path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" transform="translate(0 0) scale(.92) translate(1 1)" /><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" transform="scale(.92) translate(1 1)" /></svg>;
}
