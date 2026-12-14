// 📤 wa-system-outbox — thin Green API transport adapter over the EXISTING public.bot_outbox (G3 V5).
// Deploy with verify_jwt=false: the cron call carries no secret by design. This is safe because the endpoint
// can only advance rows that DB code already governed (RPC-inserted, bot system|link-code); the claim RPC is
// atomic (FOR UPDATE SKIP LOCKED), batch-capped, backed off and expiring, so repeated/hostile calls cannot
// flood, or create/alter content. Duplicate sends are prevented by the atomic claim plus fail-closed outcomes:
// only an explicit 429 is retried; timeout/transport/5xx/no-status are marked failed (provider acceptance unknown). Response never contains chat, text, image, OTP or token.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { runPersonalDigest, summaryText, centerUrl } from "../_shared/personalDigest.ts";
import { waAdmin } from "../_shared/waGreen.ts";
import { handle,classify } from "./core.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
Deno.serve(req=>{
  if(new URL(req.url).searchParams.get("personal")!=="1")return handle(req,sb);
  const key=Deno.env.get("FB_ADMIN_KEY");
  if(req.method!=="POST" || !key || req.headers.get("x-fb-admin-key")!==key)return Response.json({error:"forbidden"},{status:403});
  return runPersonalDigest(sb,"whatsapp",false,async({phone,groups})=>{
    const result=await waAdmin(sb,"sendMessage",{chatId:phone+"@c.us",message:summaryText(groups)+"\n"+centerUrl},"POST",{noTranscript:true});
    if(result.http_status===429)return "throttled";
    if(classify(result)==="sent")return "accepted";
    return "uncertain";
  });
});
