// Every definition of the live public schema, into an empty PostgreSQL of a test (foundation 20). `query` runs one SQL text there; the definitions come from the private folder.
import { readFileSync } from "node:fs";
import { toSteps } from "./lib.mjs";

/** Returns what did not load. A view may need another view, a default may need a function: what failed is asked for again until nothing moves. */
export async function loadLive(query, definitions) {
  await query(readFileSync(new URL("./platform.sql", import.meta.url), "utf8"));
  await query("create extension vector schema public").catch(() => {});
  await query("set check_function_bodies=off; set search_path=public,extensions");
  let left = Object.values(toSteps(definitions)).flat();
  for (;;) {
    const failed = [];
    for (const sql of left) await query(sql).catch(error => failed.push([sql, error.message]));
    if (!failed.length || failed.length === left.length) { await query("reset check_function_bodies; reset search_path"); return failed; }
    left = failed.map(([sql]) => sql);
  }
}
