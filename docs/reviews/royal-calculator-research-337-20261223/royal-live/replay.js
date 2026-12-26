// Data layer of the preview. With recorded data present, database reads are answered from the recording and nothing leaves the page.
import recorded from './recorded.json';
const keys = Object.keys(recorded);
if (keys.length) {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (!url.hostname.endsWith('supabase.co')) return real(input, init);
    const method = (init.method || input.method || 'GET').toUpperCase();
    const hit = recorded[method + ' ' + url.pathname + url.search + ' ' + (init.body || '')];
    if (hit) return new Response(hit.body || null, { status: hit.status, headers: hit.headers });
    if (method === 'GET') return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
    // A value that was not recorded stays on the instant client calculation.
    return new Promise(() => {});
  };
  window.WebSocket = class { constructor() { this.readyState = 3; } send() {} close() {} addEventListener() {} removeEventListener() {} };
}
