import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  applyApprovedCipherMedia, CIPHER_MEDIA_DRIVE_ACTION, readApprovedCipherMedia, requestApprovedCipherMediaFromDrive,
} from "../src/lib/admin2029/adminCipherMediaBatch2029.js";
import { applyCipherMediaFromDrive } from "../supabase/functions/media-upload-intent/approvedCipherBatch.mjs";

const transactionApproval = "83bb893de4b0e97899105035b9d7ef78f55e8b15ba2d9c78dfa9b6e8fa2f0096";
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
      assert.equal(options.p_approval_sha256, transactionApproval);
      calls.push(options.p_apply);
      if (denied) return { error: { code: "42501" } };
      return { data: {
        approvalSha256: transactionApproval, assets: 64, checked: 16,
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

test("an approved ZIP size alone does not admit an archive", async () => {
  for (const size of [3350096, 3317029]) {
    await assert.rejects(readApprovedCipherMedia(new Blob([new Uint8Array(size)])), { message: "archive_hash" });
  }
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

for (const [name, path] of [
  ["original", process.env.SOD337_APPROVED_CIPHER_ARCHIVE],
  ["replacement", process.env.SOD337_REPLACEMENT_CIPHER_ARCHIVE],
]) {
  if (!path) continue;
  test(`the approved ${name} ZIP reads all 64 assets and rejects a changed byte`, async () => {
    const file = await readFile(path);
    const assets = await readApprovedCipherMedia(new Blob([file]));
    assert.equal(assets.length, 64);
    assert.equal(new Set(assets.map(asset => asset.cipherId)).size, 16);
    assert.equal(new Set(assets.map(asset => asset.objectPath)).size, 64);

    const changed = Buffer.from(file);
    changed[changed.length - 1] ^= 1;
    await assert.rejects(readApprovedCipherMedia(new Blob([changed])), { message: "archive_hash" });
  });
}

const driveRequest = {
  isAdmin: true,
  origin: "https://sod1820.co.il",
  body: { action: CIPHER_MEDIA_DRIVE_ACTION, driveId: "approved_drive_fixture_123" },
};

test("the server rejects guests, other sites and caller-supplied source URLs before requesting Drive", async () => {
  const unreachable = () => assert.fail("authorization and request checks must run first");
  const options = { ...driveRequest, fetchImpl: unreachable, clientFor: unreachable };
  await assert.rejects(applyCipherMediaFromDrive({ ...options, isAdmin: false }), /admin_required/);
  await assert.rejects(applyCipherMediaFromDrive({ ...options, origin: "https://review.example" }), /admin_required/);
  await assert.rejects(applyCipherMediaFromDrive({
    ...options, body: { ...driveRequest.body, url: "https://example.invalid" },
  }), /invalid_request/);
});

test("the administrator sends only the action and sees success only after a matching receipt", async () => {
  const { client } = fixture();
  const receipt = (await client.rpc("admin_apply_cipher_media_337_v1", {
    p_approval_sha256: transactionApproval, p_apply: true,
  })).data;
  const calls = [];
  const caller = { functions: { async invoke(name, request) {
    calls.push({ name, request });
    return { data: receipt };
  } } };
  assert.deepEqual(await requestApprovedCipherMediaFromDrive(caller, driveRequest.body.driveId), receipt);
  assert.deepEqual(calls, [{ name: "media-upload-intent", request: { body: driveRequest.body } }]);
  await assert.rejects(requestApprovedCipherMediaFromDrive({
    functions: { invoke: async () => ({ data: { ...receipt, assets: 63 } }) },
  }, driveRequest.body.driveId), /invalid_receipt/);
});

const replacementPath = process.env.SOD337_REPLACEMENT_CIPHER_ARCHIVE;
if (replacementPath) {
  test("Drive ZIP transfers only from the server, reads back 64 objects and resumes without overwrites", async () => {
    const archive = await readFile(replacementPath);
    let denied = false;
    let changed = false;
    let alreadyApplied = 0;
    const objects = new Map();
    const calls = [];
    const client = {
      rpc: async (name, params) => {
        assert.equal(name, "admin_apply_cipher_media_337_v1");
        assert.equal(params.p_approval_sha256, transactionApproval);
        calls.push(params.p_apply);
        if (denied) return { error: { code: "42501" } };
        const count = params.p_apply && !alreadyApplied ? 16 : 0;
        const data = { approvalSha256: transactionApproval, assets: 64, checked: 16, changed: count, alreadyApplied };
        if (params.p_apply) alreadyApplied = 16;
        return { data };
      },
      storage: { from(bucket) {
        assert.equal(bucket, "gallery");
        return { upload: async (path, file, options) => {
          assert.equal(options.upsert, false);
          if (!objects.has(path)) objects.set(path, file);
          else assert.deepEqual(
            new Uint8Array(await objects.get(path).arrayBuffer()),
            new Uint8Array(await file.arrayBuffer()),
          );
        } };
      } },
    };
    const fetchImpl = async (url, options) => {
      if (url.startsWith("https://drive.usercontent.google.com/")) {
        assert.equal(options.credentials, "omit");
        assert.equal(options.redirect, "error");
        assert.equal(options.headers, undefined);
        assert.equal(new URL(url).searchParams.get("id"), driveRequest.body.driveId);
        const content = Buffer.from(archive);
        if (changed) content[content.length - 1] ^= 1;
        return new Response(content, { headers: { "content-length": content.length } });
      }
      const prefix = "/storage/v1/object/public/gallery/";
      const path = decodeURIComponent(new URL(url).pathname.split(prefix)[1]);
      const file = objects.get(path);
      assert(file, "server reads back the exact object path");
      return new Response(file, { headers: { "content-type": file.type } });
    };
    const request = { ...driveRequest, clientFor: () => client, fetchImpl };
    changed = true;
    await assert.rejects(applyCipherMediaFromDrive(request), /archive_hash/);
    assert.deepEqual(calls, []);
    changed = false;
    denied = true;
    await assert.rejects(applyCipherMediaFromDrive(request), /admin_required/);
    assert.equal(objects.size, 0);
    denied = false;
    assert.equal((await applyCipherMediaFromDrive(request)).changed, 16);
    assert.equal(objects.size, 64);
    assert.equal((await applyCipherMediaFromDrive(request)).alreadyApplied, 16);
    assert.equal(objects.size, 64);
    assert.deepEqual(calls, [false, false, true, false, true]);
  });
}
