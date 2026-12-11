"use client";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/env";

/**
 * Re-draw every photo in the browser (max 2000px, WebP). Besides keeping pages fast, this drops all
 * embedded camera data — GPS position, date, phone model — because only the pixels are copied.
 */
export async function compressImage(file: File, maxSide = 2000, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
    if (blob) return blob;
    const jpeg = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    return jpeg ?? file;
  } catch {
    return file;
  }
}

export async function uploadToStorage(propertyId: string, body: Blob, ext: string) {
  const supabase = createClient();
  const path = `${propertyId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, body, {
    contentType: body.type || undefined,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export function extFor(blob: Blob, fallbackName: string) {
  if (blob.type === "image/webp") return "webp";
  if (blob.type === "image/jpeg") return "jpg";
  if (blob.type === "image/png") return "png";
  if (blob.type === "application/pdf") return "pdf";
  return (fallbackName.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
}
