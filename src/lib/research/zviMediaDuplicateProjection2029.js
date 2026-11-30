import { publicStorageMedia } from "../mediaEgressGuard.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import evidence from "./zviMediaDuplicateEvidence2029.json" with { type: "json" };

// Receipt 5bf5f5ea, rechecked 30.11. Membership also requires the exact
// already-admitted public asset path. Replacements and unrelated uses stay separate.
const proofBySource = new Map(evidence.flatMap(([hash, sources]) => sources.map(([id, path]) => [id, { hash, path }])));

export function zviMediaCards(items) {
  const groups = new Map();
  for (const item of items) {
    const id = channelUpdateOccurrenceId(item.sourceRef);
    const media = publicStorageMedia(item.mediaUrl);
    if (!id || item.type !== "sources" || !media || !["image", "video", "audio"].includes(media.kind)) continue;
    const proof = proofBySource.get(id);
    const key = proof && media.bucket === "media" && media.kind === "image" && media.path === proof.path
      ? proof.hash : item.sourceRef;
    const group = groups.get(key) || { key, mediaKind: media.kind, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
}
