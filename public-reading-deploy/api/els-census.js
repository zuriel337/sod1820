import { gunzipSync } from "node:zlib";
import { SUPABASE_ANON, SUPABASE_URL } from "../../src/lib/supabase.js";
import { ELS_CENSUS_PREVIEW_BRANCH } from "../review-admission.js";
import { publicReadingAdminApi } from "../read-only-api.js";
import { allowedCensusQuery, createElsCensusHandler } from "../../server/elsCensusApi.js";

function loadPreviewArchive() {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== ELS_CENSUS_PREVIEW_BRANCH) return null;
  const encoded = process.env.SOD_ELS_CENSUS_HISTORY_ARCHIVE;
  if (!encoded || encoded.length > 60000) return null;
  return JSON.parse(gunzipSync(Buffer.from(encoded, "base64"), { maxOutputLength: 4 * 1024 * 1024 }).toString("utf8"));
}

export const config = { maxDuration: 30 };

export default publicReadingAdminApi(createElsCensusHandler({
  database: SUPABASE_URL, apiKey: SUPABASE_ANON, loadArchive: loadPreviewArchive,
}), { allowQuery: allowedCensusQuery });
