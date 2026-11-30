// The public project reference from the QA handoff. Production references and
// alternate hosts are never accepted, even when supplied by a workflow input.
export const HOSTED_QA_ORIGIN = "https://znxijmnxtwsiqojperhj.supabase.co";
const QA_REF = new URL(HOSTED_QA_ORIGIN).hostname.split(".")[0];

export function validateHostedQaTargets({ browser, worker, server } = {}) {
  for (const [surface, target] of Object.entries({ browser, worker, server })) {
    if (target !== HOSTED_QA_ORIGIN) throw new Error("qa_destination_rejected:" + surface);
  }
  return HOSTED_QA_ORIGIN;
}

// No production credential may be passed through the fixture. Require the
// project's scoped anon JWT or publishable key. The latter is checked against
// the pinned project by the live Auth settings probe.
export function validateHostedQaPublicKey(key) {
  if (typeof key === "string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return key;
  let claims;
  try { claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()); } catch {}
  if (claims?.ref !== QA_REF || claims?.role !== "anon") throw new Error("qa_public_key_rejected");
  return key;
}

export function hostedQaPreflightRequest({ targets, anon, fetchImpl = fetch }) {
  const origin = validateHostedQaTargets(targets);
  const key = validateHostedQaPublicKey(anon);
  return async function preflightRequest(path) {
    // The review candidate performs a read only. Never follow redirects.
    if (path !== "/auth/v1/settings") throw new Error("qa_preflight_path_rejected");
    const response = await fetchImpl(origin + path, {
      method: "GET", headers: { apikey: key }, redirect: "error",
    });
    if (!response.ok) throw new Error("qa_preflight_auth_status:" + response.status);
    return true;
  };
}

export async function runHostedQaPreflight(env = process.env) {
  const request = hostedQaPreflightRequest({
    targets: {
      browser: env.SOD1820_QA_BROWSER_UPSTREAM,
      worker: env.SOD1820_QA_WORKER_UPSTREAM,
      server: env.SOD1820_QA_SUPABASE_ORIGIN,
    },
    anon: env.SOD1820_QA_PUBLISHABLE_KEY,
  });
  await request("/auth/v1/settings");
}

export function createHostedQaRouting(config) {
  const origin = validateHostedQaTargets(config.targets);
  const key = validateHostedQaPublicKey(config.anon);
  const fetchImpl = config.fetchImpl ?? fetch;
  const blocked = [];
  const forwarded = [];
  const remaining = new Set(config.readingFlow?.payloads.map(payload => JSON.stringify(payload)) ?? []);
  let eventSession;
  const eventPath = "/rest/v1/rpc/ingest_event";
  const handle = async ({ path, search, method, body }) => {
    const settings = method === "GET" && path === "/auth/v1/settings" && search === "";
    let payload;
    if (config.onePageView === true && !eventSession && method === "POST" && path === eventPath && search === "" && body?.length <= 4096) {
      try { payload = JSON.parse(body); } catch {}
      if (payload?.p_surface === "page" && payload.p_event_type === "view"
        && payload.p_path === "/number/:value" && payload.p_is_bot === false
        && payload.p_props?.page_views_version === 6 && payload.p_props.measurement?.version === 2
        && payload.p_props.measurement.page_path === "/number/533"
        && /^[a-f0-9-]{36}$/i.test(payload.p_session_id ?? "")
        && /^[a-f0-9-]{36}$/i.test(payload.p_props.measurement.visitor_id ?? "")) {
        // Reserve the only slot before awaiting the network. A failure remains
        // visible and cannot be retried with a second event in this run.
        eventSession = payload.p_session_id;
      } else payload = undefined;
    }
    let flowEvent = false;
    if (!payload && method === "POST" && path === eventPath && search === "" && body?.length <= 4096 && remaining.size) {
      try {
        const candidate = JSON.parse(body);
        if (remaining.delete(JSON.stringify(candidate))) {
          payload = candidate;
          flowEvent = true;
        }
      } catch {}
    }
    if (!settings && !payload) {
      blocked.push({ method, path });
      return { status: 405, body: '{"error":"qa_routing_write_refused"}' };
    }
    const response = await fetchImpl(origin + path, {
      method, headers: { apikey: key, ...(payload ? { "content-type": "application/json" } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}), redirect: "error",
    });
    forwarded.push({ origin, path, status: response.status, ...(flowEvent ? { flowEvent: true }
      : payload ? { session: eventSession, visitor: payload.p_props.measurement.visitor_id } : {}) });
    return { status: response.status, body: await response.text() };
  };
  async function verifyStoredPageView() {
    const sent = forwarded.find(row => row.session && row.status === 204);
    if (!sent) throw new Error("qa_page_view_not_accepted");
    const response = await fetchImpl(origin + "/rest/v1/rpc/qa_337_page_view_receipt", {
      method: "POST", redirect: "error", headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ p_session: sent.session, p_visitor: sent.visitor }),
    });
    if (!response.ok) throw new Error("qa_receipt_rpc_status:" + response.status);
    return response.json();
  }
  async function readReadingFlowReceipt() {
    const flow = config.readingFlow;
    if (!flow) throw new Error("qa_reading_flow_unconfigured");
    const response = await fetchImpl(origin + "/rest/v1/rpc/qa_337_page_view_receipt", {
      method: "POST", redirect: "error", headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ p_session: flow.session, p_visitor: flow.visitor, p_suite: "reading_flow" }),
    });
    if (!response.ok) throw new Error("qa_reading_flow_receipt_status_" + response.status);
    return response.json();
  }
  async function verifyStoredReadingFlow() {
    const accepted = forwarded.filter(row => row.flowEvent && row.status === 204);
    if (remaining.size || accepted.length !== config.readingFlow?.payloads.length) throw new Error("qa_reading_flow_not_accepted");
    return readReadingFlowReceipt();
  }
  return { handle, blocked, forwarded, verifyStoredPageView, readReadingFlowReceipt, verifyStoredReadingFlow };

}

// Account capability used only by the reviewed QA runner. Bearers are issued
// by the pinned upstream to this exact synthetic identity; never forward
// browser-supplied credentials from an unrelated session.
const qaUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const qaMarker = /^QA337-[0-9a-f]{32}$/;
export const QA_COMMUNITY_THREAD = "33700000-0000-4000-8000-000000000001";
const communityFields = "id,parent_id,author_name,author_user_id,author_contributor_id,title,body,reactions,origin,created_at,edited_at,is_deleted,total_count";
const profileSelects = new Set(["id,username,display_name,avatar_url,tier,role,community_moderator,created_at", "id,role"]);

export function createHostedQaAccountRouting({ targets, anon, account, exercise, fetchImpl = fetch }) {
  const origin = validateHostedQaTargets(targets);
  const key = validateHostedQaPublicKey(anon);
  if (!qaUuid.test(account?.id || "") || !account.email || !account.password)
    throw new Error("qa_account_configuration_missing");
  if (exercise && (!qaMarker.test(exercise.marker) || exercise.peerId != null
    && (!qaUuid.test(exercise.peerId) || exercise.peerId === account.id))) throw new Error("qa_exercise_configuration_invalid");
  if (exercise?.userActions && exercise.userActions !== true
    && !qaUuid.test(exercise.userActions.readReply || "")) throw new Error("qa_user_actions_configuration_invalid");
  if (exercise?.researchNumber !== undefined && !/^[1-9][0-9]{9,10}$/.test(exercise.researchNumber))
    throw new Error("qa_research_number_invalid");
  const issued = new Set();
  const proxy = createHostedQaRouting({ targets, anon, fetchImpl });
  const evidence = { login: false, userRead: false };
  let bearer, messageReserved, seedReserved, replyReserved, researchReserved, researchRevision, notesState = "unverified";
  const refuse = () => ({ status: 405, body: '{"error":"qa_account_route_refused"}' });
  const qaRequest = (path, { method = "GET", authorization, payload, headers = {} }) => fetchImpl(origin + path, {
    method, redirect: "error", headers: { apikey: key, authorization, ...headers,
      ...(payload === undefined ? {} : { "content-type": "application/json" }) },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  const notificationLink = () => "/me?tab=messages&dm=" + exercise.peerId;

  async function accountRequest({ path, search, method, body, authorization }) {
    const params = new URLSearchParams(search);
    const query = (...allowed) => [...params.keys()].every(k => allowed.includes(k) && params.getAll(k).length === 1);
    const own = params.get("user_id") === "eq." + account.id;
    const select = params.get("select");
    let payload, headers;
    if (method !== "GET") {
      if (!body?.length || body.length > 4096) return refuse();
      try { payload = JSON.parse(body); } catch { return refuse(); }
    }
    const fields = (...names) => payload && typeof payload === "object" && !Array.isArray(payload)
      && Object.keys(payload).sort().join(",") === names.sort().join(",");
    const timestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value));
    const rest = "/rest/v1/";
    const profile = path === rest + "users" && method === "GET" && params.get("id") === "eq." + account.id
      && query("id", "select", "limit") && profileSelects.has((select || "").replace(/\s/g, ""))
      && (!params.has("limit") || params.get("limit") === "2");
    const communityReply = exercise.userActions === true && path === rest + "rpc/add_contribution"
      && method === "POST" && search === "" && !replyReserved
      && fields("p_intent", "p_origin", "p_body", "p_target_type", "p_target_id", "p_parent_id", "p_title",
        "p_gematria_claim", "p_author_name", "p_image_url")
      && payload.p_intent === "תגובה" && payload.p_origin === "community_2029" && payload.p_body === exercise.marker
      && payload.p_target_type === "home" && payload.p_target_id === "community" && payload.p_parent_id === QA_COMMUNITY_THREAD
      && payload.p_title === null && payload.p_gematria_claim === null && payload.p_image_url === null
      && (payload.p_author_name === null || typeof payload.p_author_name === "string" && payload.p_author_name.length <= 100);
    const researchRead = exercise.userActions && exercise.researchNumber && path === rest + "rpc/research_state_snapshot_v1"
      && method === "POST" && search === "" && fields("p_expected_user_id") && payload.p_expected_user_id === account.id;
    const researchWrite = exercise.userActions === true && exercise.researchNumber
      && path === rest + "rpc/research_state_apply_ops_v1" && method === "POST" && search === "" && !researchReserved
      && fields("p_expected_user_id", "p_ops", "p_batch_id", "p_expected_revision") && payload.p_expected_user_id === account.id
      && Number.isSafeInteger(researchRevision) && payload.p_expected_revision === researchRevision
      && qaUuid.test(payload.p_batch_id) && isResearchSave(payload.p_ops);
    const notes = exercise.notes === true && path === rest + "user_notes";
    const notesRead = notes && method === "GET" && own && select === "content" && query("user_id", "select");
    if (communityReply) {
      replyReserved = true;
      // The QA writer takes the public display label from its signed-in profile.
      payload.p_author_name = null;
    } else if (researchWrite) {
      researchReserved = true;
    } else if (notes && method === "POST" && query("on_conflict", "select") && params.get("on_conflict") === "user_id"
      && select === "user_id,content,updated_at" && fields("user_id", "content", "updated_at")
      && payload.user_id === account.id && timestamp(payload.updated_at)
      && (notesState === "empty" && payload.content === exercise.marker || notesState === "saved" && payload.content === "")) {
      notesState = payload.content ? "saving" : "clearing";
      headers = { prefer: "resolution=merge-duplicates,return=representation", accept: "application/vnd.pgrst.object+json" };
    } else if (exercise.peerId && method === "POST" && search === "" && path === rest + "rpc/dm_send"
      && !messageReserved && fields("p_to", "p_body") && payload.p_to === exercise.peerId && payload.p_body === exercise.marker) {
      // Reserve the single send before awaiting the network. Never retry an
      // ambiguous write with the same run marker.
      messageReserved = true;
    } else if (exercise.peerId && method === "POST" && search === ""
      && (path === rest + "rpc/dm_inbox" && fields() || path === rest + "rpc/dm_thread"
        && fields("p_with", "p_limit") && payload.p_with === exercise.peerId && payload.p_limit === 80)) {
      // The canonical thread RPC also marks that QA conversation read.
    } else if (exercise.peerId && path === rest + "user_notifications" && method === "PATCH" && own
      && query("user_id", "kind", "link", "read_at", "select") && params.get("kind") === "eq.dm"
      && params.get("link") === "eq." + notificationLink() && params.get("read_at") === "is.null"
      && select === "id,read_at" && fields("read_at") && timestamp(payload.read_at)) {
      headers = { prefer: "return=representation" };
    } else if (!profile && !notesRead && !researchRead) return refuse();

    const response = await qaRequest(path + search, { method, authorization, headers, payload });
    if (!response.ok) return { status: response.status, body: '{"error":"qa_upstream_request_failed"}' };
    const data = await response.json();
    if (profile) {
      if (Array.isArray(data) && data.length === 1 && data[0].id === account.id) evidence.role = data[0].role;
      else return refuse();
    }
    if (notesRead && notesState === "unverified" && Array.isArray(data)
      && (data.length === 0 || data.length === 1 && data[0].content === "")) notesState = "empty";
    if (headers?.accept && data?.user_id === account.id && data.content === payload.content) {
      notesState = payload.content ? "saved" : "cleared";
    }
    if (path === rest + "rpc/dm_send" && data?.ok === true && qaUuid.test(data.id)) evidence.sent = true;
    if (communityReply) {
      if (!qaUuid.test(data)) return refuse();
      evidence.replyId = data;
    }
    if (researchRead) {
      if (!Number.isSafeInteger(data?.revision) || !Array.isArray(data.saved)) return refuse();
      researchRevision = data.revision;
    }
    if (researchWrite) {
      if (data?.ok !== true || data.replayed || data.batch_id !== payload.p_batch_id
        || data.applied_revision !== payload.p_expected_revision + 1 || data.applied !== payload.p_ops.length) return refuse();
      evidence.researchSaved = true;
    }
    let result = data;
    if (path === rest + "rpc/dm_inbox" && Array.isArray(data)) {
      result = data.filter(row => row.counterpart === exercise.peerId);
      evidence.inbox = result;
    }
    return { status: response.status, body: JSON.stringify(result) };
  }

  const handle = async request => {
    const { path, search, method, body, authorization } = request;
    if (exercise?.userActions && bearer && method === "POST" && path === "/rest/v1/rpc/community_message_context") {
      const params = new URLSearchParams(search);
      if (params.size !== 1 || params.get("select") !== communityFields || !body?.length || body.length > 256) return refuse();
      let payload;
      try { payload = JSON.parse(body); } catch { return refuse(); }
      if (Object.keys(payload || {}).length !== 1 || !qaUuid.test(payload?.p_id)
        || ![QA_COMMUNITY_THREAD, exercise.userActions.readReply, evidence.replyId].includes(payload.p_id)) return refuse();
      const upstream = await qaRequest(path + search, { method: "POST", authorization: bearer, payload });
      if (!upstream.ok) return refuse();
      const rows = await upstream.json();
      if (!Array.isArray(rows) || rows.length < 1 || rows.length > 2 || rows[0].id !== QA_COMMUNITY_THREAD
        || rows.at(-1).id !== payload.p_id
        || rows.length === 2 && (rows[1].parent_id !== QA_COMMUNITY_THREAD || rows[1].body !== exercise.marker)) return refuse();
      return { status: 200, body: JSON.stringify(rows) };
    }
    const signIn = method === "POST" && path === "/auth/v1/token" && search === "?grant_type=password";
    let payload;
    if (signIn) {
      if (body?.length > 4096 || issued.size >= 2) return refuse();
      try { payload = JSON.parse(body); } catch { return refuse(); }
      if (payload?.email !== account.email || payload.password !== account.password) return refuse();
    } else if (!(method === "GET" && path === "/auth/v1/user" && search === "" && issued.has(authorization))) {
      if (exercise && issued.has(authorization) && path.startsWith("/rest/v1/")) return accountRequest(request);
      return proxy.handle(request);
    }
    const upstream = await fetchImpl(origin + path + search, {
      method, redirect: "error",
      headers: { apikey: key, ...(signIn ? { "content-type": "application/json" } : { authorization }) },
      ...(signIn ? { body: JSON.stringify({ email: payload.email, password: payload.password }) } : {}),
    });
    if (!upstream.ok) return { status: upstream.status, body: '{"error":"qa_auth_failed"}' };
    const data = await upstream.json();
    if (signIn) {
      if (data.user?.id !== account.id || typeof data.access_token !== "string") return refuse();
      bearer = "Bearer " + data.access_token;
      issued.add(bearer);
      evidence.login = true;
    } else {
      if (data.id !== account.id) return refuse();
      evidence.userRead = true;
    }
    return { status: upstream.status, body: JSON.stringify(data) };
  };
  async function notificationReceipt() {
    if (!exercise?.peerId || !bearer) throw new Error("qa_notification_receipt_unavailable");
    const query = new URLSearchParams({
      user_id: "eq." + account.id, kind: "eq.dm", link: "eq." + notificationLink(),
      body: "eq." + exercise.marker, select: "id,read_at", limit: "2",
    });
    const response = await qaRequest("/rest/v1/user_notifications?" + query, { authorization: bearer });
    if (!response.ok) throw new Error("qa_notification_receipt_status_" + response.status);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || !qaUuid.test(rows[0].id)) throw new Error("qa_notification_receipt_count");
    return { id: rows[0].id, read: rows[0].read_at !== null };
  }
  async function seedEmptyConversation() {
    if (exercise?.seedConversation !== true || !exercise.peerId || !bearer || evidence.inbox?.length !== 0 || seedReserved) {
      throw new Error("qa_conversation_seed_refused");
    }
    seedReserved = true;
    const payload = { p_to: exercise.peerId, p_body: "QA setup " + exercise.marker };
    const response = await qaRequest("/rest/v1/rpc/dm_send", { method: "POST", authorization: bearer, payload });
    if (!response.ok) throw new Error("qa_conversation_seed_status_" + response.status);
    const data = await response.json();
    if (data?.ok !== true || !qaUuid.test(data.id)) throw new Error("qa_conversation_seed_not_confirmed");
  }
  async function researchState() {
    if (!exercise?.userActions || !bearer) throw new Error("qa_research_account_required");
    const response = await qaRequest("/rest/v1/rpc/research_state_snapshot_v1", {
      method: "POST", authorization: bearer, payload: { p_expected_user_id: account.id },
    });
    if (!response.ok) throw new Error("qa_research_snapshot_status_" + response.status);
    const data = await response.json();
    if (!Number.isSafeInteger(data?.revision) || !Array.isArray(data.saved)) throw new Error("qa_research_snapshot_invalid");
    return data;
  }

  function isResearchSave(ops) {
    if (!Array.isArray(ops) || ops.length !== 2) return false;
    const [save, history] = ops;
    if (save?.kind !== "item_upsert" || save.bucket !== "library"
      || history?.kind !== "history_add" || !qaUuid.test(save.op_id)
      || !qaUuid.test(history.op_id) || save.op_id === history.op_id) return false;
    if (Object.keys(save).sort().join(",") !== "bucket,entity,kind,op_id"
      || Object.keys(history).sort().join(",") !== "entity,kind,op_id") return false;
    const number = exercise.researchNumber;
    function exactEntity(entity, isHistory) {
      return entity?.type === "number" && entity.id === "number:" + number
        && String(entity.ref) === number && entity.title === number && entity.link === "/number/" + number
        && Number.isSafeInteger(entity.addedAt)
        && Object.keys(entity).sort().join(",") === (isHistory ? "addedAt,id,link,metadata,ref,t,title,type" : "addedAt,id,link,metadata,ref,title,type")
        && (!isHistory || Number.isSafeInteger(entity.t))
        && entity.metadata?.method === "רגיל" && String(entity.metadata?.value) === number
        && Object.keys(entity.metadata).sort().join(",") === "method,value";
    }
    return exactEntity(save.entity, false) && exactEntity(history.entity, true);
  }

  return { handle, evidence, notificationReceipt, seedEmptyConversation, researchState };
}
