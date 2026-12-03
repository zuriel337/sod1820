import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { applyApprovedCipherMedia, CIPHER_MEDIA_APPROVAL_SHA256, readApprovedCipherMedia } from "../src/lib/admin2029/adminCipherMediaBatch2029.js";

const bytes = new TextEncoder().encode("tested media");
const mime = "image/webp";
const hash = createHash("sha256").update(bytes).digest("hex");
const assets = Array.from({ length: 64 }, (_, position) => ({
  objectPath: `expected/${position}`,
  file: new Blob([bytes], { type: mime }),
  mimeType: mime,
  byteCount: bytes.length,
  sha256: hash,
  url: `https://example.invalid/${position}`,
}));

function fixture({ denied = false, wrongByte = false } = {}) {
  const writes = [];
  const calls = [];
  const client = {
    async rpc(name, options) {
      assert.equal(name, "admin_apply_cipher_media_337_v1");
      assert.equal(options.p_approval_sha256, CIPHER_MEDIA_APPROVAL_SHA256);
      calls.push(options.p_apply);
      if (denied) return { error: { code: "42501" } };
      return { data: {
        approvalSha256: CIPHER_MEDIA_APPROVAL_SHA256, assets: 64, checked: 16,
        changed: options.p_apply ? 16 : 0, alreadyApplied: 0,
      } };
    },
    storage: { from(bucket) {
      assert.equal(bucket, "gallery");
      return { async upload(path, file, { upsert }) {
        assert.equal(upsert, false);
        assert.equal(file.type, mime);
        writes.push(path);
        return { error: { message: "already exists" } };
      } };
    } },
  };
  const readPublic = async () => new Response(wrongByte ? "wrong media!" : bytes, { headers: { "content-type": mime } });
  return { client, calls, writes, readPublic };
}

test("refuses unrelated archive before any writes", async () => {
  await assert.rejects(readApprovedCipherMedia(new Blob(["other file"])), /archive_hash/);
});

test("admin preflight refuses upload before first object", async () => {
  const { client, calls, writes, readPublic } = fixture({ denied: true });
  await assert.rejects(applyApprovedCipherMedia(client, assets, undefined, readPublic), /admin_required/);
  assert.deepEqual(calls, [false]);
  assert.equal(writes.length, 0);
});

test("failed byte readback never attaches any row", async () => {
  const { client, calls, writes, readPublic } = fixture({ wrongByte: true });
  await assert.rejects(applyApprovedCipherMedia(client, assets, undefined, readPublic), /asset_readback/);
  assert.deepEqual(calls, [false]);
  assert.equal(writes.length, 1);
});

test("16 ciphers attach through one transaction after 64 exact public reads", async () => {
  const { client, calls, writes, readPublic } = fixture();
  const progress = [];
  const receipt = await applyApprovedCipherMedia(client, assets, n => progress.push(n), readPublic);
  assert.deepEqual(calls, [false, true]);
  assert.equal(writes.length, 64);
  assert.equal(progress.at(-1), 64);
  assert.equal(receipt.changed, 16);
});

if (process.env.SOD337_APPROVED_CIPHER_ARCHIVE) {
  test("the frozen archive opens and proves the exact 64 bytesets", async () => {
    const file = await readFile(process.env.SOD337_APPROVED_CIPHER_ARCHIVE);
    const assets = await readApprovedCipherMedia(new Blob([file]));
    assert.equal(assets.length, 64);
    assert.equal(new Set(assets.map(asset => asset.cipherId)).size, 16);
  });
}
