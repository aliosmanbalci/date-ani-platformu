import imageCompression from "browser-image-compression";
import { getSupabase } from "./supabase/client";
import { MAX_FILE_BYTES, MEDIA_BUCKET } from "./constants";

const VIDEO_EXT = /\.(mp4|mov|webm|m4v|3gp|mkv)$/i;

export function isVideoPath(path: string): boolean {
  return VIDEO_EXT.test(path);
}

function extFor(file: File): string {
  const fromName = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (fromName) return fromName;
  const fromType = file.type.split("/")[1];
  return fromType || "bin";
}

/** Fotoğrafları yüklemeden önce küçültür (Storage kotasını ve yükleme süresini korur). */
async function prepareFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (file.size < 600 * 1024) return file;
  try {
    const out = await imageCompression(file, {
      maxSizeMB: 1.8,
      maxWidthOrHeight: 2400,
      useWebWorker: true,
      initialQuality: 0.85,
    });
    return new File([out], file.name, { type: out.type || file.type });
  } catch {
    return file; // HEIC vb. çözülemezse orijinali yükle
  }
}

export function validateFile(file: File): string | null {
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    return `"${file.name}" bir fotoğraf ya da video değil.`;
  }
  if (file.type.startsWith("video/") && file.size > MAX_FILE_BYTES) {
    return `"${file.name}" 50 MB'tan büyük. Daha kısa bir video seçebilirsin.`;
  }
  return null;
}

/** Tek dosyayı yükler ve Storage yolunu döner: {workspace}/{memory}/{dosya} */
export async function uploadMemoryFile(workspaceId: string, memoryId: string, file: File): Promise<string> {
  const prepared = await prepareFile(file);
  if (prepared.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" 50 MB'tan büyük.`);
  }
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${workspaceId}/${memoryId}/${Date.now()}-${rand}.${extFor(prepared)}`;
  const { error } = await getSupabase()
    .storage.from(MEDIA_BUCKET)
    .upload(path, prepared, { contentType: prepared.type, cacheControl: "31536000", upsert: false });
  if (error) throw error;
  return path;
}

export async function deleteMemoryFiles(paths: string[]): Promise<void> {
  if (!paths.length) return;
  await getSupabase().storage.from(MEDIA_BUCKET).remove(paths);
}

/** Özel bucket'taki dosyalar için toplu, süreli (6 saat) imzalı URL üretir. */
export async function signPaths(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await getSupabase()
    .storage.from(MEDIA_BUCKET)
    .createSignedUrls(paths, 60 * 60 * 6);
  if (error) throw error;
  const map: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  }
  return map;
}
