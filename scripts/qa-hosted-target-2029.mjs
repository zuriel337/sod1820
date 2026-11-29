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
    if (!settings && !payload) {
      blocked.push({ method, path });
      return { status: 405, body: '{"error":"qa_routing_write_refused"}' };
    }
    const response = await fetchImpl(origin + path, {
      method, headers: { apikey: key, ...(payload ? { "content-type": "application/json" } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}), redirect: "error",
    });
    forwarded.push({ origin, path, status: response.status, ...(payload ? { session: eventSession, visitor: payload.p_props.measurement.visitor_id } : {}) });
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
  return { handle, blocked, forwarded, verifyStoredPageView };

}

// Account capability used only by the reviewed QA runner. Bearers are issued
// by the pinned upstream to this exact synthetic identity; never forward
// browser-supplied credentials from an unrelated session.
export function createHostedQaAccountRouting({ targets, anon, account, fetchImpl = fetch }) {
  const origin = validateHostedQaTargets(targets);
  const key = validateHostedQaPublicKey(anon);
  if (!/^[a-f0-9-]{36}$/i.test(account?.id || "") || !account.email || !account.password)
    throw new Error("qa_account_configuration_missing");
  const issued = new Set();
  const proxy = createHostedQaRouting({ targets, anon, fetchImpl });
  const evidence = { login: false, userRead: false };
  const refuse = () => ({ status: 405, body: '{"error":"qa_account_route_refused"}' });
  const handle = async request => {
    const { path, search, method, body, authorization } = request;
    const signIn = method === "POST" && path === "/auth/v1/token" && search === "?grant_type=password";
    let payload;
    if (signIn) {
      if (body?.length > 4096 || issued.size >= 2) return refuse();
      try { payload = JSON.parse(body); } catch { return refuse(); }
      if (payload.email !== account.email || payload.password !== account.password) return refuse();
    } else if (!(method === "GET" && path === "/auth/v1/user" && search === "" && issued.has(authorization))) {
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
      issued.add("Bearer " + data.access_token);
      evidence.login = true;
    } else {
      if (data.id !== account.id) return refuse();
      evidence.userRead = true;
    }
    return { status: upstream.status, body: JSON.stringify(data) };
  };
  return { handle, evidence };
}
