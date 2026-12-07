// Materialize one review candidate locally. Offsets are UTF-16 indices into the exact stored body.
// Replaying against the candidate is idempotent. The inverse removes only the reviewed insertions.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');

export function materialize(body, plan, reverse = false) {
  const original = reverse ? plan.after : plan.before;
  const expected = reverse ? plan.before : plan.after;
  if (digest(body) === expected) return body;
  if (digest(body) !== original) throw new Error('Post body has changed');
  const chunks = [];
  let cursor = 0;
  let added = 0;
  for (const { offset, insert } of plan.insertions) {
    if (!Number.isSafeInteger(offset) || typeof insert !== 'string' || !insert.length) throw new Error('Invalid insertion');
    const start = reverse ? offset + added : offset;
    if (start < cursor || start > body.length) throw new Error('Invalid source location');
    chunks.push(body.slice(cursor, start));
    if (reverse) {
      if (!body.startsWith(insert, start)) throw new Error('Candidate differs at insertion');
      cursor = start + insert.length;
    } else {
      chunks.push(insert);
      cursor = start;
    }
    added += insert.length;
  }
  const result = chunks.join('') + body.slice(cursor);
  if (digest(result) !== expected) throw new Error('Candidate digest mismatch');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [packet, id, input, output, mode] = process.argv.slice(2);
  if (!packet || !id || !input || !output || (mode && mode !== '--reverse')) {
    throw new Error('Usage: node apply-source-anchors.mjs packet.json postId body.html new-file.html [--reverse]');
  }
  const plan = JSON.parse(readFileSync(packet, 'utf8')).posts.find(post => String(post.id) === id);
  if (!plan) throw new Error('Post is absent from the packet');
  const body = materialize(readFileSync(input, 'utf8'), plan, mode === '--reverse');
  writeFileSync(output, body, { flag: 'wx' });
}
