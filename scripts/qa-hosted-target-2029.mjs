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
  const handle = async ({ path, search, method }) => {
    // Keep this mode read-only. In particular, page telemetry can be written
    // automatically before any test clicks a button. Refuse it here, before fetch.
    if (method !== "GET" || path !== "/auth/v1/settings" || search !== "") {
      blocked.push({ method, path });
      return { status: 405, body: '{"error":"qa_routing_read_only"}' };
    }
    const response = await fetchImpl(origin + path, {
      method: "GET", headers: { apikey: key }, redirect: "error",
    });
    forwarded.push({ origin, path, status: response.status });
    return { status: response.status, body: await response.text() };
  };
  return { handle, blocked, forwarded };
}
