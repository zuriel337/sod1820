// The preview page of the plan: page.html + page.js + audit.html + a data file that is NOT kept in the repository (aggregates that only the administrator reads).
//   node build.mjs <data.json> <out.html>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const here = f => new URL(f, import.meta.url), text = f => readFileSync(here(f), "utf8"), [data, out] = process.argv.slice(2);
const audit = existsSync(here("audit.html")) ? text("audit.html") : "";
writeFileSync(out, text("page.html").replace("/*DATA*/null", () => JSON.stringify(JSON.parse(readFileSync(data, "utf8"))).replaceAll("<", "\\u003c")).replace("/*SCRIPT*/", () => text("page.js")).replace("<!--AUDIT-->", () => audit));
