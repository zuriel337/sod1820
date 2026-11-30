import { buildCipherReport, diagnoseSecondary } from "./elsCensusMath.js";
import { censusFields } from "../src/lib/elsCensusReview.js";

export const censusArchiveSources = ["archive_events", "archive_operations", "archive_research"];
export const censusHistorySources = ["visitors", "search_log", "my_history", ...censusArchiveSources];

export function allowedCensusQuery(params) {
  if (params.size === 0) return true;
  if ([...params.keys()].some(key => !["source", "offset", "before"].includes(key)) ||
      [...params.keys()].some(key => params.getAll(key).length !== 1)) return false;
  const source = params.get("source");
  if (!censusHistorySources.includes(source)) return false;
  if (source === "visitors" || censusArchiveSources.includes(source)) return params.size === 2 && /^\d{1,6}$/.test(params.get("offset") || "");
  if (source === "search_log") return params.size === 1 || params.size === 2
    && /^\d{4}-\d{2}-\d{2}[T ].{3,35}$/.test(params.get("before") || "")
    && Number.isFinite(Date.parse(params.get("before")));
  return params.size === 1;
}

const PAGE = 100;
function historyRow(row) {
  return {
    term: typeof row.term === "string" ? row.term : null,
    at: typeof row.at === "string" ? row.at : null,
    kind: typeof row.kind === "string" ? row.kind : null,
    scope: ["torah", "tanakh"].includes(row.scope) ? row.scope : null,
    skip: /^\d+$/.test(String(row.skip ?? "")) ? Number(row.skip) : null,
  };
}

export function createElsCensusHandler({ database, apiKey, fetchImpl = fetch, compute = buildCipherReport, loadArchive = () => null }) {
  return async (req, res) => {
    const query = new URL(req.url, "https://localhost").searchParams;
    if (!allowedCensusQuery(query)) return res.status(400).json({ error: "invalid_request" });
    const authorization = req.headers?.authorization || "";
    const access = { apikey: apiKey, Authorization: authorization, accept: "application/json" };
    const read = async (table, options, body) => {
      const request = new URL(`/rest/v1/${table}`, database);
      for (const [key, val] of Object.entries(options)) request.searchParams.set(key, val);
      const response = await fetchImpl(request, {
        headers: body ? { ...access, "Content-Type": "application/json" } : access,
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
        ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error("source_unavailable");
      return response.json();
    };
    try {
      const source = query.get("source");
      if (censusArchiveSources.includes(source)) {
        const archive = loadArchive();
        const rows = archive?.version === 1 ? archive.sources?.[source] : null;
        if (!Array.isArray(rows)) return res.status(404).json({ error: "archive_unavailable" });
        const offset = Number(query.get("offset"));
        return res.json({ rows: rows.slice(offset, offset + PAGE).map(historyRow),
          next: rows.length > offset + PAGE ? offset + PAGE : null, snapshot_at: archive.measured_at || null });
      }
      if (source === "visitors") {
        const offset = Number(query.get("offset"));
        const rows = await read("visitor_events", {
          section: "eq.els", select: "term:slug,at:created_at,kind:event_type,scope:meta->>scope,skip:meta->>skip",
          order: "created_at.desc,id.desc", offset, limit: PAGE + 1,
        });
        return res.json({ rows: rows.slice(0, PAGE).map(historyRow), next: rows.length > PAGE ? offset + PAGE : null });
      }
      if (source === "search_log") {
        const data = await read("rpc/admin_search_wall_2029", {}, {
          p_limit: PAGE, p_source: "els", p_query: null, p_before: query.get("before"),
        });
        return res.json({ rows: (data?.recent || []).map(row => historyRow({ ...row, kind: "search" })),
          next: data?.recent?.length === PAGE ? data.recent.at(-1).at : null });
      }
      if (source === "my_history") {
        // The caller JWT remains in use. The existing owner policy restricts this
        // table to the caller; the response omits identity and other research.
        const data = await read("user_research", { select: "history:data->history", limit: 1 });
        const rows = (Array.isArray(data?.[0]?.history) ? data[0].history : [])
          .filter(item => ["els", "els_discovery"].includes(item?.type))
          .map(item => historyRow({ term: item.term || item.title, kind: item.searchKind || item.type, at: item.t,
            scope: item.scope, skip: item.skip }));
        return res.json({ rows, next: null });
      }
      const rows = [];
      let cursor = "";
      for (;;) {
        const batch = await read("els_records", {
          select: censusFields, order: "id.asc", limit: PAGE, ...(cursor ? { id: `gt.${cursor}` } : {}),
        });
        if (!Array.isArray(batch)) throw new Error("source_invalid");
        rows.push(...batch);
        if (batch.length < PAGE) break;
        cursor = batch.at(-1).id;
      }
      const { results, exactDuplicates, possibleDuplicates } = compute(rows);
      const audits = new Map(results.map(result => [result.id, result]));
      const exact = new Set(exactDuplicates.flat()), possible = new Set(possibleDuplicates.flat());
      return res.json({ rows: rows.map(row => {
        const result = audits.get(row.id);
        const { engine_detail, ...summary } = row;
        const first = result.sourceReferences?.[0];
        const reference = first ? `${first.book} ${first.chapter}:${first.verse}` : null;
        return { ...summary, audit: { ...result, reference, duplicate: exact.has(row.id), possibleDuplicate: possible.has(row.id),
          findings: result.findings.map(finding => finding.state === "mismatch"
            ? { ...finding, diagnosis: diagnoseSecondary(row, finding) } : finding) } };
      }) });
    } catch {
      return res.status(502).json({ error: "source_unavailable" });
    }
  };
}
