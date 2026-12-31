// The database as the World reader meets it: rows in memory, read through the product's own client (@supabase/supabase-js). The client builds the request;
// this file answers it by the rules of PostgREST: every filter of the query string is applied, with the three values of SQL (a comparison with a missing
// value is neither true nor false, and only what is true is returned), then the order, the limit and the selected columns. Nothing is guessed: a filter, an
// operator, a table or a column it does not know is refused, and stays in client.refused so that no caller can swallow it.
// No row policy is added: what a visitor may not read is kept out here by the reader's own filters alone.
import { createClient } from "@supabase/supabase-js";

const like = (pattern, flags) => new RegExp(`^${[...pattern.matchAll(/\\(.)|([%*])|(_)|(.)/gsu)]
  .map(([, kept, any, one, plain]) => (any ? ".*" : one ? "." : `\\u{${(kept ?? plain).codePointAt(0).toString(16)}}`)).join("")}$`, `su${flags}`);
const and = values => (values.includes(false) ? false : values.includes(null) ? null : true);
const not = value => (value === null ? null : !value);

// a, b, and(c, d): the parts of a list, without cutting inside brackets or quotes
function parts(text) {
  const out = [""];
  let depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === "\\") { out[out.length - 1] += c + text[++i]; continue; }
    if (c === '"') quoted = !quoted;
    else if (!quoted && c === "(") depth++;
    else if (!quoted && c === ")") depth--;
    if (c === "," && !quoted && !depth) out.push(""); else out[out.length - 1] += c;
  }
  if (depth || quoted) throw new Error(`cannot be read: ${text}`);
  return out;
}
const unquoted = text => (/^".*"$/s.test(text) ? text.slice(1, -1).replace(/\\(.)/gs, "$1") : text);

// one row, one column or JSON path (meta->ext->post_unit->>basis)
function read(row, path) {
  const [column, ...steps] = path.split(/(->>?)/);
  if (!Object.hasOwn(row, column)) throw new Error(`column ${column} does not exist`);
  let value = row[column] ?? null;
  for (let i = 0; i < steps.length; i += 2) {
    value = value !== null && typeof value === "object" && Object.hasOwn(value, steps[i + 1]) ? value[steps[i + 1]] : null;
    if (steps[i] === "->>" && value !== null) value = typeof value === "object" ? JSON.stringify(value) : String(value);
  }
  return value;
}
const TIMES = new Set(["created_at", "date", "modified"]);
function sort(path, left, right) {   // below, the same or above; right is always text, as it is written in the request
  if (TIMES.has(path)) return Date.parse(left) - Date.parse(right);
  if (typeof left === "number") return left - Number(right);
  return String(left) === right ? 0 : String(left) < right ? -1 : 1;
}
function holds(row, path, operator, text, listed) {
  const value = read(row, path);
  if (operator === "is") {
    if (!["null", "true", "false"].includes(text)) throw new Error(`unknown value of is: ${text}`);
    return text === "null" ? value === null : value === (text === "true");
  }
  const known = {
    eq: () => sort(path, value, text) === 0, neq: () => sort(path, value, text) !== 0,
    lt: () => sort(path, value, text) < 0, gt: () => sort(path, value, text) > 0,
    like: () => like(text, "").test(value), ilike: () => like(text, "i").test(value),
    in: () => listed.some(item => sort(path, value, item) === 0),
  }[operator];
  if (!known) throw new Error(`unknown operator: ${path}.${operator}`);
  return value === null ? null : known();
}
function filter(row, path, rest, inTree) {
  const [, negated, operator, text] = /^(not\.)?([a-z]+)\.(.*)$/s.exec(rest) || [];
  if (!operator) throw new Error(`unknown filter: ${path}=${rest}`);
  const listed = operator === "in" && /^\(.*\)$/s.test(text) ? parts(text.slice(1, -1)).map(unquoted) : [];
  const value = holds(row, path, operator, inTree ? unquoted(text) : text, listed);
  return negated ? not(value) : value;
}
function tree(row, kind, list) {
  if (!/^\(.*\)$/s.test(list)) throw new Error(`unknown ${kind}: ${list}`);
  const values = parts(list.slice(1, -1)).map(part => {
    const [, negated, inner, body] = /^(not\.)?(and|or)(\(.*\))$/s.exec(part) || [];
    if (inner) return negated ? not(tree(row, inner, body)) : tree(row, inner, body);
    const [, path, rest] = /^([^.]+)\.(.*)$/s.exec(part) || [];
    if (!path) throw new Error(`unknown filter: ${part}`);
    return filter(row, path, rest, true);
  });
  return kind === "and" ? and(values) : not(and(values.map(not)));
}

export function clientFor(tables) {
  const refused = [], requests = [];
  const answer = url => {
    const table = decodeURIComponent(url.pathname.replace(/^\/rest\/v1\//, ""));
    if (!Object.hasOwn(tables, table)) throw new Error(`unknown table: ${table}`);
    const { columns, rows } = tables[table];
    let found = rows.map(row => ({ ...Object.fromEntries(columns.map(column => [column, null])), ...row }));
    let select = columns, order = [], limit = Infinity;
    for (const [key, text] of url.searchParams) {
      if (key === "select") select = text.split(",");
      else if (key === "order") order = text.split(",").map(item => {
        const [, path, down] = /^([a-z_]+)(?:\.(asc|desc))?$/.exec(item) || [];
        if (!path) throw new Error(`unknown order: ${item}`);
        return { path, down: down === "desc" };
      });
      else if (key === "limit" && /^\d+$/.test(text)) limit = Number(text);
      else if (key === "offset") throw new Error("unknown filter: offset");
      else found = found.filter(row => (key === "or" || key === "and" ? tree(row, key, text) : filter(row, key, text, false)) === true);
    }
    for (const path of [...select, ...order.map(item => item.path)]) if (!columns.includes(path)) throw new Error(`column ${path} does not exist`);
    const above = ({ path, down }, a, b) => (a[path] === null || b[path] === null ? (a[path] === null) - (b[path] === null) : sort(path, a[path], String(b[path]))) * (down ? -1 : 1);
    found.sort((a, b) => order.reduce((so, item) => so || above(item, a, b), 0));
    return found.slice(0, limit).map(row => Object.fromEntries(select.map(column => [column, structuredClone(row[column])])));
  };
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const client = createClient("http://stand-in.invalid", "none", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (address, { method = "GET", headers } = {}) => {
      const url = new URL(address);
      requests.push(`${method} ${decodeURIComponent(url.pathname + url.search.replace(/\+/g, " "))}`);
      try {
        if (method !== "GET" || !url.pathname.startsWith("/rest/v1/")) throw new Error(`unknown request: ${method} ${url.pathname}`);
        const data = answer(url);
        if (!new Headers(headers).get("accept")?.includes("vnd.pgrst.object")) return reply(200, data);
        return data.length === 1 ? reply(200, data[0]) : reply(406, { code: "PGRST116", message: `${data.length} rows`, details: `The result contains ${data.length} rows` });
      } catch (error) {
        refused.push(error.message);
        return reply(400, { code: "PGRST100", message: error.message });
      }
    } } });
  return Object.assign(client, { refused, requests });
}
