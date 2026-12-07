import fs from "node:fs";
import { publicOrGeulaItem2029 } from "/tmp/devwt/src/lib/publicContinuityReaders2029.js";
import { orGeulaVideoObject2029 } from "/tmp/devwt/src/lib/orGeulaVideoObject2029.js";
const ANON = process.env.SOD_ANON; const ids = JSON.parse(fs.readFileSync("/tmp/gsc2/ids.json"));
const r = await fetch("https://linswmnnkjxvweumprav.supabase.co/rest/v1/channel_updates?select=*&channel=eq.or-geula&id=in.(" + ids.join(",") + ")", { headers: { apikey: ANON, Authorization: "Bearer " + ANON } }); const rows = await r.json();
const by = new Map(rows.map(x => [x.id, x])); const c = {}; const out = [];
for (const id of ids) { const row = by.get(id); let k; if (!row) k = "not visible to the public reader (missing / not live)"; else { const item = publicOrGeulaItem2029(row); if (!item) k = "not admitted"; else { const o = orGeulaVideoObject2029(item, { site: "https://sod1820.co.il", canonical: "https://sod1820.co.il" + item.href }); k = o && o.contentUrl ? "local video -> VideoObject (stored thumbnail + file)" : o && o.embedUrl ? "YouTube link -> VideoObject (YouTube thumbnail + embed)" : item.mediaKind === "image" ? "image only (no video)" : item.mediaKind === "video" ? "video without stored thumbnail" : "text only (no video)"; } } c[k] = (c[k] || 0) + 1; out.push(id.slice(0, 8) + " " + k); }
console.log(JSON.stringify(c, null, 1)); console.log(out.filter(x => /^(a029c826|6abe9313)/.test(x)).join("\n"));
