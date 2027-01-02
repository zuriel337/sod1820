// The gate at the head of the main chat: the same bar as in the stream, with its point of light when the other spaces have something the reader has not looked at (337, 29.12.2026).
// One read, the shared reader's newest share (places and groups), after the page is idle; compared with the time the reader last looked at the stream (the device's own storage, as the stream keeps it).
import React, { useEffect, useState } from "react";
import CommunitySpacesBar from "../components/community2029/CommunitySpacesBar.jsx";

export default function CommunitySpacesGate() {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    let live = true;
    const run = async () => {
      try {
        const [{ readSeen, seenStore }, { readRecentShares }, { getPublicResearchClient }] = await Promise.all([
          import("../lib/community/communityRoyalTour6Seen.js"),
          import("../lib/community/communityRecent2029.js"),
          import("../lib/research/researchViewMode.js"),
        ]);
        const seen = readSeen(seenStore());
        if (!seen || seen.remez == null) return;
        const { items } = await readRecentShares(getPublicResearchClient(), { limit: 1 });
        const newest = Date.parse(items?.[0]?.at);
        if (live && Number.isFinite(newest) && newest > seen.remez) setFresh(true);
      } catch { /* the light is a courtesy: no reading, no light */ }
    };
    const id = typeof requestIdleCallback === "function" ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 1500);
    return () => { live = false; typeof cancelIdleCallback === "function" && typeof id === "number" ? cancelIdleCallback(id) : clearTimeout(id); };
  }, []);
  return <CommunitySpacesBar current="chat" fresh={fresh} />;
}
