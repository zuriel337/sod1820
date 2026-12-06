import {
  applyApprovedCipherMedia,
  CIPHER_MEDIA_DRIVE_ACTION,
  CIPHER_MEDIA_DRIVE_ARCHIVE_SIZE,
  CIPHER_MEDIA_DRIVE_ID_PATTERN,
  readApprovedCipherMedia,
} from "../../../src/lib/admin2029/adminCipherMediaBatch2029.js";

const ADMIN_ORIGINS = new Set(["https://sod1820.co.il", "https://www.sod1820.co.il", "https://sod1820.vercel.app"]);

export async function applyCipherMediaFromDrive({ isAdmin, origin, body, clientFor, fetchImpl = fetch }) {
  if (isAdmin !== true || !ADMIN_ORIGINS.has(origin)) throw new Error("admin_required");
  if (Object.keys(body).length !== 2 || body.action !== CIPHER_MEDIA_DRIVE_ACTION
    || typeof body.driveId !== "string" || !CIPHER_MEDIA_DRIVE_ID_PATTERN.test(body.driveId)) {
    throw new Error("invalid_request");
  }

  const source = new URL("https://drive.usercontent.google.com/download");
  source.search = new URLSearchParams({ id: body.driveId, export: "download", confirm: "t" }).toString();
  let archive;
  try {
    const response = await fetchImpl(source.href, {
      credentials: "omit", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || Number(response.headers.get("content-length")) !== CIPHER_MEDIA_DRIVE_ARCHIVE_SIZE) {
      await response.body?.cancel();
      throw new Error("drive_unavailable");
    }
    archive = await response.blob();
  } catch {
    throw new Error("drive_unavailable");
  }
  if (archive.size !== CIPHER_MEDIA_DRIVE_ARCHIVE_SIZE) throw new Error("archive_hash");

  const assets = await readApprovedCipherMedia(archive);
  return applyApprovedCipherMedia(clientFor(), assets, undefined, fetchImpl);
}
