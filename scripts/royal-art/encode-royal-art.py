"""Turn the renderer's linear light into WebP pictures: encode-royal-art.py <in.raw> <out.webp> <size> [exposure] [quality]"""
import sys
import numpy as np
from PIL import Image

src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
exposure = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
quality = int(sys.argv[5]) if len(sys.argv) > 5 else 84
w, h = np.fromfile(src, np.int32, 2)
px = np.fromfile(src, np.float32, offset=8).reshape(h, w, 4)
a = px[..., 3:4]
c = np.where(a > 0, px[..., :3] / np.maximum(a, 1e-4), 0) * exposure
# filmic curve per channel (Narkowicz), then sRGB
c = np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - 0.055)
im = Image.fromarray((np.concatenate([c, a], -1) * 255 + 0.5).astype(np.uint8), "RGBA")
if size != w:
    pre = np.asarray(im).astype(np.float32); pre[..., :3] *= pre[..., 3:4] / 255
    chans = [Image.fromarray(pre[..., i]).resize((size, round(size * h / w)), Image.LANCZOS) for i in range(4)]
    r = np.stack([np.asarray(x) for x in chans], -1); al = np.clip(r[..., 3:4], 0, 255)
    r[..., :3] = np.where(al > .5, r[..., :3] * 255 / np.maximum(al, .5), 0)
    im = Image.fromarray(np.clip(np.concatenate([r[..., :3], al], -1) + .5, 0, 255).astype(np.uint8), "RGBA")
im.save(out, "WEBP", quality=quality, alpha_quality=92, method=6)
print(out, im.size, __import__("os").path.getsize(out))
