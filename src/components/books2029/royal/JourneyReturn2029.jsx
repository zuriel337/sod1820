// The way back from a book to the station of the journey that the reader came from. It lives in the navigation state only: a shared link carries
// nothing of it. The journey that stands directly behind this page is opened with Back, so the reader finds it exactly as it was; after more steps in
// the book it is the address of the same station.
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const STATION = /^\/journeys\/(?!studio(?:[/?#]|$))[^/?#\\\s]{1,200}(?:#station-[^\s#\\]{1,200})?$/;
export function journeyBehind(state) {
  const href = state?.returnTo;
  if (typeof href !== "string" || !STATION.test(href) || /\.\.|%2f|%5c/i.test(href)) return null;
  const label = typeof state.journeyReturnLabel === "string" ? state.journeyReturnLabel.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, "").trim().slice(0, 80) : "";
  return { returnTo: href, journeyReturnLabel: label, worldReturnIndex: Number.isInteger(state.worldReturnIndex) ? state.worldReturnIndex : null };
}
/** What a link that stays inside the book passes on, so that the way back is not lost between one passage and the next. */
export function useJourneyBehind() {
  const { state } = useLocation(), now = journeyBehind(state), [first] = useState(now);
  return now || first;
}
export default function JourneyReturn2029({ behind }) {
  const navigate = useNavigate();
  if (!behind) return null;
  const back = event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (behind.worldReturnIndex == null || window.history.state?.idx !== behind.worldReturnIndex + 1) return;
    event.preventDefault(); navigate(-1);
  };
  return <nav className="arb29-return" aria-label="חזרה למסע"><Link to={behind.returnTo} onClick={back}>{behind.returnTo.includes("#station-") ? "חזרה לתחנה במסע" : "חזרה למסע"}{behind.journeyReturnLabel && ` · ${behind.journeyReturnLabel}`}</Link></nav>;
}
