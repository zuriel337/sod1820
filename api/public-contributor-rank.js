import { getPublicResearchClient } from "../src/lib/research/researchViewMode.js";
import { publicContributorRank, validContributorKey } from "../src/components/contributor2029/contributorRank2029Model.js";

// Visibility and account binding are enforced inside the projected RPC.
export async function readPublicContributorRank(key, { client = getPublicResearchClient() } = {}) {
  if (!validContributorKey(key)) return { state: "not_found" };
  const { data, error } = await client.rpc("writer_rank_public_337", { p_key: key });
  return error ? { state: "unavailable" } : publicContributorRank(data);
}

export function contributorRankHandler({ reader = readPublicContributorRank } = {}) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res.status(405).json({ state: "unavailable" });
    }
    const key = req.query?.slug ?? new URL(req.url || "/", "https://local.invalid").searchParams.get("slug");
    if (!validContributorKey(key)) return res.status(404).json({ state: "not_found" });
    try {
      const rank = publicContributorRank(await reader(key));
      return res.status(rank.state === "not_found" ? 404 : rank.state === "unavailable" ? 503 : 200).json(rank);
    } catch { return res.status(503).json({ state: "unavailable" }); }
  };
}

export default contributorRankHandler();
