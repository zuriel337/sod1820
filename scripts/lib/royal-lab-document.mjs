import { createHash } from 'node:crypto';

// ZURIEL 22.12.2026: the Hall's working rooms are open to every visitor. The owner document (heichal-v20.html) itself never ships; this is the one
// derivation that does, with the same content. The artwork is loaded only by the screens that show it, and the document neither opens on
// its own nor reaches the network. The book "אהבת תורה" stays marked "בבנייה" in it, as in the owner document.
export const PUBLIC_LAB_PATH = 'royal337/heichal-lab.html';

export function publicLabDocument(source) {
  const files = new Map();
  let html = source;
  html = html.replace(/data:image\/webp;base64,([A-Za-z0-9+/=]{4000,})/g, (_, data) => {
    const bytes = Buffer.from(data, 'base64');
    const path = `royal337/lab/${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.webp`;
    files.set(path, bytes);
    return '/' + path;
  });
  const head = '<meta charset="utf-8">';
  if (!html.includes(head)) throw new Error('royal_lab_head_missing');
  html = html.replace(head, head + '<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'">'
    + '<script>if(parent===window)location.replace("/heichal")</script>');
  files.set(PUBLIC_LAB_PATH, Buffer.from(html));
  return files;
}
