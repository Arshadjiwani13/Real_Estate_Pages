"use client";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/env";

const isHeicFile = (f: File) => /image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

/** True for anything the photo uploader should accept, including iPhone HEIC files that some computers label with no type. */
export const isPhotoFile = (f: File) => f.type.startsWith("image/") || /\.(hei[cf]|jpe?g|png|webp|avif)$/i.test(f.name);

/** Most browsers other than Safari cannot read HEIC, so it is converted with a WebAssembly decoder loaded only when needed. */
async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (e) {
    if (!isHeicFile(file)) throw e;
    const { heicTo } = await import("heic-to/next");
    return heicTo({ blob: file, type: "bitmap" });
  }
}

/**
 * Re-draw every photo in the browser (max 2000px, WebP). Besides keeping pages fast, this drops all
 * embedded camera data — GPS position, date, phone model — because only the pixels are copied.
 * A photo that cannot be read is refused rather than uploaded as it is, so camera data never reaches the site.
 */
export async function compressImage(file: File, maxSide = 2000, quality = 0.82): Promise<Blob> {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await decode(file);
  } catch {
    throw new Error(`Could not read ${file.name}. Save it as JPEG (or on iPhone: Settings → Camera → Formats → Most Compatible) and try again.`);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
  if (blob && blob.type === "image/webp") return blob;
  const jpeg = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
  if (!jpeg) throw new Error(`Could not process ${file.name}.`);
  return jpeg;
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

export const DOCS_BUCKET = "property-docs";

/** Uploads to the private documents bucket. Returns the storage path (there is no public link). */
export async function uploadDoc(propertyId: string, body: Blob, ext: string) {
  const supabase = createClient();
  const rand = crypto.getRandomValues(new Uint32Array(2)).join("");
  const path = `${propertyId}/${Date.now()}-${rand}.${ext}`;
  const { error } = await supabase.storage.from(DOCS_BUCKET).upload(path, body, { contentType: body.type || undefined, upsert: false });
  if (error) throw new Error(/bucket not found/i.test(error.message) ? "One-time setup needed: run supabase/migrations/0005_land_records.sql." : error.message);
  return path;
}
