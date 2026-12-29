#!/usr/bin/env node
// Is an equal value between a Hebrew word and its English meaning more common than chance? Every single-word meaning of the dictionary, once, against the
// same meanings dealt out again at random. Prints the figures that bridges.json carries.  node scan.mjs <word-rooms.json>
import { readFileSync } from "node:fs";
import { ENGLISH, englishValue, openLexicon, valueOf } from "./model.js";
const L = openLexicon(JSON.parse(readFileSync(process.argv[2], "utf8"))), pairs = new Map(); let seed = 20261226;
const random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const ids of L.families.values()) for (const e of ids.map(L.entry)) if (e.kind < 2 && e.times && e.word.length > 1 && !e.word.includes(" ") && /^[a-z]{3,}$/i.test(e.says)) pairs.set(`${e.word}|${e.says.toLowerCase()}`, [e.word, e.says.toLowerCase()]);
const list = [...pairs.values()], he = list.map(p => valueOf(p[0]));
for (const [key, title] of ENGLISH) {
  const en = list.map(p => englishValue(p[1], key)), hits = list.filter((_, i) => he[i] === en[i]), runs = [];
  for (let k = 0; k < 1000; k++) { const q = en.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } runs.push(he.filter((h, i) => h === q[i]).length); }
  const mean = runs.reduce((a, b) => a + b, 0) / runs.length; console.log(JSON.stringify({ key, title, pairs: list.length, equal: hits.length, chance: Math.round(mean * 10) / 10, asMany: runs.filter(r => r >= hits.length).length / 1000, words: hits.map(p => p.join("=")).slice(0, 30) }));
}
