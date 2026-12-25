// This preview never talks to the live database, neither when it is published nor while it is worked on: what the pages ask of it is answered here, with
// nothing, or from the snapshot of public rows that travels with the preview. It must be the first module that runs.
const ours = /(\/\/[a-z]{20}\.supabase\.co|review\.invalid)/, real = window.fetch.bind(window), json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "content-range": "0-0/0" } });
export const asked = [];
const answer = url => { const { pathname } = new URL(url); asked.push(pathname); return /\/rest\/v1\/rpc\//.test(pathname) ? json(null) : /\/rest\/v1\//.test(pathname) ? json([]) : json({ message: "the preview has no database" }, 503); };
window.fetch = (input, init) => { const url = typeof input === "string" ? input : input?.url || String(input || ""); return ours.test(url) ? Promise.resolve(answer(url)) : real(input, init); };
const Socket = window.WebSocket; window.WebSocket = function (url, ...rest) { if (ours.test(String(url))) throw new Error("the preview has no database"); return new Socket(url, ...rest); }; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
const beacon = navigator.sendBeacon?.bind(navigator); if (beacon) navigator.sendBeacon = (url, body) => (ours.test(String(url)) ? true : beacon(url, body));
window.__kingdomAsked = asked;
