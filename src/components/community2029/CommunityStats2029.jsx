import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import { communityBaseline } from "../../lib/community/communityStats2029.js";

const number = new Intl.NumberFormat("he-IL");
const format = n => number.format(n);

// The counter: every community message, new ones included (ZURIEL 23.12.2026: one number, no extra words). The historic snapshot plus what
// came after it: messages, replies and comments, public group messages and admitted mail. Until the count is readable, the snapshot shows.
function useCommunityTotal(enabled) {
  const [added, setAdded] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    function refresh() {
      if (document.hidden) return;
      readNewMessageCount().then(count => {
        if (active && count !== null) setAdded(count);
      }).catch(() => {});
    }
    const cancel = afterReadableContent2029(window.location.pathname, () => {
      refresh();
      document.addEventListener("visibilitychange", refresh);
    });
    return () => {
      active = false;
      cancel();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled]);
  return communityBaseline.messages + added;
}

async function readNewMessageCount() {
  const { getPublicResearchClient } = await import("../../lib/research/researchViewMode.js");
  const { data, error } = await getPublicResearchClient().rpc("community_new_message_count_v1");
  const count = Number(data);
  return !error && data != null && Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function Counter({ total }) {
  return <Link className="community-counter" to="/stats" aria-label={format(total) + " הודעות בקהילה · לנתוני האתר"}>
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 15a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-1-2V7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3z"/>
    </svg>
    <bdi>{format(total)}</bdi>
  </Link>;
}

export default function CommunityStats2029({ enabled, slot }) {
  const total = useCommunityTotal(enabled);
  if (!enabled || !slot) return null;
  return createPortal(<Counter total={total}/>, slot);
}
