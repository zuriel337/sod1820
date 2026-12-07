import og from "/tmp/devwt/api/og.js";
import { PUBLIC_READING_PROFILE_ID } from "/tmp/devwt/src/lib/publicReadingRelease2029.js";
const run = async path => { const out = { headers: {}, status: 200, body: "" };
  const req = { method: "GET", url: path, headers: { host: "sod1820.co.il", "x-forwarded-proto": "https" }, query: { path }, publicReadingProductionArtifact: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID };
  const res = { setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, getHeader: k => out.headers[k.toLowerCase()], status(c) { out.status = c; return this; }, send(b) { out.body = String(b ?? ""); return this; }, end(b) { out.body = String(b ?? ""); return this; }, json(b) { out.body = JSON.stringify(b); return this; }, writeHead(c, h) { out.status = c; Object.assign(out.headers, h || {}); }, redirect(c, u) { out.status = c; out.headers.location = u; } };
  await og(req, res); return out; };
for (const [label, path] of [["youtube", "/or-geula/video/a029c826-05e7-4831-b0de-06dbc8dbbb24"], ["local-video", "/or-geula/video/a51b61d3-afab-4f38-b137-41ab4bd0bc0a"], ["text-6abe9313", "/or-geula/video/6abe9313-999e-49ba-9bb0-17b82800142b"]]) {
  const r = await run(path); const h = r.body;
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]); } catch { return "unparsable"; } });
  console.log(JSON.stringify({ label, status: r.status, canonical: (h.match(/rel="canonical" href="([^"]*)"/) || [])[1], robots: (h.match(/name="robots" content="([^"]*)"/) || [])[1], ogImage: ((h.match(/property="og:image" content="([^"]*)"/) || [])[1] || "").slice(0, 120), videoObject: ld.filter(x => x && x["@type"] === "VideoObject").map(x => ({ thumbnailUrl: x.thumbnailUrl, embedUrl: x.embedUrl, contentUrl: x.contentUrl, uploadDate: x.uploadDate, name: x.name.slice(0, 40) })), ldTypes: ld.map(x => x && x["@type"]), len: h.length }, null, 1)); }
