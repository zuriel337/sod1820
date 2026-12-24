// Royal Community — acceptance tour, version 6 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// The same front as the live stream (RoyalT6Front2029), over the frozen rows of the public readers, with the review rooms (RoyalT6ReviewRooms2029) and the findings line.
// URL: /community?view=tour6[&mode=stream|chat][&room=front|square|depth|researcher][&site=0][&who=<name>][&thread=<id>][&n=<more>][&num=<number>][&r=<slug>]
import React, { useMemo } from "react";
import { tourEntries } from "../../lib/community/communityRoyalTour2029.js";
import { normalizeCommunityRow } from "../../lib/community/communityArchive.js";
import streamSnapshot from "../../lib/community/communityStreamSnapshot2029.json" with { type: "json" };
import { admitMail, admitChat, fromEntry } from "../../lib/community/communityRoyalTour6.js";
import gematriaSample from "../../lib/community/communityRoyalTour6GematriaSample.json" with { type: "json" };
import { gematriaMessages } from "../../lib/community/communityRoyalTour6Gematria.js";
import Front6 from "./RoyalT6Front2029.jsx";
import { FindingLine6, numbersOfUnit } from "./RoyalT6FindingLine2029.jsx";
import ReviewRooms, { ReviewClock } from "./RoyalT6ReviewRooms2029.jsx";

const FINDINGS = Object.freeze({ numbersOf: numbersOfUnit, Line: FindingLine6 });
const SEO = Object.freeze({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour6", noindex: true });
const rooms = (room, ctx) => <ReviewRooms room={room} ctx={ctx} />;

// The stream: real mail (every row admitted one by one), real community messages with their replies, and the public sources of the "now" window.
// The hand-entered sample rows of the first tour (gm-, cm-, ml-) are not part of it.
function useStream() {
  return useMemo(() => {
    const mail = streamSnapshot.mail.map(admitMail);
    const chat = [...streamSnapshot.chat, ...streamSnapshot.chatReplies].map(r => admitChat(r, normalizeCommunityRow));
    const now = tourEntries().filter(e => !/^(ml|gm|cm)-/.test(e.id) && e.source !== "mail").map(fromEntry);
    // Gematria members added to the library (published rows of the public reader, frozen here for review).
    return [...mail, ...chat, ...now, ...gematriaMessages(gematriaSample)].filter(Boolean);
  }, []);
}

export default function CommunityRoyalTour6() {
  return <Front6 messages={useStream()} rooms={rooms} asideExtra={<ReviewClock />} findings={FINDINGS} seo={SEO} />;
}
