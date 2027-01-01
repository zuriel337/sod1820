// Royal Journeys · one store interface, two adapters (337, package 14a).
//   remote: the fn_research_path_* functions on research_paths / research_path_revisions. The four live ones
//           (append, resume, fork) plus the 14a proposal (save_revision, list, revisions, restore, publish, hide,
//           public, library, fork_public). The proposal is NOT applied: until ZURIEL approves the SQL these calls
//           answer "function not found", and the page stays behind the closed lock_journeys.
//   local:  the same contract in this browser only, for the private preview. It never touches the server and never
//           claims to be the site: every answer carries `sandbox: true`.
// No third store, no copy of the tables, no parallel revision logic on the server.
import { HOUSES, cleanTitle, hasLifeTrace, isStationKey, mintStationKey, publicStations, publishCheck, publicationCheck } from "./journeyModel2029.js";
import { publicCreditName } from "../publicIdentity.js";
import { buildResearchPathIdentityMetadata, buildResearchPathRepresentation, researchPathStepsForSave } from "../research/researchPathSave2029.js";
import { contextFromResearchPathStep } from "../research/researchPathRuntime.js";
import { moveBranchMarks } from "../research/pathBranchMark2029.js";

const uuid = () => (globalThis.crypto?.randomUUID?.() || `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, "0").slice(-12)}`);
const clone = (value) => JSON.parse(JSON.stringify(value));
const opKey = (prefix) => `${prefix}:${uuid()}`;

// ---------------------------------------------------------------- remote
const publicName = (name) => publicCreditName(name) || null;
function namedPublic(r) {
  if (!r?.ok) return r;
  return { ...r, ...("author_name" in r && { author_name: publicName(r.author_name) }),
    ...(Array.isArray(r.items) && { items: r.items.map((i) => (i && "author_name" in i ? { ...i, author_name: publicName(i.author_name) } : i)) }) };
}

export function createRemoteJourneyStore({ client }) {
  const call = async (name, args) => {
    if (!client) return { ok: false, error: "supabase_unavailable" };
    const { data, error } = await client.rpc(name, args);
    if (error) return { ok: false, error: error.code === "PGRST202" ? "not_applied" : (error.code || "rpc_error"), message: error.message };
    return data || { ok: false, error: "empty" };
  };
  // One key for one attempt to branch: when the answer was lost and the reader presses again, the server recognises the key and
  // returns the branch it already made. A branch that was confirmed ends the attempt, so branching there once more is a new branch.
  const attempts = new Map();
  const forkOnce = async (name, args) => {
    const attempt = JSON.stringify([name, args]);
    if (!attempts.has(attempt)) attempts.set(attempt, opKey("journey-fork"));
    const made = await call(name, { ...args, p_fork_key: attempts.get(attempt) });
    if (made?.ok) attempts.delete(attempt);
    return made;
  };
  return {
    mode: "remote",
    list: ({ limit = 24, offset = 0 } = {}) => call("fn_research_path_list_v1", { p_limit: limit, p_offset: offset }),
    latest: (pathId) => call("fn_research_path_resume_v1", { p_path_id: pathId }),
    // Cloud save of the journey a room is walking: the provider's own live append_v1, built by the provider's own builders
    // (researchPathSave2029), so the saved revision resumes in every room exactly as ResearchProvider's save does. No 14a needed.
    appendFromContext: (context, { pathId = null, expectedRevisionNo = null, saveKey = null, surface = null, savedCount = null } = {}) => {
      const known = (context?.journey?.lastSavedStep?.step_index ?? -1) + 1;
      const steps = moveBranchMarks(researchPathStepsForSave(context, { chosenOnly: true }), known, savedCount == null ? 0 : savedCount - known);
      if (!steps.length) return Promise.resolve({ ok: false, error: "save_required" });
      const place = contextFromResearchPathStep(steps.at(-1), context, { position: context?.journey?.position });
      const representation = buildResearchPathRepresentation(place || context, { surface: surface || steps.at(-1)?.surface || null });
      if (!representation?.context?.subject) return Promise.resolve({ ok: false, error: "no_research_context" });
      return call("fn_research_path_append_v1", {
        p_path_id: pathId || null, p_steps: steps, p_identity_metadata: buildResearchPathIdentityMetadata(context),
        p_provenance: { source: "journeys-2029", surface: representation.surface || null }, p_representation: representation,
        p_expected_revision_no: Number.isInteger(expectedRevisionNo) ? expectedRevisionNo : null, p_save_key: saveKey || opKey("journey-append"),
      });
    },
    // A new journey is a new research path: the existing append_v1 creates it with its first stations.
    create: ({ title, kind = "research", house = "royal", stations }) => call("fn_research_path_append_v1", {
      p_path_id: null,
      p_steps: stations,
      p_identity_metadata: { root_type: stations[0]?.entity_type, root_ref: stations[0]?.entity_ref, root_label: cleanTitle(title).slice(0, 240) || stations[0]?.label_key },
      p_provenance: { source: "journeys-studio-2029" },
      p_representation: { schema: "research-context-v1", label: cleanTitle(title).slice(0, 240), journey: { kind, house } },
      p_expected_revision_no: null,
      p_save_key: opKey("journey-create"),
    }),
    save: (pathId, { stations, expectedRevisionNo, representation = null, saveKey }) => call("fn_research_path_save_revision_v1", {
      p_path_id: pathId, p_steps: stations, p_expected_revision_no: expectedRevisionNo,
      p_save_key: saveKey || opKey("journey-save"), p_representation: representation, p_provenance: { source: "journeys-studio-2029" },
    }),
    revisions: (pathId, { revisionNo = null, before = null } = {}) => call("fn_research_path_revisions_v1", {
      p_path_id: pathId, p_revision_no: revisionNo, p_before_revision_no: before, p_limit: 50,
    }),
    restore: (pathId, revisionNo, expectedRevisionNo) => call("fn_research_path_restore_v1", {
      p_path_id: pathId, p_revision_no: revisionNo, p_expected_revision_no: expectedRevisionNo, p_save_key: opKey("journey-restore"),
    }),
    // A branch of my own journey: the existing fork_v1, up to and including one station, with exact provenance.
    // The branch carries the journey's kind and house, so a personal journey stays personal in its fork.
    fork: (pathId, revisionId, stationIndex, { title = null, kind = "research", house = "royal" } = {}) => forkOnce("fn_research_path_fork_v1", {
      p_parent_path_id: pathId, p_parent_revision_id: revisionId, p_branch_point_step_index: stationIndex,
      p_branch_steps: [], p_identity_metadata: title ? { root_label: cleanTitle(title).slice(0, 240) } : {}, p_provenance: { source: "journeys-studio-2029" },
      p_representation: { schema: "research-context-v1", ...(title && { label: cleanTitle(title).slice(0, 240) }), journey: { kind, house } },
    }),
    publish: (pathId, revisionNo, { title, summary = null, showName = false, library = false, preview = false }) => call("fn_research_path_publish_v1", {
      p_path_id: pathId, p_revision_no: revisionNo, p_title: title, p_summary: summary, p_show_name: showName, p_library: library, p_preview: preview,
    }),
    hide: (pathId) => call("fn_research_path_hide_v1", { p_path_id: pathId }),
    // The one place a public journey brings a name: through the site's public identity (the owner is never named; project_codex 4 §6).
    publicJourney: (slug) => call("fn_research_path_public_v1", { p_slug: slug }).then(namedPublic),
    library: ({ sort = "new", limit = 24, offset = 0, query = null, entityType = null, entityRef = null } = {}) => call("fn_research_path_library_v1", {
      p_sort: sort, p_limit: limit, p_offset: offset, p_query: query, p_entity_type: entityType, p_entity_ref: entityRef,
    }).then(namedPublic),
    forkPublic: (slug, stationKey = null) => forkOnce("fn_research_path_fork_public_v1", { p_slug: slug, p_station_key: stationKey }),
  };
}

// One research journey that keeps growing (ZURIEL 25.12.2026): a picked station joins the end of a journey of the reader's own,
// through the store's own create and save (one revision each time, the same conflict rule). No second store, no second write path.
// A journey that bears a life-journey mark is never extended from outside: the life journey stays private and separate.
export async function addStationToJourney(store, { pathId = null, station, title = "המסע שלי" } = {}) {
  if (!station?.entity_type || !isStationKey(station.station_key)) return { ok: false, error: "station_missing" };
  if (hasLifeTrace(station)) return { ok: false, error: "life_journey_private" };
  if (!pathId) return store.create({ title, kind: "research", stations: [station] });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const l = await store.latest(pathId);
    if (!l?.ok) return l || { ok: false, error: "not_found" };
    if (hasLifeTrace(l.steps)) return { ok: false, error: "life_journey_private" };
    if (l.steps.some((s) => s.station_key === station.station_key)) return { ...l, ok: true, already: true };
    const r = await store.save(pathId, { stations: [...l.steps, station], expectedRevisionNo: l.revision_no });
    if (r?.error !== "revision_conflict") return r;   // saved from another device meanwhile: read it again once, then add
  }
  return { ok: false, error: "revision_conflict" };
}

// ---------------------------------------------------------------- local (private preview only)
const LOCAL_KEY = "sod1820.journeys.sandbox.v1";
function memoryStorage() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
const RESERVED = new Set(["new", "edit", "me", "all", "library", "search", "page", "mine", "studio"]);
export function slugFromTitle(title, taken) {
  let base = cleanTitle(title).toLowerCase().replace(/[\u0591-\u05C7]/g, "").replace(/[^a-z0-9א-ת]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/^-+|-+$/g, "");
  if (!base) base = "journey";
  if (RESERVED.has(base)) base = `journey-${base}`;
  let slug = base, n = 1;
  while (taken.has(slug)) { n += 1; slug = `${base}-${n}`; }
  return slug;
}

export function createLocalJourneyStore({ storage = globalThis.localStorage || memoryStorage(), now = () => new Date().toISOString() } = {}) {
  const read = () => { try { return JSON.parse(storage.getItem(LOCAL_KEY)) || { paths: {} }; } catch { return { paths: {} }; } };
  const write = (db) => storage.setItem(LOCAL_KEY, JSON.stringify(db));
  const latestOf = (p) => p.revisions[p.revisions.length - 1];
  const out = (p, r, extra = {}) => ({ ok: true, sandbox: true, path_id: p.id, revision_id: r.id, revision_no: r.revision_no, created_at: r.created_at, steps: clone(r.steps), representation: clone(r.representation), ...extra });
  const firstUse = (p) => { const m = new Map(); for (const r of p.revisions) for (const s of r.steps) if (s.station_key && !m.has(s.station_key)) m.set(s.station_key, [s.entity_type, s.entity_ref]); return m; };

  function normalizeSteps(p, steps) {
    const keys = new Set(), done = [];
    for (let i = 0; i < steps.length; i += 1) {
      const s = steps[i];
      let k = s.station_key;
      if (k == null) k = mintStationKey();   // only a station that never had a key gets one
      else if (!isStationKey(k)) return { error: "station_key_invalid", station_index: i };
      if (keys.has(k)) return { error: "station_key_duplicate", station_index: i };
      keys.add(k);
      done.push({ ...clone(s), step_index: i, station_key: k });
    }
    if (p) { const used = firstUse(p); for (const s of done) { const f = used.get(s.station_key); if (f && (f[0] !== s.entity_type || f[1] !== s.entity_ref)) return { error: "station_key_reused", station_key: s.station_key }; } }
    return { steps: done };
  }
  function addRevision(db, p, steps, representation, provenance) {
    const prev = p.revisions.length ? latestOf(p) : null;
    const r = { id: uuid(), revision_no: (prev?.revision_no || 0) + 1, parent_revision_id: prev?.id || null, created_at: now(), steps, provenance, access_scope: "private",
      representation: clone(representation ?? prev?.representation ?? {}) };
    delete r.representation.publication;
    p.revisions.push(r);
    write(db);
    return r;
  }

  // As 14a: the journey's house is the one the latest revision that named one said.
  const houseOfPath = (p) => [...p.revisions].reverse().map((r) => r.representation?.journey?.house).find((h) => HOUSES.some((x) => x.id === h)) || "royal";

  const api = {
    mode: "local",
    async list() {
      const db = read();
      const items = Object.values(db.paths).map((p) => {
        const l = latestOf(p), o = p.revisions.find((r) => r.access_scope === "public");
        return { path_id: p.id, created_at: p.created_at, updated_at: l.created_at, revision_id: l.id, revision_no: l.revision_no, station_count: l.steps.length,
          title: o?.representation?.publication?.title || l.representation?.label || p.identity_metadata?.root_label || "מסע",
          kind: l.representation?.journey?.kind || "research", house: l.representation?.journey?.house || "royal",
          life_journey: hasLifeTrace(l.steps) || hasLifeTrace(p.identity_metadata), forked_from: p.identity_metadata?.forked_from_slug || null,
          parent_path_id: p.parent_path_id || null, slug: p.public_slug || null, published_revision_no: o?.revision_no || null, published_at: o?.published_at || null,
          state: o ? (o.representation?.publication?.library === "approved" ? "library" : "address") : "private" };
      }).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
      return { ok: true, sandbox: true, total: items.length, items };
    },
    async latest(pathId) {
      const p = read().paths[pathId];
      return p ? out(p, latestOf(p), { parent_path_id: p.parent_path_id, branch_point_step_index: p.branch_point_step_index, slug: p.public_slug || null }) : { ok: false, sandbox: true, error: "not_found" };
    },
    async create({ title, kind = "research", house = "royal", stations, identity = {} }) {
      if (!Array.isArray(stations) || !stations.length) return { ok: false, sandbox: true, error: "save_required" };
      const db = read();
      const n = normalizeSteps(null, stations);
      if (n.error) return { ok: false, sandbox: true, ...n };
      const p = { id: uuid(), created_at: now(), parent_path_id: null, branch_point_revision_id: null, branch_point_step_index: null, public_slug: null,
        identity_metadata: { root_type: n.steps[0].entity_type, root_ref: n.steps[0].entity_ref, root_label: cleanTitle(title).slice(0, 240) || n.steps[0].label_key, ...identity }, revisions: [] };
      db.paths[p.id] = p;
      const r = addRevision(db, p, n.steps, { schema: "research-context-v1", label: cleanTitle(title).slice(0, 240), journey: { kind, house } }, { source: "journeys-studio-2029", saved_by_user: true });
      return out(p, r);
    },
    async save(pathId, { stations, expectedRevisionNo, representation = null }) {
      const db = read(), p = db.paths[pathId];
      if (!p) return { ok: false, sandbox: true, error: "not_found" };
      const l = latestOf(p);
      if (l.revision_no !== expectedRevisionNo) return { ok: false, sandbox: true, error: "revision_conflict", current_revision_no: l.revision_no };
      if (!Array.isArray(stations) || !stations.length) return { ok: false, sandbox: true, error: "save_required" };
      const n = normalizeSteps(p, stations);
      if (n.error) return { ok: false, sandbox: true, ...n };
      const r = addRevision(db, p, n.steps, representation, { writer: "save_revision", saved_by_user: true });
      return out(p, r, { idempotent_replay: false });
    },
    async revisions(pathId, { revisionNo = null } = {}) {
      const p = read().paths[pathId];
      if (!p) return { ok: false, sandbox: true, error: "not_found" };
      const items = p.revisions.filter((r) => revisionNo == null || r.revision_no === revisionNo).slice().reverse().map((r) => ({
        revision_id: r.id, revision_no: r.revision_no, created_at: r.created_at, station_count: r.steps.length, public: r.access_scope === "public",
        restored_from_revision_no: r.provenance?.restored_from_revision_no ?? null, was_public: Boolean(r.provenance?.was_public),
        ...(revisionNo != null && { steps: clone(r.steps), representation: clone(r.representation) }) }));
      return { ok: true, sandbox: true, path_id: pathId, items };
    },
    async restore(pathId, revisionNo, expectedRevisionNo) {
      const db = read(), p = db.paths[pathId];
      const old = p?.revisions.find((r) => r.revision_no === revisionNo);
      if (!old) return { ok: false, sandbox: true, error: "not_found" };
      const l = latestOf(p);
      if (l.revision_no !== expectedRevisionNo) return { ok: false, sandbox: true, error: "revision_conflict", current_revision_no: l.revision_no };
      const r = addRevision(db, p, clone(old.steps), old.representation, { writer: "restore", restored_from_revision_no: revisionNo });
      return out(p, r);
    },
    async fork(pathId, revisionId, stationIndex, { title, kind = null, house = null } = {}) {
      const db = read(), parent = db.paths[pathId];
      const rev = parent?.revisions.find((r) => r.id === revisionId);
      if (!rev || stationIndex < 0 || stationIndex >= rev.steps.length) return { ok: false, sandbox: true, error: "not_found" };
      const p = { id: uuid(), created_at: now(), parent_path_id: parent.id, branch_point_revision_id: rev.id, branch_point_step_index: stationIndex, public_slug: null,
        identity_metadata: { ...parent.identity_metadata, root_label: cleanTitle(title) || `${parent.identity_metadata?.root_label || "מסע"} · הסתעפות` }, revisions: [] };
      db.paths[p.id] = p;
      const steps = clone(rev.steps.slice(0, stationIndex + 1));   // keys stay with the copied stations
      const journey = { ...(rev.representation?.journey || {}), ...(kind && { kind }), ...(house && { house }) };
      const r = addRevision(db, p, steps, { ...rev.representation, label: p.identity_metadata.root_label, journey }, { writer: "fork", parent_path_id: parent.id, parent_revision_id: rev.id, branch_point_step_index: stationIndex });
      return out(p, r, { parent_path_id: parent.id, branch_point_revision_id: rev.id, branch_point_step_index: stationIndex });
    },
    async publish(pathId, revisionNo, { title, summary = null, showName = false, library = false, preview = false }) {
      const db = read(), p = db.paths[pathId];
      if (!p) return { ok: false, sandbox: true, error: "not_found" };
      const rev = p.revisions.find((r) => r.revision_no === revisionNo);
      if (!rev) return { ok: false, sandbox: true, error: "not_found" };
      if ((rev.representation?.journey?.kind || "research") === "personal") return { ok: false, sandbox: true, error: "personal_journey" };
      const card = publicationCheck({ title, summary });
      if (!card.ok) return { ok: false, sandbox: true, error: card.reason };
      // One trace of the life journey anywhere in this journey's history keeps all of it private.
      if (hasLifeTrace(p.identity_metadata) || p.revisions.some((r) => hasLifeTrace(r.steps) || hasLifeTrace({ ...r.representation, publication: undefined }))) {
        return { ok: false, sandbox: true, error: "life_journey_private" };
      }
      const check = publishCheck(rev.steps, { ...rev.representation, publication: undefined });
      if (!check.ok) return { ok: false, sandbox: true, error: check.reason, station_index: check.index };
      const reused = normalizeSteps(p, rev.steps);
      if (reused.error) return { ok: false, sandbox: true, error: reused.error, station_index: reused.station_index };
      if (preview) return { ok: true, sandbox: true, preview: true, slug: p.public_slug, title: card.title, summary: card.summary, house: houseOfPath(p), stations: publicStations(rev.steps) };
      if (!p.public_slug) p.public_slug = slugFromTitle(card.title, new Set(Object.values(db.paths).map((x) => x.public_slug).filter(Boolean)));
      // The replaced public revision goes back to private and remembers that it was public (was_public). No reader returns it.
      for (const r of p.revisions) if (r.access_scope === "public") {
        r.provenance = { ...r.provenance, replaced_at: now(), was_public: { published_at: r.published_at, publication: r.representation?.publication || null } };
        r.access_scope = "private"; r.published_at = null; if (r.representation) delete r.representation.publication;
      }
      // The sandbox has one person, who stands in for the administrator: a library request is approved at once.
      rev.access_scope = "public"; rev.published_at = now();
      rev.representation = { ...rev.representation, publication: { title: card.title, summary: card.summary, show_name: Boolean(showName), library: library ? "approved" : "none" } };
      write(db);
      return { ok: true, sandbox: true, path_id: p.id, slug: p.public_slug, revision_no: rev.revision_no, published_at: rev.published_at, library: rev.representation.publication.library };
    },
    async hide(pathId) {
      const db = read(), p = db.paths[pathId];
      if (!p) return { ok: false, sandbox: true, error: "not_found" };
      for (const r of p.revisions) if (r.access_scope === "public") {
        r.provenance = { ...r.provenance, hidden_at: now(), was_public: { published_at: r.published_at, publication: r.representation?.publication || null } };
        r.access_scope = "private"; r.published_at = null; if (r.representation) delete r.representation.publication;
      }
      write(db);
      return { ok: true, sandbox: true, path_id: p.id, slug: p.public_slug, state: "private" };
    },
    // Hidden, withheld and never-existing all answer not_found; the page answers 404.
    async publicJourney(slug) {
      const db = read();
      const p = Object.values(db.paths).find((x) => x.public_slug === slug);
      const r = p?.revisions.find((x) => x.access_scope === "public");
      if (!p || !r || !publishCheck(r.steps, { ...r.representation, publication: undefined }).ok) return { ok: false, sandbox: true, error: "not_found" };
      const parent = p.parent_path_id && db.paths[p.parent_path_id];
      const parentPublic = parent?.revisions.find((x) => x.access_scope === "public");
      return { ok: true, sandbox: true, slug: p.public_slug, title: r.representation.publication.title, summary: r.representation.publication.summary,
        author_name: null, published_at: r.published_at, house: houseOfPath(p), in_library: r.representation.publication.library === "approved",
        forked_from: parentPublic ? { slug: parent.public_slug, title: parentPublic.representation.publication.title } : null,
        stations: publicStations(r.steps) };
    },
    async library({ sort = "new", limit = 24, offset = 0, query = null, entityType = null, entityRef = null } = {}) {
      const db = read();
      let items = Object.values(db.paths).map((p) => ({ p, r: p.revisions.find((x) => x.access_scope === "public" && x.representation?.publication?.library === "approved") }))
        .filter((x) => x.r && x.p.public_slug);
      if (entityType && entityRef) items = items.filter((x) => x.r.steps.some((s) => s.entity_type === entityType && s.entity_ref === entityRef));
      const q = String(query || "").trim().toLowerCase();
      if (q) items = items.filter((x) => `${x.r.representation.publication.title} ${x.r.representation.publication.summary || ""}`.toLowerCase().includes(q));
      items.sort((a, b) => sort === "title" ? a.r.representation.publication.title.localeCompare(b.r.representation.publication.title, "he")
        : sort === "old" ? (a.r.published_at < b.r.published_at ? -1 : 1) : (a.r.published_at < b.r.published_at ? 1 : -1));
      const total = items.length;
      return { ok: true, sandbox: true, sort, total, items: items.slice(offset, offset + limit).map(({ p, r }) => ({
        slug: p.public_slug, title: r.representation.publication.title, summary: r.representation.publication.summary, published_at: r.published_at,
        station_count: r.steps.length, house: houseOfPath(p), first: (({ step_index: _i, ...rest }) => rest)(publicStations([r.steps[0]])[0]),
        station_key: entityType ? r.steps.find((s) => s.entity_type === entityType && s.entity_ref === entityRef)?.station_key : undefined })) };
    },
    async forkPublic(slug, stationKey = null) {
      const pub = await api.publicJourney(slug);
      if (!pub.ok) return pub;
      const db = read(), src = Object.values(db.paths).find((x) => x.public_slug === slug), rev = src.revisions.find((x) => x.access_scope === "public");
      const last = stationKey == null ? pub.stations.length - 1 : pub.stations.findIndex((s) => s.station_key === stationKey);
      if (last < 0) return { ok: false, sandbox: true, error: "station_not_found" };
      // Only what a guest already sees, without the author's public notes (the fork is the reader's own journey).
      const steps = pub.stations.slice(0, last + 1).map(({ public_note: _n, ...st }) => st);
      const p = { id: uuid(), created_at: now(), parent_path_id: src.id, branch_point_revision_id: rev.id, branch_point_step_index: last, public_slug: null,
        identity_metadata: { root_type: steps[0].entity_type, root_ref: steps[0].entity_ref, root_label: `${pub.title} · ההמשך שלי`, forked_from_slug: slug }, revisions: [] };
      db.paths[p.id] = p;
      const r = addRevision(db, p, clone(steps), { schema: "research-context-v1", label: p.identity_metadata.root_label, journey: { kind: "research", house: pub.house } }, { writer: "fork_public", forked_from_slug: slug });
      return out(p, r, { parent_path_id: src.id, branch_point_step_index: last });
    },
    reset() { storage.removeItem(LOCAL_KEY); },
  };
  return api;
}
