import { SUPABASE_ANON, SUPABASE_URL } from "../../src/lib/supabase.js";
import { publicReadingAdminApi } from "../read-only-api.js";
import { allowedCensusQuery, createElsCensusHandler } from "../../server/elsCensusApi.js";

export const config = { maxDuration: 30 };

export default publicReadingAdminApi(createElsCensusHandler({
  database: SUPABASE_URL, apiKey: SUPABASE_ANON,
}), { allowQuery: allowedCensusQuery });
