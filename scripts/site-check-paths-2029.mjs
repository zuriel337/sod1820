// Extra paths for the guest site check (docs/site-check-2029.md): a page that was just published, for example
// "/post/<slug>", opened in every profile (desktop 1440, phone 390, Pixel 7) next to the fixed routes.
// Input is the SITE_CHECK_PATHS text (the workflow_dispatch input `paths`): site paths separated by spaces, commas or
// new lines. Only same-site paths are accepted; anything else stops the run before a browser opens.
export const MAX_EXTRA_PATHS = 10;

const SAFE_PATH = /^\/[A-Za-z0-9\-._~%/?=&+]*$/;

export function parseSiteCheckPaths(text) {
  const items = String(text ?? '').split(/[\s,]+/).map((item) => item.trim()).filter(Boolean);
  const paths = [];
  for (const raw of items) {
    let item = raw;
    if (/^https:\/\/(www\.)?sod1820\.co\.il\//.test(item)) item = item.replace(/^https:\/\/(www\.)?sod1820\.co\.il/, '');
    if (/[^\x20-\x7E]/.test(item)) item = encodeURI(item);   // a Hebrew path pasted as text, e.g. /tag/מימד-חמש
    if (!SAFE_PATH.test(item) || item.startsWith('//') || item.includes('..')) {
      throw new Error(`SITE_CHECK_PATHS: "${raw.slice(0, 80)}" is not a sod1820.co.il path`);
    }
    if (!paths.includes(item)) paths.push(item);
  }
  if (paths.length > MAX_EXTRA_PATHS) throw new Error(`SITE_CHECK_PATHS: at most ${MAX_EXTRA_PATHS} paths`);
  return paths;
}
