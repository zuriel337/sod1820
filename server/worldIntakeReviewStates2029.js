import { createHash } from "node:crypto";
import evidence from "./worldIntakeReviewStates2029.json" with { type: "json" };

// Only anonymous, currently admitted source IDs can acquire a historical label.
export async function readPublicSourceStages(client, contributorId) {
  const stages = {};
  let after;
  for (;;) {
    let query = client.from("channel_updates").select("id,status,expires_at,contributor_id").eq("contributor_id", contributorId)
      .eq("status", "live").or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("id").limit(500);
    if (after) query = query.gt("id", after);
    const { data, error } = await query;
    if (error) throw error;
    if (!data.length) return stages;
    for (const { id, contributor_id, status, expires_at } of data) {
      if (contributor_id !== contributorId || status !== "live" || (expires_at != null && !(Date.parse(expires_at) > Date.now()))) continue;
      const key = createHash("sha256").update(id).digest("hex");
      if (Object.hasOwn(evidence, key)) stages[id] = evidence[key];
    }
    const last = data.at(-1).id;
    if (!last || (after && last <= after)) throw new Error("invalid_source_cursor");
    after = last;
  }
}
