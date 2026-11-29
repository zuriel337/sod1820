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
        && /^[a-f0-9-]{36}$/i.test(payload.p_session_id ?? "")) {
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
    forwarded.push({ origin, path, status: response.status, ...(payload ? { session: eventSession } : {}) });
    return { status: response.status, body: await response.text() };
  };
  return { handle, blocked, forwarded };
}
