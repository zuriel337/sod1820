// Writes world/facts.js: what the site holds about every number that a finding of the book stands on, read as a visitor.
// Read-only. Run it to refresh the dated copy that a preview without a connection shows: node scripts/royal-books/read-facts.mjs [--check]
// --check reads, compares with the stored copy and writes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { openTorah } from "../../src/components/books2029/royal/torahRoom2029.js";
import { readFacts } from "./world/live.js";
import { startsFrom } from "./world/starts.js";
const root = new URL("../../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8"), file = new URL("scripts/royal-books/world/facts.js", root);
const room = openTorah(read("public/book-data/ahavat-torah.torah-words.txt").replace(/\n$/, ""), JSON.parse(read("public/book-data/ahavat-torah.census.json")));
// The address and the public key are the ones that every page of the site already carries.
const shared = read("src/lib/supabase.js"), take = name => new RegExp(`${name} = '([^']+)'`).exec(shared)[1], client = createClient(take("SUPABASE_URL"), take("SUPABASE_ANON"), { auth: { persistSession: false } });
const seeds = [...new Set(startsFrom(room).flatMap(s => [...s.numbers, ...s.parts]))].sort((a, b) => a - b), facts = await readFacts(seeds, client);
const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), block = o => Object.entries(sorted(o)).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
const text = `// What the site held about the numbers of the book, as a visitor read it on ${facts.taken}. Written by scripts/royal-books/read-facts.mjs through
// the same projection as a live reading (live.js), for a preview that cannot reach the site. Nothing here was added or chosen by hand.
export const FACTS = {
  taken: ${JSON.stringify(facts.taken)},
  book: ${JSON.stringify(facts.book)},
  numbers: {
${block(facts.numbers)}
  },
  topics: {
${block(facts.topics)}
  },
  ciphers: {
${block(facts.ciphers)}
  },
  people: {
${block(facts.people)}
  },
  posts: {
${block(facts.posts)}
  },
};
`;
console.log(seeds.length, "numbers of the book", Object.fromEntries(["numbers", "topics", "ciphers", "people", "posts"].map(k => [k, Object.keys(facts[k]).length])), text.length, "bytes");
if (process.argv.includes("--check")) { const before = readFileSync(file, "utf8").split("\n").slice(4).join("\n"), same = before === text.split("\n").slice(4).join("\n"); console.log(same ? "same as the stored copy" : "the site has changed since the stored copy"); } else writeFileSync(file, text);
