// owner-approval-bridge — in-chat owner approvals (ZURIEL 337, 6.12.2026). Thin transport over
// supabase/functions/_shared/ownerApprovalBridge.js. Keys come from Edge Function Secrets only.
// verify_jwt=false is intentional: authentication is the bearer key (proposer / approver), checked in constant time.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { handleOwnerApproval } from "../_shared/ownerApprovalBridge.js";

const sb = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
const env = () => ({
  enabled: (Deno.env.get("OWNER_APPROVAL_ENABLED") || "").trim(),
  proposerKey: (Deno.env.get("OWNER_APPROVAL_PROPOSER_KEY") || "").trim(),
  approverKey: (Deno.env.get("OWNER_APPROVAL_APPROVER_KEY") || "").trim(),
  signingSecret: (Deno.env.get("OWNER_APPROVAL_SIGNING_SECRET") || "").trim(),
});
const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

Deno.serve(async (req: Request) => {
  let body: any = null;
  if (req.method === "POST") { try { body = await req.json(); } catch { return new Response(JSON.stringify({ ok: false, error: "bad_json" }), { status: 400, headers: H }); } }
  const out = await handleOwnerApproval({
    method: req.method, body, headers: req.headers, env: env(),
    rpc: async (name: string, args: any) => { const r = await sb.rpc(name, args); return { data: r.data, error: r.error }; },
  });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: H });
});
