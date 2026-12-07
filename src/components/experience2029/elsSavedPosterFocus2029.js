export async function focusSavedElsPoster(src) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.referrerPolicy = "no-referrer";
  image.src = src;
  await image.decode();
  const scale = 240 / Math.max(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  const width = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let left = width, right = 0, top = height, bottom = 0, marks = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
      const max = Math.max(r, g, b);
      if (max < 130 || max - Math.min(r, g, b) < 64 || pixels[index + 3] < 230) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y); marks++;
    }
  }
  if (marks < 8) return null;
  const padding = Math.max(8, Math.round(Math.max(right - left, bottom - top) * .2));
  left = Math.max(0, left - padding); top = Math.max(0, top - padding);
  right = Math.min(width, right + padding + 1); bottom = Math.min(height, bottom + padding + 1);
  if (right - left > width * .88 && bottom - top > height * .88) return null;
  const resolution = Math.min(1 / scale, 960 / Math.max(right - left, bottom - top));
  canvas.width = Math.max(1, Math.round((right - left) * resolution));
  canvas.height = Math.max(1, Math.round((bottom - top) * resolution));
  ctx.drawImage(image, left / scale, top / scale, (right - left) / scale, (bottom - top) / scale, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", .88);
}
