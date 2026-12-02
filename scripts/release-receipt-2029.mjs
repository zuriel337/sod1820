#!/usr/bin/env node
// Release receipt (ZURIEL 1.12.2026, 337: cheaper release gates, same acceptance). One read-only pass over the tested commit
// replaces the manual release checks an agent used to repeat: the tested commit, its parents (base and head), its tree, and
// every hash manifest (SHA256SUMS or *.sha256) that this change adds or edits, line by line against the committed bytes.
// It runs as the last step of the existing required check legacy-production-lock (.github/workflows/legacy-production-lock.yml)
// and needs only the tested commit and its two parents (checkout fetch-depth: 2). It writes nothing to git, to the network or
// to a database, and it changes no approval: an approval still names an exact commit, and the receipt is the evidence it cites.
// Local use: git fetch origin refs/pull/<n>/merge && PR_HEAD_SHA=<head> node scripts/release-receipt-2029.mjs --commit FETCH_HEAD
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";

const HEX40 = /^[0-9a-f]{40}$/;
const LINE = /^([0-9a-f]{64}) [ *](.+)$/;

export function isManifestPath(path) {
  const base = posix.basename(String(path || ""));
  return base === "SHA256SUMS" || base.endsWith(".sha256");
}

// sha256sum text format: "<64 hex><space><space or *><path>". Escaped (backslash) lines, absolute paths and ".." are refused.
export function parseManifest(text) {
  const entries = [];
  for (const raw of String(text).split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim()) continue;
    const match = LINE.exec(line);
    if (!match || line.startsWith("\\")) throw new Error(`malformed manifest line: ${line.slice(0, 120)}`);
    const entry = match[2];
    const normal = posix.normalize(entry);
    if (entry.startsWith("/") || normal === ".." || normal.startsWith("../")) throw new Error(`manifest path escapes the tree: ${entry}`);
    entries.push({ sha256: match[1], path: entry });
  }
  if (!entries.length) throw new Error("empty manifest");
  return entries;
}

export function candidates(manifest, entry) {
  return { dir: posix.normalize(posix.join(posix.dirname(manifest), entry)), root: posix.normalize(entry) };
}

// Two conventions exist in the tree: paths relative to the manifest's directory, and paths relative to the repository root.
// The base under which more entries exist wins; a tie goes to the directory.
export function chooseBase(manifest, entries, hasPath) {
  let dir = 0, root = 0;
  for (const { path } of entries) {
    const c = candidates(manifest, path);
    if (hasPath(c.dir)) dir += 1;
    if (hasPath(c.root)) root += 1;
  }
  return root > dir ? "root" : "dir";
}

export function verifyManifest({ path, bytes, tree, readBlob }) {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const entries = parseManifest(bytes.toString("utf8"));
  const base = chooseBase(path, entries, (p) => tree.has(p));
  const failures = [], seen = new Map();
  for (const entry of entries) {
    const target = candidates(path, entry.path)[base];
    if (seen.has(target) && seen.get(target) !== entry.sha256) { failures.push({ path: target, reason: "conflicting-duplicate", expected: seen.get(target), actual: entry.sha256 }); continue; }
    seen.set(target, entry.sha256);
    const node = tree.get(target);
    if (!node) { failures.push({ path: target, reason: "missing", expected: entry.sha256, actual: null }); continue; }
    if (node.mode === "120000" || node.mode === "160000") { failures.push({ path: target, reason: "not-regular-file", expected: entry.sha256, actual: node.mode }); continue; }
    const actual = createHash("sha256").update(readBlob(node.oid)).digest("hex");
    if (actual !== entry.sha256) failures.push({ path: target, reason: "mismatch", expected: entry.sha256, actual });
  }
  return { manifest: path, sha256, base, total: entries.length, ok: entries.length - failures.length, failures };
}

// Unchanged manifests are evidence of an earlier release: they are not re-verified (a later edit to a file they list is legitimate),
// but a change that edits a file such a manifest covers is reported as a warning, never a failure.
export function staleCoverage({ changed, manifests, tree }) {
  const changedSet = new Set(changed), stale = [], notes = [];
  for (const { path, text } of manifests) {
    let entries;
    try { entries = parseManifest(text); } catch (error) { notes.push(`${path}: not parsed (${error.message})`); continue; }
    const base = chooseBase(path, entries, (p) => tree.has(p));
    const hits = entries.map((e) => candidates(path, e.path)[base]).filter((p) => changedSet.has(p));
    if (hits.length) stale.push({ manifest: path, files: hits });
  }
  return { stale, notes };
}

export function checkIdentity({ event, parents, prHeadSha = "", prBaseSha = "", pushBefore = "" }) {
  const failures = [], notes = [];
  if (event === "pull_request") {
    if (parents.length < 2) failures.push(parents.length ? "the tested commit has one parent; a pull_request run tests a merge commit (fetch-depth: 2 required)" : "parents missing (fetch-depth: 2 required)");
    else if (prHeadSha && parents[1] !== prHeadSha) failures.push(`second parent ${parents[1]} is not the PR head ${prHeadSha}`);
    if (prBaseSha && parents[0] && prBaseSha !== parents[0]) notes.push(`payload base ${prBaseSha} differs from the tested base ${parents[0]}; the tested base is the first parent`);
  } else if (event === "push") {
    if (!parents.length) failures.push("parents missing (fetch-depth: 2 required)");
    if (parents.length === 1) notes.push("single-parent commit (squash, rebase or fast-forward)");
    if (pushBefore && parents[0] && pushBefore !== parents[0] && !/^0+$/.test(pushBefore)) notes.push(`push before ${pushBefore} is not the first parent; only the last commit was compared`);
  }
  return { failures, notes };
}

const cell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");

export function renderReceipt(r) {
  const verdict = r.failures.length ? "FAIL" : "PASS";
  const manifestText = r.results.map((m) => `[${m.manifest} sha256=${m.sha256} ${m.base} ${m.ok}/${m.total} ${m.failures.length ? "FAIL" : "OK"}]`).join(" ");
  const notice = [`release-receipt v1 event=${r.event}`, `pr=${r.pr || "-"}`, `tested=${r.commit}`, `tree=${r.tree}`,
    `base=${r.parents[0] || "-"}`, `head=${r.parents[1] || "-"}`, `payload_base=${r.payloadBase || "-"}`, `changed=${r.changed}`,
    `manifests=${r.results.length}`, manifestText, `stale=${r.stale.length}`, verdict].filter(Boolean).join(" ");
  const lines = ["### Release receipt", "", "| | |", "|---|---|",
    `| event | ${cell(r.event)}${r.pr ? ` · PR #${cell(r.pr)}` : ""} |`, `| tested commit | \`${r.commit}\` |`, `| tree | \`${r.tree}\` |`,
    `| base (parent 1) | \`${r.parents[0] || "-"}\` |`, `| head (parent 2) | \`${r.parents[1] || "-"}\` |`, `| files changed | ${r.changed} |`, `| verdict | **${verdict}** |`, ""];
  if (r.results.length) {
    lines.push("| manifest | sha256 | base | entries | result |", "|---|---|---|---|---|");
    for (const m of r.results) lines.push(`| ${cell(m.manifest)} | \`${m.sha256}\` | ${m.base} | ${m.ok}/${m.total} | ${m.failures.length ? "FAIL" : "OK"} |`);
    for (const m of r.results) for (const f of m.failures) lines.push(`- ${cell(m.manifest)}: ${cell(f.path)} ${f.reason} (expected ${cell(f.expected)}, actual ${cell(f.actual)})`);
  } else lines.push("No hash manifest was added or edited in this change.");
  for (const s of r.stale) lines.push(`- warning: unchanged manifest ${cell(s.manifest)} lists changed file(s): ${s.files.map(cell).join(", ")}`);
  for (const n of [...r.notes, ...r.failures]) lines.push(`- ${cell(n)}`);
  return { notice, markdown: lines.join("\n") + "\n" };
}

function gitTree(git, commit) {
  const tree = new Map();
  for (const record of git(["ls-tree", "-r", "-z", commit]).toString("utf8").split("\0")) {
    if (!record) continue;
    const tab = record.indexOf("\t");
    const [mode, , oid] = record.slice(0, tab).split(" ");
    tree.set(record.slice(tab + 1), { mode, oid });
  }
  return tree;
}

export function main({ argv = process.argv.slice(2), env = process.env, git = (args) => execFileSync("git", args, { maxBuffer: 1 << 30 }) } = {}) {
  const at = argv.indexOf("--commit");
  const commit = git(["rev-parse", at >= 0 ? argv[at + 1] : "HEAD"]).toString().trim();
  const parents = git(["rev-list", "--parents", "-n", "1", commit]).toString().trim().split(/\s+/).slice(1).filter((p) => HEX40.test(p));
  const treeId = git(["rev-parse", `${commit}^{tree}`]).toString().trim();
  const event = env.GITHUB_EVENT_NAME || (env.PR_HEAD_SHA ? "pull_request" : "local");
  const identity = checkIdentity({ event, parents, prHeadSha: env.PR_HEAD_SHA, prBaseSha: env.PR_BASE_SHA, pushBefore: env.PUSH_BEFORE });
  const tree = gitTree(git, commit);
  const changed = parents.length ? git(["diff", "-z", "--no-renames", "--diff-filter=d", "--name-only", parents[0], commit]).toString("utf8").split("\0").filter(Boolean) : [];
  const readBlob = (oid) => git(["cat-file", "blob", oid]);
  const results = [], failures = [...identity.failures];
  for (const path of changed.filter(isManifestPath)) {
    const node = tree.get(path);
    if (!node) continue;
    try {
      const result = verifyManifest({ path, bytes: readBlob(node.oid), tree, readBlob });
      results.push(result);
      if (result.failures.length) failures.push(`${path}: ${result.failures.length} of ${result.total} entries do not match`);
    } catch (error) { failures.push(`${path}: ${error.message}`); results.push({ manifest: path, sha256: "-", base: "-", total: 0, ok: 0, failures: [{ path, reason: error.message }] }); }
  }
  const changedManifests = new Set(results.map((m) => m.manifest));
  const others = [...tree.keys()].filter((p) => isManifestPath(p) && !changedManifests.has(p)).map((p) => ({ path: p, text: readBlob(tree.get(p).oid).toString("utf8") }));
  const { stale, notes } = staleCoverage({ changed, manifests: others, tree });
  const receipt = { event, pr: env.PR_NUMBER || "", commit, tree: treeId, parents, payloadBase: env.PR_BASE_SHA || "", changed: changed.length,
    results, stale, notes: [...identity.notes, ...notes], failures };
  const { notice, markdown } = renderReceipt(receipt);
  console.log(notice);
  console.log(`::notice title=release-receipt::${notice}`);
  for (const s of stale.slice(0, 5)) console.log(`::warning title=release-receipt stale manifest::${s.manifest} lists changed file(s): ${s.files.slice(0, 10).join(", ")}`);
  if (env.GITHUB_STEP_SUMMARY) { try { appendFileSync(env.GITHUB_STEP_SUMMARY, markdown); } catch {} }
  for (const f of failures) console.error(`release-receipt: ${f}`);
  return failures.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main();
