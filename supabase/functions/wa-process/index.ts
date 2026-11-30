// 📿 wa-process — מנוע העיבוד-העמוק לבוט הוואטסאפ. pg_cron קורא לכאן פעם בדקה.
// לוקח ממתינים מ-wa_deep_queue → מחשב בכל השיטות → מוצא התכנסויות (אותה שיטה + חוצה-שיטות)
// → שולח תשובה עמוקה מצוטטת → מוסיף למאגר → מסמן done. הכל מאומת במנוע.
// G0: internal invocation uses existing FB_ADMIN_KEY header; no static/query credential in source.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { waAdmin as waGreen } from "../_shared/waGreen.ts";
import { loadTzviAutomationPolicy } from "../_shared/waWriterIdentity.js";

const ADMIN_KEY = (Deno.env.get("FB_ADMIN_KEY") || "").trim();
const SIGN = "🔯 רזיאל · מאומת במנוע · sod1820";
const SENSITIVE = /(נדקר|נרצח|נהרג|הרוג|רצח|פיגוע|טרור|מוות|נפטר|אסון|שריפ|דקיר|מת\b)/;
const sb = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
const clean = (s: string) => (s || "").replace(/[֑-ׇ]/g, "").replace(/[^א-ת\s]/g, " ").replace(/\s+/g, " ").trim();
function extractPhrases(t: string): string[] {
  const parts = (t || "").split(/[\n,;=·|•\-–—:()"'".!?׃־]+/);
  const out: string[] = [];
  for (const raw of parts) {
    const c = clean(raw); if (!c) continue;
    const w = c.split(" ").filter(Boolean);
    if (c.length >= 2 && c.length <= 40 && w.length >= 1 && w.length <= 6) out.push(c);
  }
  return [...new Set(out)].slice(0, 15);
}

const META_RE = /(גימטרי|בגימ|כלומר|וכדומה|השאלה|שמצאתי|נכתב|סרטון|אנגלית|תודה|הביאה חידוש|מופיע ב|יקר שלי|יפה שאתה|רואים את|לפני עשור)/;
const FILLER = new Set(["וגם", "וכו", "וכדומה", "כלומר", "נכון", "לגבי", "אבל"]);
const NOISE = new Set(["חח", "חחח", "חחחח", "ההה", "לול", "אמ", "מם", "בה", "הה"]);
function isQualityPhrase(p: string): boolean {
  const c = clean(p);
  if (!c) return false;
  const words = c.split(" ").filter(Boolean);
  const bare = c.replace(/\s+/g, "");
  if (bare.length < 2) return false;
  if (words.length > 4) return false;
  if (NOISE.has(bare) || words.some((w) => NOISE.has(w))) return false;
  if (META_RE.test(c)) return false;
  if (FILLER.has(words[0]) || words.some((w) => w === "וגם")) return false;
  return true;
}

function extractLatinPairs(t: string): { he: string; en: string }[] {
  const pairs: { he: string; en: string }[] = [];
  for (const line of (t || "").split(/\n+/)) {
    const eq = line.split("=");
    if (eq.length !== 2) continue;
    const [a, b] = eq;
    const heA = clean(a), heB = clean(b);
    const enA = (a.match(/[A-Za-z][A-Za-z' ]*[A-Za-z]|[A-Za-z]/g) || []).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2);
    const enB = (b.match(/[A-Za-z][A-Za-z' ]*[A-Za-z]|[A-Za-z]/g) || []).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2);
    let he = "", en = "";
    if (heA && !heB && enB.length === 1 && !enA.length) { he = heA; en = enB[0]; }
    else if (heB && !heA && enA.length === 1 && !enB.length) { he = heB; en = enA[0]; }
    else continue;
    const w = he.split(" ").filter(Boolean);
    if (w.length < 1 || w.length > 4) continue;
    pairs.push({ he, en });
  }
  return pairs;
}

async function calc(fn: string, phrase: string) {
  const usesPhrase = fn === "fn_ragil" || fn === "fn_misratar" || fn === "fn_albam";
  const { data, error } = await sb.rpc(fn, usesPhrase ? { phrase } : { p: phrase });
  return error ? 0 : (Number(data) || 0);
}

Deno.serve(async (req) => {
  if (!ADMIN_KEY) return new Response("not configured", { status: 503 });
  if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return new Response("forbidden", { status: 403 });
  const { data: rows } = await sb.from("wa_deep_queue").select("*").eq("status", "pending").order("created_at").limit(6);
  if (!rows?.length) return new Response(JSON.stringify({ processed: 0 }), { headers: { "Content-Type": "application/json" } });
  const holdForManual = await loadTzviAutomationPolicy(sb);
  const { data: vips } = await sb.from("wa_vip_senders").select("sender,name_match").eq("active", true);
  const isVipSender = (sender: string, name: string) => (vips || []).some((v: { sender?: string; name_match?: string }) =>
    (v.sender && (sender || "").startsWith(v.sender)) || (v.name_match && (name || "").includes(v.name_match)));
  let done = 0;
  for (const row of (rows || [])) {
    // Move an identified row out of the next automatic batch while keeping its payload.
    if ([row.sender, row.sender_name].some(credit => holdForManual({ credit }, { failClosed: false }))) {
      await sb.from("wa_deep_queue").update({ status: "manual_review" }).eq("id", row.id).eq("status", "pending");
      continue;
    }
    if (holdForManual({ credit: row.sender })) return new Response("writer identity unavailable", { status: 503 });
    try {
      const phrase = row.phrase as string;
      const ragil = await calc("fn_ragil", phrase);
      if (ragil <= 0) { await sb.from("wa_deep_queue").update({ status: "error", processed_at: new Date().toISOString() }).eq("id", row.id); continue; }
      const [siduri, atbash, gadol, kadmi] = await Promise.all([
        calc("fn_siduri", phrase), calc("fn_atbash", phrase), calc("fn_gadol", phrase), calc("fn_kadmi", phrase),
      ]);
      const methods = [
        { label: "רגיל", val: ragil, cross: false },
        { label: "סידורי", val: siduri, cross: true },
        { label: "אתבש", val: atbash, cross: true },
        { label: "גדול", val: gadol, cross: true },
        { label: "קדמי", val: kadmi, cross: true },
      ];
      const vals = [...new Set(methods.map((m) => m.val).filter((v) => v > 0))];
      const { data: hits } = await sb.from("gematria_words").select("phrase,ragil").in("ragil", vals).eq("is_verified", true).eq("is_published", true).limit(120);
      const self = clean(phrase);
      const byVal = new Map<number, string[]>();
      for (const h of (hits || [])) {
        const p = (h as { phrase: string }).phrase || ""; const v = (h as { ragil: number }).ragil;
        if (!p || SENSITIVE.test(p) || clean(p) === self) continue;
        const arr = byVal.get(v) || []; if (arr.length < 4 && !arr.some((x) => clean(x) === clean(p))) { arr.push(p); byVal.set(v, arr); }
      }
      const strong = byVal.get(ragil) || [];
      const strongLine = strong.length ? `\n📊 *רגיל ${ragil}* = ${strong.map((p) => `*${p}*`).join(" = ")}` : `\n📊 רגיל = ${ragil}`;
      const crossLines: string[] = [];
      for (const m of methods.filter((x) => x.cross)) {
        const arr = byVal.get(m.val);
        if (arr && arr.length) crossLines.push(`🔀 ב*${m.label}* = ${m.val} → ברגיל: ${arr.slice(0, 3).map((p) => `*${p}*`).join(" · ")}`);
      }
      const cross = crossLines.length ? "\n" + crossLines.join("\n") : "";
      const msg = `📿 העמקה על *${phrase}*${strongLine}${cross}\n\n*עובדה:* הכל חושב במנוע. *רמז:* פרשנות משלימה, לא עובדה.\n${SIGN}`;

      await waGreen(sb, "sendMessage", { chatId: row.chat_id, message: msg, quotedMessageId: row.msg_id }, "POST");

      const vip = isVipSender(row.sender as string, row.sender_name as string);
      const who = row.sender_name ? String(row.sender_name) : null;
      if (vip) {
        const phrases = extractPhrases((row.raw_text as string) || phrase).filter(isQualityPhrase);
        if (isQualityPhrase(phrase) && !phrases.includes(phrase)) phrases.unshift(phrase);
        for (const p of phrases.slice(0, 15)) { try { await sb.rpc("wa_add_vip_word", { p_phrase: p, p_vip: who, p_note: who ? "מאת " + who : null }); } catch { /* noop */ } }
        try { await sb.from("wa_vip_inbox").update({ phrases }).eq("msg_id", row.msg_id); } catch { /* noop */ }
      } else if (isQualityPhrase(phrase)) {
        await sb.rpc("wa_add_word", { p_phrase: phrase, p_source: "wa-deep", p_note: who ? "מאת " + who : null });
      }

      for (const { he, en } of extractLatinPairs((row.raw_text as string) || phrase)) {
        try { await sb.rpc("add_word_alias", { p_phrase: he, p_alias: en, p_lang: "en", p_type: "english", p_source: "wa-vip", p_method: "transliteration", p_confidence: 0.9, p_verified: false }); } catch { /* noop */ }
      }

      if (strong.length >= 1 && vip) {
        const chText = `🔯 *${phrase}* = *${ragil}* = ${strong.map((p) => `*${p}*`).join(" = ")}`;
        const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
        const { data: exist } = await sb.from("channel_updates").select("id")
          .eq("channel", "torat-haremez").eq("text", chText).gte("created_at", weekAgo).maybeSingle();
        if (!exist) {
          await sb.from("channel_updates").insert({
            channel: "torat-haremez", text: chText, source: "wa-vip",
            credit: row.sender_name ? String(row.sender_name) : null,
            link_url: `/number/${ragil}`, priority: 90,
          });
        }
      }

      await sb.from("wa_deep_queue").update({ status: "done", processed_at: new Date().toISOString() }).eq("id", row.id);
      done++;
    } catch {
      await sb.from("wa_deep_queue").update({ status: "error", processed_at: new Date().toISOString() }).eq("id", row.id);
    }
  }
  return new Response(JSON.stringify({ processed: done }), { headers: { "Content-Type": "application/json" } });
});
