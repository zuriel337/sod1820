// A projection of the /stats readers. No feed/page counts, visitor state or event collection.
import baseline from "./communityPublicStats2029.json" with { type: "json" };
import { pulseUsable } from "../researchPulse2029.js";
import { discoveryTotals, discoveryWorldActivity } from "../research/discoveryCenter2029.js";

export const communityBaseline = Object.freeze(baseline);
const whole = n => Number.isSafeInteger(n) && n >= 0 ? n : null;

// The timestamp has microsecond precision. Do not round it with Date.parse.
export function communityLifetime(stats, previous = null) {
  const proof = stats?.community_publications;
  const increment = whole(proof?.first_publications);
  if (proof?.version !== 1 || proof.source !== baseline.source || proof.after !== baseline.countedAt
    || increment == null || !Number.isSafeInteger(baseline.messages + increment)) return previous;
  return Math.max(previous ?? baseline.messages, baseline.messages + increment);
}

export function communityMetrics({ week, stats, feed }) {
  const measured = pulseUsable(week) && week.hours === 168 && week.state === "measured";
  const sections = measured && Array.isArray(week.sections)
    ? week.sections.filter(item => item?.section === "community") : [];
  const views = sections.length === 1 ? whole(sections[0].views) : null;
  // The server owns classification and privacy floors. Never derive visits from sessions.
  const floor = whole(week?.threshold?.events);
  const totals = Object.fromEntries(discoveryTotals(stats).map(item => [item.key, item.value]));
  const total = (key, raw) => whole(raw) === null ? null : raw === 0 ? 0 : whole(totals[key]);
  const activity = discoveryWorldActivity(feed?.world_activity)?.periods?.week;
  return {
    views: views !== null && floor > 0 && views >= floor ? views : null,
    added: measured ? whole(week.added?.community_messages) : null,
    writers: total("writers", stats?.writers_with_public_material), ciphers: total("ciphers", stats?.ciphers_public),
    research: total("research", stats?.research_public), replies: total("replies", stats?.replies),
    discoveries: whole(activity?.discovery), attachments: whole(activity?.attachment),
  };
}

/** Every community message since the snapshot. PGRST202 (the function is not in the database yet) or any other failure: null, and the snapshot stays. */
export async function readNewMessageCount(client) {
  const { data, error } = await client.rpc("community_new_message_count_v1");
  const count = Number(data);
  return !error && data != null ? whole(count) : null;
}
