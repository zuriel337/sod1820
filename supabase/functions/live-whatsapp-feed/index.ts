// live-whatsapp-feed — DISABLED (ZURIEL, 26.12.2026). It served the retired Legacy bottom bar; 2029 never calls it.
// The endpoint answers 410 to every request and reads nothing: no database client, no secret, no message text.
// The previous source is in git (main 7c60fddc8, deployed version 4). Do not restore it as it was: it read with the
// service role and no status filter. Ingestion, mail, community and research readers are separate and unchanged.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: HEADERS });
  return new Response(JSON.stringify({ error: "gone" }), { status: 410, headers: HEADERS });
});
