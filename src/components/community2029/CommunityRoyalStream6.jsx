// Royal Community — the live royal stream (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224): /community?view=stream. The front of the review tour 6, over the live readers.
// It lives next to the classic chat and never replaces it: search, likes, member pages, attachments and links to a single message stay in the classic chat (?view=classic).
// The rooms of the review (the researchers' square, depth, the week clock, the findings line) rest on frozen data and are NOT part of this page until their live sources exist.
import React from "react";
import Front6 from "./RoyalT6Front2029.jsx";
import { useLiveStream6 } from "./RoyalT6Live2029.jsx";

const SEO = Object.freeze({ title: "הקהילה — זרם השיחות", description: "שיחות הקהילה, המכתבים של החוקרים והודעות הקבוצות, כשהן נכנסות.", path: "/community", noindex: true });

export default function CommunityRoyalStream6() {
  const feed = useLiveStream6(true);
  return <Front6 live messages={feed.messages} status={feed.status} hasMore={feed.hasMore} onMore={feed.reload} notice={feed.notice} seo={SEO} classicHref="/community?view=classic" />;
}
