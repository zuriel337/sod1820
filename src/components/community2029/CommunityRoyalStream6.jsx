// Royal Community — the live royal stream (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224): /community?view=stream. The front of the review tour 6, over the live readers.
// It lives next to the classic chat and never replaces it: search, likes, member pages, attachments and links to a single message stay in the classic chat, one touch away.
// The rooms of the review (the researchers' square, depth, the week clock) rest on frozen data: in the owner-review build only, loaded on demand and marked «נתוני הדגמה» until package 20A
// connects them; in every other build they are compiled out.
import React from "react";
import Front6 from "./RoyalT6Front2029.jsx";
import { useLiveStream6 } from "./RoyalT6Live2029.jsx";
import WaitingLine from "../WaitingLine.jsx";

const REVIEW = import.meta.env.VITE_ROYAL_HERE_REVIEW === "owner-only";
const ReviewRooms = REVIEW ? React.lazy(() => import("./RoyalT6ReviewRooms2029.jsx")) : null;
const ReviewClock = REVIEW ? React.lazy(() => import("./RoyalT6ReviewRooms2029.jsx").then(m => ({ default: m.ReviewClock }))) : null;
const rooms = REVIEW ? (room, ctx) => <React.Suspense fallback={<WaitingLine className="t6-loading">טוענים…</WaitingLine>}><ReviewRooms room={room} ctx={ctx} /></React.Suspense> : null;
const clock = REVIEW ? <React.Suspense fallback={null}><ReviewClock /></React.Suspense> : null;

const SEO = Object.freeze({ title: "הקהילה — זרם השיחות", description: "שיחות הקהילה, המכתבים של החוקרים והודעות הקבוצות, כשהן נכנסות.", path: "/community", noindex: true });

export default function CommunityRoyalStream6() {
  const feed = useLiveStream6(true);
  return <Front6 live messages={feed.messages} status={feed.status} hasMore={feed.hasMore} onMore={feed.reload} notice={feed.notice} seo={SEO} classic
    onThread={feed.completeThread} threadState={feed.threadState} rooms={rooms} asideExtra={clock} />;
}
