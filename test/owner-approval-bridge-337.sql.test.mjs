// Runs the SQL candidate against a throwaway local PostgreSQL cluster with a minimal stand-in schema (test/sql/*.sql).
// Skipped (never "passed") when no PostgreSQL server binaries are available. Nothing here touches Supabase.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, chmodSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const BIN = ["/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin", "/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/14/bin"].find((d) => existsSync(join(d, "initdb")));
const skip = BIN ? false : "no local PostgreSQL server binaries; SQL assertions NOT run";
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

test("owner approval SQL candidate passes its isolated assertions", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "oa-pg-")); chmodSync(dir, 0o777);
  const run = (cmd, args, extra = {}) => {
    const [c, a] = isRoot ? ["runuser", ["-u", "postgres", "--", join(BIN, cmd), ...args]] : [join(BIN, cmd), args];
    return spawnSync(c, a, { encoding: "utf8", ...extra });
  };
  try {
    const data = join(dir, "data");
    let r = run("initdb", ["-D", data, "-A", "trust", "-U", "postgres"]); assert.equal(r.status, 0, r.stderr);
    r = run("pg_ctl", ["-D", data, "-o", `-c listen_addresses= -k ${dir} -p 54329`, "-w", "-l", join(dir, "log"), "start"]); assert.equal(r.status, 0, r.stderr);
    try {
      const psql = (file) => run("psql", ["-h", dir, "-p", "54329", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-X", "-q", "-t", "-A", "-f", file, "postgres"]);
      let p = psql(resolve("test/sql/owner-approval-harness.sql")); assert.equal(p.status, 0, p.stderr);
      p = psql(resolve("test/sql/owner-approval-assertions.sql")); assert.equal(p.status, 0, p.stderr + p.stdout);
      assert.match(p.stdout, /ALL_SQL_ASSERTIONS_PASSED/);
    } finally { run("pg_ctl", ["-D", data, "-m", "fast", "stop"]); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
