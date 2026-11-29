// This isolated entry installs a read-only transport BEFORE the canonical client is imported.
// The read-RPC list is sourced by build.mjs from the canonical public-reading transport.
const nativeFetch = globalThis.fetch.bind(globalThis);
const databaseOrigin = 'https://linswmnnkjxvweumprav.supabase.co';
const reads = new Set(__ATLAS_CANONICAL_READ_RPCS__);
const numberReads = new Set(__ATLAS_NUMBER_READ_RPCS__);
const publicReaderRoute = path => path === '/world' || path === '/gallery' || /^\/(?:2029\/)?number\/[^/]+\/?$/.test(path || '');
export function previewRequestAllowed(raw, method = 'GET') {
  const url = new URL(raw, globalThis.location?.origin || 'http://localhost');
  method = method.toUpperCase();
  if (url.origin === databaseOrigin) {
    if (url.pathname.startsWith('/functions/')) return false;
    if (url.pathname.startsWith('/rest/v1/rpc/')) return ['GET','HEAD','POST'].includes(method) && (reads.has(url.pathname.split('/').at(-1)) || (publicReaderRoute(globalThis.location?.pathname) && numberReads.has(url.pathname.split('/').at(-1))));
    if (url.pathname.startsWith('/auth/v1/')) return ['GET','HEAD'].includes(method) || method === 'POST' && ['/auth/v1/token','/auth/v1/logout'].includes(url.pathname);
    return ['GET','HEAD'].includes(method) && (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/storage/v1/object/public/'));
  }
  if (url.origin === globalThis.location?.origin) return ['GET','HEAD'].includes(method);
  return ['GET','HEAD'].includes(method) && ['https://cdn.sod1820.co.il','https://sod1820.co.il'].includes(url.origin);
}
globalThis.fetch = (input, init = {}) => {
  const url = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
  const method = init.method || input?.method || 'GET';
  if (!previewRequestAllowed(url, method)) return Promise.resolve(new Response(JSON.stringify({ error:'atlas_preview_read_only' }), {status:403,headers:{'Content-Type':'application/json'}}));
  const target = new URL(url, globalThis.location?.origin);
  const publicWorld = publicReaderRoute(globalThis.location?.pathname);
  const accountReader = ['/rest/v1/users', '/rest/v1/rpc/rd_is_admin'].includes(target.pathname);
  if (publicWorld && target.origin === databaseOrigin && target.pathname.startsWith('/rest/v1/') && !accountReader) {
    const headers = new Headers(init.headers || input?.headers);
    const publishableKey = headers.get('apikey');
    if (publishableKey) headers.set('Authorization', `Bearer ${publishableKey}`);
    else headers.delete('Authorization');
    return nativeFetch(input, { ...init, headers });
  }
  return nativeFetch(input, init);
};
try { Object.defineProperty(navigator, 'sendBeacon', {value:() => false}); } catch {}
// Optional transports cannot create another write lane in this preview.
globalThis.XMLHttpRequest = class { open(){throw new Error('atlas_preview_read_only');} };
globalThis.WebSocket = class { constructor(){throw new Error('atlas_preview_read_only');} };
import('./main.jsx').catch(() => globalThis.__atlas337Boot?.fail('טעינת_ממשק'));
