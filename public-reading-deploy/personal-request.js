// Narrow transport for the EXISTING account, research-state and notebook APIs.
// The canonical Auth server and each endpoint's ownership checks remain authoritative.
// NOTE: the emitted worker is built from readingPersonalResponse.toString(): everything this function uses must be INSIDE it.
export async function readingPersonalResponse(req, { apiKey, clientOrigin, fetchImpl = fetch, verify } = {}) {
  // The unread mark on the profile picture (src/lib/notifications.js PERSONAL_ATTENTION_KINDS): ONE exact filter, never an arbitrary list.
  const PERSONAL_ATTENTION_KIND_FILTER = "in.(post_new,or_geula_new,reply,new_follower,contribution_approved,matrix_approved,chiddush_approved)";
  // Reading a conversation reads ITS saved DM notification: kind=dm and that conversation's exact link, nothing else.
  const DM_NOTIFICATION_LINK = /^eq\.\/me\?tab=messages&dm=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const u = new URL(req.url), db = "https://linswmnnkjxvweumprav.supabase.co";
  const table = u.origin === db ? /^\/rest\/v1\/(users|profiles|user_notes|research_items|user_research|notification_prefs|user_notifications|wa_account_links)$/.exec(u.pathname)?.[1] : null;
  const rpc = u.origin === db ? /^\/rest\/v1\/rpc\/(research_state_snapshot_v1|research_state_apply_ops_v1|update_my_page_config|dm_inbox|dm_thread|dm_send|watch_toggle|replies_to_me|notification_channel_state_v1|notification_channel_set_v1|notification_channel_sending_v1|request_wa_link_code|verify_wa_link_code|push_subscription_upsert_v1|push_subscription_delete_v1)$/.exec(u.pathname)?.[1] : null;
  const selfApi = u.origin === clientOrigin && u.pathname === "/api/contributor-self";
  const avatar = u.origin === db && /^\/storage\/v1\/object\/gallery\/avatars\//.test(u.pathname);
  if (!table && !rpc && !selfApi && !avatar || table === "users" && ["GET","HEAD"].includes(req.method)) return null;
  const denied = () => new Response(JSON.stringify({ error: "personal_operation_denied" }), { status: 403, headers: { "Content-Type":"application/json", "Cache-Control":"no-store" } });
  if (table && !["GET","HEAD"].includes(req.method) && !["users","user_notes","user_notifications","notification_prefs"].includes(table)) return denied();
  try {
    if (req.signal.aborted || !apiKey || typeof verify !== "function") return denied();
    const token = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("Authorization") || "")?.[1];
    const watch = rpc === "watch_toggle" ? await req.clone().text() : null;
    if (watch?.length > 65536) return denied();
    const watchBody = watch === null ? null : JSON.parse(watch);
    const registeredOnly = watchBody?.p_source === "story_or_geula_2029" ||
      ["notification_channel_set_v1","push_subscription_upsert_v1","request_wa_link_code","verify_wa_link_code"].includes(rpc);
    const uid = await verify({ token, apiKey, signal:req.signal, fetchImpl, registeredOnly });
    if (!uid || req.signal.aborted) return denied();
    const keys = (x, allowed) => x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every(k => allowed.includes(k));
    const query = allowed => [...u.searchParams.keys()].every(k => allowed.includes(k)) && [...u.searchParams.keys()].every(k => u.searchParams.getAll(k).length === 1);
    const owner = table === "users" ? "id" : "user_id";
    const owned = () => u.searchParams.getAll(owner).length === 1 && u.searchParams.get(owner) === "eq." + uid;
    const forward = () => req.signal.aborted ? denied() : fetchImpl(new Request(req, { cache:"no-store", credentials:selfApi ? "same-origin" : "omit", redirect:"error" }));
    if (avatar) {
      if (req.method !== "POST" || u.search || req.headers.get("x-upsert") === "true") return denied();
      const path = u.pathname.slice("/storage/v1/object/gallery/avatars/".length);
      if (!new RegExp("^"+uid+"-[0-9]{10,17}\\.(?:jpe?g|png|webp|gif|avif)$", "i").test(path)) return denied();
      const body = await req.clone().formData(), file = body.get("");
      if (!file || typeof file.size !== "number" || file.size > 5*1024*1024 || !/^image\/(?:jpeg|png|webp|gif|avif)$/.test(file.type)) return denied();
      return forward();
    }
    if (["GET","HEAD"].includes(req.method)) {
      if (selfApi) return forward(); // Existing handler independently validates caller and inbox ownership.
      if (rpc) return denied(); // Owned RPCs use their exact JSON contracts below.
      if (table === "wa_account_links") {
        if (!owned() || !query(["user_id","select","verified_at","limit"])
          || u.searchParams.get("select") !== "verified_at" || u.searchParams.get("verified_at") !== "not.is.null"
          || u.searchParams.get("limit") !== "1") return denied();
        return forward();
      }
      if (!owned() || !query([owner,"select","limit","offset","order","read_at","id",...(table === "user_notifications" ? ["kind"] : [])])
        || u.searchParams.has("kind") && !["eq.reply", PERSONAL_ATTENTION_KIND_FILTER].includes(u.searchParams.get("kind"))) return denied();
      return forward();
    }
    const raw = watch ?? await req.clone().text();
    if (raw.length > 65536) return denied();
    const parsed = watch === null ? JSON.parse(raw) : watchBody, body = Array.isArray(parsed) && parsed.length === 1 ? parsed[0] : parsed;
    if (selfApi) return req.method === "POST" && keys(body,["action","ack","publish","url","name","bio","enabled"])
      && ["create","avatar","portrait"].includes(body.action) && body.ack === true ? forward() : denied();
    if (table === "users") {
      if (req.method !== "PATCH" || !owned() || !query(["id","select"]) || !keys(body,["display_name","username","avatar_url"]) || !Object.keys(body).length) return denied();
      if (Object.values(body).some(x => x !== null && (typeof x !== "string" || x.length > 2048))) return denied();
      if (body.avatar_url && !/^https?:\/\//i.test(body.avatar_url)) return denied();
      return forward();
    }
    if(table==="notification_prefs") return req.method==="PATCH" && owned() && query(["user_id","select"]) && u.searchParams.get("select")==="intensity" && keys(body,["intensity"]) && ["low","normal","high"].includes(body.intensity) ? forward() : denied();
    if (table === "user_notes") {
      if (req.method !== "POST" || !query(["on_conflict","select","columns"]) || u.searchParams.get("on_conflict") !== "user_id"
        || !keys(body,["user_id","content","updated_at"]) || body.user_id !== uid || typeof body.content !== "string" || body.content.length > 30000
        || typeof body.updated_at !== "string" || !Number.isFinite(Date.parse(body.updated_at))) return denied();
      if (u.searchParams.has("columns") && u.searchParams.get("columns").replaceAll('"', '').split(',').sort().join(',') !== 'content,updated_at,user_id') return denied();
      return forward();
    }
    if (table === "user_notifications") return req.method === "PATCH" && owned()
      && query(["user_id","id","read_at","select","kind","link"]) && u.searchParams.get("read_at") === "is.null"
      && (!u.searchParams.has("kind") && !u.searchParams.has("link") || u.searchParams.get("kind") === "eq.dm" && DM_NOTIFICATION_LINK.test(u.searchParams.get("link") || ""))
      && keys(body,["read_at"]) && typeof body.read_at === "string" && Number.isFinite(Date.parse(body.read_at)) ? forward() : denied();
    if (req.method !== "POST" || !rpc || u.search) return denied();
    // Existing Follow removal, plus the explicit verified-account Community
    // thread contract. Entering an account still starts no Follow or channel.
    if (rpc === "watch_toggle") return keys(body,["p_topic","p_source","p_on","p_visitor"])
      && typeof body.p_topic === "string" && body.p_topic.trim().length > 0 && body.p_topic.length <= 500
      && body.p_visitor === null && (body.p_source === "center" && body.p_on === false
        || registeredOnly && !Array.isArray(parsed) && body.p_topic === "channel:or-geula" && typeof body.p_on === "boolean"
        || body.p_source === "community_thread" && typeof body.p_on === "boolean"
          && /^thread:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.p_topic)
        || typeof body.p_on === "boolean" && body.p_topic === body.p_topic.trim()
          && !/[\x00-\x1f\x7f]/.test(body.p_topic)
          && (body.p_source === "post_follow_panel_2029" && /^(?:(?:cat|author):\S.{0,119}|series:(?=.{1,120}$)[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(body.p_topic)
            || body.p_source === "writer-2029" && /^author:\S.{0,119}$/.test(body.p_topic))
        // Home follows (ZURIEL 18.11.2026): the reality-stream follow and the series bells for a member's own account.
        || ["home_reality_stream_2029", "gallery_catalog_2029", "gallery_reading_2029", "home_series_2029"].includes(body.p_source)
          && typeof body.p_on === "boolean" && (body.p_topic === "stream:reality" || /^series:[^\s:]{1,80}$/.test(body.p_topic))) ? forward() : denied();
    const uuid = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    if (rpc === "replies_to_me") return keys(body,["p_limit","p_before"]) && Number.isInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 100
      && (body.p_before === null || typeof body.p_before === "string" && body.p_before.length <= 64 && Number.isFinite(Date.parse(body.p_before))) ? forward() : denied();
    if (rpc === "dm_inbox") return keys(body,[]) ? forward() : denied();
    if (rpc === "dm_thread") return keys(body,["p_with","p_limit"]) && uuid(body.p_with) && (body.p_limit == null || Number.isInteger(body.p_limit) && body.p_limit >= 1 && body.p_limit <= 200) ? forward() : denied();
    if (rpc === "dm_send") return keys(body,["p_to","p_body"]) && uuid(body.p_to) && body.p_to !== uid && typeof body.p_body === "string" && body.p_body.trim().length > 0 && body.p_body.length <= 4000 ? forward() : denied();
    // PA2 (ZURIEL 2.12.2026): explicit, revocable channel consent. The caller is the JWT's user (server side auth.uid()); the body can name only a channel,
    // a boolean and the one source. No user id, address, number or free text is accepted here, so nothing can be set for another account.
    if(rpc==="request_wa_link_code" || rpc==="verify_wa_link_code") return keys(body,rpc==="request_wa_link_code"?["p_phone"]:["p_phone","p_code"]) && /^\+?[0-9]{8,15}$/.test(body.p_phone || "") && (rpc==="request_wa_link_code" || /^[0-9]{6}$/.test(body.p_code || "")) ? forward() : denied();
    if(rpc==="push_subscription_upsert_v1" || rpc==="push_subscription_delete_v1") {
      if(typeof body.p_endpoint!=="string" || body.p_endpoint.length>4096 || !body.p_endpoint.startsWith("https://")) return denied();
      if(rpc==="push_subscription_delete_v1")return keys(body,["p_endpoint"]) ? forward() : denied();
      return keys(body,["p_endpoint","p_p256dh","p_auth","p_topics","p_user_agent","p_visitor"]) && body.p_visitor===null &&
       Array.isArray(body.p_topics) && body.p_topics.length===1 && body.p_topics[0]==="personal-digest" && /^[A-Za-z0-9_=-]{80,100}$/.test(body.p_p256dh || "") &&
       /^[A-Za-z0-9_=-]{18,30}$/.test(body.p_auth || "") && typeof body.p_user_agent==="string" && body.p_user_agent.length<=1024 ? forward() : denied();
    }
    if (rpc === "notification_channel_state_v1") return keys(body,[]) ? forward() : denied();
    if (rpc === "notification_channel_sending_v1") return keys(body,[]) ? forward() : denied();   // C2 v2: what the server would send now, per channel, for the JWT user only
    if (rpc === "notification_channel_set_v1") return keys(body,["p_channel","p_on","p_source","p_device"]) && (!("p_device" in body) || ["push","whatsapp"].includes(body.p_channel) && body.p_on===true && /^[a-f0-9]{64}$/.test(body.p_device)) && ["email","push","whatsapp"].includes(body.p_channel)
      && typeof body.p_on === "boolean" && body.p_source === "personal-area" ? forward() : denied();
    if (rpc === "research_state_snapshot_v1") return keys(body,["p_expected_user_id"]) && body.p_expected_user_id === uid ? forward() : denied();
    if (rpc === "update_my_page_config") return keys(body,["p_config"]) && keys(body.p_config,["version","display_name","bio","sections","highlights","links","accent","emblem"]) ? forward() : denied();
    const kinds = ["item_upsert","item_delete","item_clear_bucket","history_add","history_clear","context_set","collection_add","collection_update","collection_remove","collection_assign","journey_add","journey_remove","journey_clear"];
    return keys(body,["p_expected_user_id","p_ops","p_batch_id","p_expected_revision"]) && body.p_expected_user_id === uid
      && uuid(body.p_batch_id) && Number.isSafeInteger(body.p_expected_revision) && body.p_expected_revision >= 0
      && Array.isArray(body.p_ops) && body.p_ops.length > 0 && body.p_ops.length <= 100
      && body.p_ops.every(op => op && kinds.includes(op.kind) && uuid(op.op_id)
        && (!op.bucket || ["cart","library","pinned"].includes(op.bucket))) ? forward() : denied();
  } catch { return denied(); }
}
