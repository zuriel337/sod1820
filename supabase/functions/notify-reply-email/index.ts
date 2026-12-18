import { runPersonalDigest } from "../_shared/personalDigest.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { reserveMailSlot } from "../_shared/mailBudget337.js";
import { wrapRoyalMail } from "../_shared/royalMail.js";

const center = "https://sod1820.co.il/2029/me/notifications";
const names: Record<string, string> = {
  candidate_decided: "ממצאים חדשים במעקב",
  knowledge_updated: "עדכוני מחקר",
  reply: "תגובות",
  code_new: "צפנים",
  writer_post: "עדכונים מכותבים",
  post_new: "פוסטים",
  reality_new: "עדכוני מציאות ומספרים",
  topic_update: "נושאים במעקב",
  or_geula_new: "אור הגאולה",
};
export function digestHtml(groups: Record<string, number>) {
  const rows = Object.entries(names)
    .filter(([kind]) => groups[kind] > 0)
    .map(([kind, label]) => `<p>${label} · <b>${Number(groups[kind])}</b></p>`)
    .join("");
  const content = `<h1 style="color:#162b4b;font-size:23px">העדכונים האישיים שלך</h1>${rows}<p><a style="color:#12636c" href="${center}">למרכז העדכונים שלי</a></p>`;
  return wrapRoyalMail(
    content,
    center,
    "",
    "קיבלת את הסיכום בעקבות בחירתך בעדכונים במייל.",
    "ניהול מעקבים וביטול מייל אישי",
  );
}
Deno.serve(async (req) => {
  const key = Deno.env.get("FB_ADMIN_KEY");
  if (!key || req.headers.get("x-fb-admin-key") !== key)
    return Response.json({ error: "forbidden" }, { status: 403 });
  if (req.method !== "POST")
    return Response.json({ error: "method" }, { status: 405 });
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  // pg_cron already authenticates this endpoint. Forward only an approved campaign key
  // through the JWT-protected newsletter gateway; the downstream handler loads its own content.
  if (new URL(req.url).searchParams.get("newsletter") === "1") {
    const { campaign_key } = await req.json().catch(() => ({}));
    if (!/^[A-Za-z0-9][A-Za-z0-9.-]{5,63}$/.test(campaign_key || ""))
      return Response.json({ error: "campaign_key" }, { status: 400 });
    const jwt = Deno.env.get("SUPABASE_ANON_KEY");
    if (!jwt)
      return Response.json({ error: "gateway_unavailable" }, { status: 503 });
    return fetch(
      Deno.env.get("SUPABASE_URL") + "/functions/v1/send-newsletter",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + jwt,
          "x-fb-admin-key": key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "resume_approved", campaign_key }),
      },
    );
  }
  const channel=new URL(req.url).searchParams.get("channel");
  if(channel==="push" || channel==="whatsapp"){
    const jwt=Deno.env.get("SUPABASE_ANON_KEY");
    if(!jwt)return Response.json({error:"gateway_unavailable"},{status:503});
    const path=channel==="push"?"send-push":"wa-system-outbox";
    return fetch(Deno.env.get("SUPABASE_URL")+"/functions/v1/"+path+"?personal=1",{
      method:"POST",headers:{Authorization:"Bearer "+jwt,"x-fb-admin-key":key,"Content-Type":"application/json"},
      body:"{}"});
  }
  const resend = Deno.env.get("RESEND_API_KEY");
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  if (!dry && !resend)
    return Response.json({ error: "not_configured" }, { status: 503 });
  return runPersonalDigest(db,"email",dry,async (ready,batch)=>{
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: "Bearer " + resend,
            "Content-Type": "application/json",
            "Idempotency-Key": "follow-" + batch,
          },
          body: JSON.stringify({
            from:
              Deno.env.get("NOTIFY_FROM") ||
              Deno.env.get("NEWSLETTER_FROM") ||
              "סוד 1820 <news@sod1820.co.il>",
            to: ready.email,
            subject: "העדכונים האישיים שלך · סוד 1820",
            html: digestHtml(ready.groups),
          }),
        });
        if (r.ok && (await r.json())?.id) return "accepted";
        else if (r.status === 429) return "throttled";
        else if (
          r.status >= 400 &&
          r.status < 500 &&
          ![408, 409].includes(r.status)
        )
          return "rejected";
      return "uncertain";
    },()=>reserveMailSlot(db,"personal",resend));
});
