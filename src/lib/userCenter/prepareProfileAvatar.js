// Keep the whole image in storage. The existing circular presentation owns the crop.
const MAX_EDGE = 320;

export async function prepareProfileAvatar(file) {
  // Preserve animated images and their existing upload/rendition path.
  if (file.type === "image/gif") return file;

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) throw new Error("לא נמצאה תמונה תקינה.");
    if (width <= MAX_EDGE && height <= MAX_EDGE && file.size <= 96 * 1024) return file;
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("לא ניתן להכין את תמונת הפרופיל במכשיר הזה.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob?.size || !["image/webp", "image/png"].includes(blob.type)) {
      throw new Error("לא הצלחנו להקטין את תמונת הפרופיל. נסו תמונה אחרת.");
    }
    const extension = blob.type === "image/webp" ? "webp" : "png";
    return new File([blob], `avatar.${extension}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}
