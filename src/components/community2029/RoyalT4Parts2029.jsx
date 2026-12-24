// Royal Community tour v4 — pieces the three alternatives share (337, 24.12.2026). PREVIEW ONLY: props in, markup out.
import React, { useState } from "react";
import { Scene, Num, Voice, Credit, initialOf, nf } from "./RoyalTourParts2029.jsx";
import { Sheet } from "./RoyalTourRhythm2029.jsx";
import { Ago } from "./RoyalT3Ago2029.jsx";
import { VerifiedSeal } from "./RoyalT3Square2029.jsx";
import { sourceOf, kindOf } from "../../lib/community/communityRoyalTour2029.js";

// One entry opens in the one existing anatomy (Scene) inside a dialog: focus trap, Escape and the backdrop come with it.
export function useOpenEntry(entries, viewer) {
  const [open, setOpen] = useState(null);
  const dialog = open ? <Sheet title={open.title} onClose={() => setOpen(null)}><Scene entry={open} entries={entries} viewer={viewer} lead startOpen /></Sheet> : null;
  return [setOpen, dialog];
}
export const Hue = ({ entry, children, ...rest }) => <div data-hue={sourceOf(entry.source).hue} data-kind={kindOf(entry.source)} {...rest}>{children}</div>;
export { Num, Voice, Credit, Ago, VerifiedSeal, initialOf, nf };
// A numeral that cannot be a link (it sits inside a button): the same face, no destination. The page of the researcher carries the real links.
export const Numeral = ({ n, size = "m" }) => <span className="rt-num t4-numeral" data-size={size}><b>{n}</b></span>;
