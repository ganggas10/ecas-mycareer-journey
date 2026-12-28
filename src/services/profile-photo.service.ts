import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type { UserProfile } from "@/types/auth";

export const PROFILE_PHOTO_BUCKET = "profile-photos";
const LEGACY_AVATAR_BUCKET = "avatars";
export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PROFILE_PHOTO_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const OUTPUT_SIZE_PX = 512;

export type ProfilePhotoErrorCode =
  | "UNSUPPORTED_FILE_FORMAT"
  | "FILE_TOO_LARGE"
  | "IMAGE_PROCESSING_FAILED"
  | "UPLOAD_FAILED"
  | "REMOVE_FAILED";

export class ProfilePhotoError extends Error {
  code: ProfilePhotoErrorCode;

  constructor(code: ProfilePhotoErrorCode, message?: string) {
    super(message || code);
    this.name = "ProfilePhotoError";
    this.code = code;
  }
}

export interface CropTransform {
  offsetX: number;
  offsetY: number;
  zoom: number;
  viewportSize: number;
  naturalWidth: number;
  naturalHeight: number;
}

export function validateProfilePhotoFile(file: File): void {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const validMime = ALLOWED_PROFILE_PHOTO_MIMES.has(file.type.toLowerCase());
  const validExt = ALLOWED_EXTENSIONS.has(ext);
  if (!validMime || !validExt) {
    throw new ProfilePhotoError("UNSUPPORTED_FILE_FORMAT");
  }
  if (file.size > MAX_PROFILE_PHOTO_BYTES) {
    throw new ProfilePhotoError("FILE_TOO_LARGE");
  }
}

export function clampCropOffsets(params: {
  offsetX: number;
  offsetY: number;
  zoom: number;
  viewportSize: number;
  naturalWidth: number;
  naturalHeight: number;
}): { offsetX: number; offsetY: number } {
  const { offsetX, offsetY, zoom, viewportSize, naturalWidth, naturalHeight } = params;
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { offsetX: 0, offsetY: 0 };
  }
  const baseScale = Math.max(viewportSize / naturalWidth, viewportSize / naturalHeight);
  const dispW = naturalWidth * baseScale * zoom;
  const dispH = naturalHeight * baseScale * zoom;
  const maxX = Math.max(0, (dispW - viewportSize) / 2);
  const maxY = Math.max(0, (dispH - viewportSize) / 2);
  return {
    offsetX: Math.min(maxX, Math.max(-maxX, offsetX)),
    offsetY: Math.min(maxY, Math.max(-maxY, offsetY)),
  };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ProfilePhotoError("IMAGE_PROCESSING_FAILED"));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Renders the circular-viewport 1:1 cropped region onto a 512x512 canvas
 * and encodes as an optimized WebP (or JPEG fallback) Blob.
 */
export async function cropAndOptimizeProfilePhoto(
  imageSrc: string,
  crop: CropTransform,
): Promise<{ blob: Blob; contentType: "image/webp" | "image/jpeg"; extension: "webp" | "jpg" }> {
  const img = await loadHtmlImage(imageSrc);
  const { viewportSize, zoom } = crop;
  const naturalWidth = img.naturalWidth || crop.naturalWidth;
  const naturalHeight = img.naturalHeight || crop.naturalHeight;

  const clamped = clampCropOffsets({
    offsetX: crop.offsetX,
    offsetY: crop.offsetY,
    zoom,
    viewportSize,
    naturalWidth,
    naturalHeight,
  });

  const baseScale = Math.max(viewportSize / naturalWidth, viewportSize / naturalHeight);
  const totalScale = baseScale * zoom;
  const dispW = naturalWidth * totalScale;
  const dispH = naturalHeight * totalScale;
  const imgLeft = (viewportSize - dispW) / 2 + clamped.offsetX;
  const imgTop = (viewportSize - dispH) / 2 + clamped.offsetY;

  const srcX = Math.max(0, -imgLeft / totalScale);
  const srcY = Math.max(0, -imgTop / totalScale);
  const srcSize = Math.min(naturalWidth - srcX, naturalHeight - srcY, viewportSize / totalScale);

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE_PX;
  canvas.height = OUTPUT_SIZE_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new ProfilePhotoError("IMAGE_PROCESSING_FAILED");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, OUTPUT_SIZE_PX, OUTPUT_SIZE_PX);

  const webpBlob = await canvasToBlob(canvas, "image/webp", 0.86);
  if (webpBlob && webpBlob.type === "image/webp") {
    if (webpBlob.size > MAX_PROFILE_PHOTO_BYTES) {
      throw new ProfilePhotoError("FILE_TOO_LARGE");
    }
    return { blob: webpBlob, contentType: "image/webp", extension: "webp" };
  }

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.88);
  if (!jpegBlob) {
    throw new ProfilePhotoError("IMAGE_PROCESSING_FAILED");
  }
  if (jpegBlob.size > MAX_PROFILE_PHOTO_BYTES) {
    throw new ProfilePhotoError("FILE_TOO_LARGE");
  }
  return { blob: jpegBlob, contentType: "image/jpeg", extension: "jpg" };
}

function resolveStorageRefFromUrl(url: string | null | undefined): { bucket: string; path: string } | null {
  if (!url) return null;
  const markers = [
    `/storage/v1/object/public/${PROFILE_PHOTO_BUCKET}/`,
    `/storage/v1/object/public/${LEGACY_AVATAR_BUCKET}/`,
  ];
  for (const marker of markers) {
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const bucket = marker.includes(PROFILE_PHOTO_BUCKET)
        ? PROFILE_PHOTO_BUCKET
        : LEGACY_AVATAR_BUCKET;
      const rawPath = url.slice(idx + marker.length).split("?")[0];
      if (rawPath) {
        return { bucket, path: decodeURIComponent(rawPath) };
      }
    }
  }
  return null;
}

function generateUniqueId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const profilePhotoService = {
  /**
   * Uploads the optimized photo to `profile-photos/{user_id}/profile-{unique_id}.webp`,
   * updates `profiles.avatar_url` and `profiles.avatar_path`, and ONLY AFTER both succeed
   * removes the previous storage file so the user never loses their active photo on failure.
   */
  async uploadAndReplacePhoto(params: {
    userId: string;
    blob: Blob;
    contentType: "image/webp" | "image/jpeg";
    extension: "webp" | "jpg";
    previousAvatarPath?: string | null;
    previousAvatarUrl?: string | null;
    onProgress?: (percent: number) => void;
  }): Promise<UserProfile> {
    const {
      userId,
      blob,
      contentType,
      extension,
      previousAvatarPath,
      previousAvatarUrl,
      onProgress,
    } = params;

    if (!ALLOWED_PROFILE_PHOTO_MIMES.has(contentType)) {
      throw new ProfilePhotoError("UNSUPPORTED_FILE_FORMAT");
    }
    if (blob.size > MAX_PROFILE_PHOTO_BYTES) {
      throw new ProfilePhotoError("FILE_TOO_LARGE");
    }

    const client = getSupabaseClient();
    const uniqueId = generateUniqueId();
    const newPath = `${userId}/profile-${uniqueId}.${extension}`;

    onProgress?.(20);

    // 1. Upload new optimized photo to Supabase Storage
    const { error: uploadErr } = await client.storage
      .from(PROFILE_PHOTO_BUCKET)
      .upload(newPath, blob, {
        contentType,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadErr) {
      throw new ProfilePhotoError("UPLOAD_FAILED", uploadErr.message);
    }

    onProgress?.(60);

    const { data: publicUrlData } = client.storage
      .from(PROFILE_PHOTO_BUCKET)
      .getPublicUrl(newPath);
    const newUrl = publicUrlData.publicUrl;

    // 2. Persist new avatar_url & avatar_path on profiles
    const { data: updatedProfile, error: dbErr } = await client
      .from("profiles")
      .update({
        avatar_url: newUrl,
        avatar_path: newPath,
      })
      .eq("id", userId)
      .select("*")
      .single();

    if (dbErr) {
      // Roll back the newly uploaded orphan file; keep the old photo intact!
      await client.storage.from(PROFILE_PHOTO_BUCKET).remove([newPath]);
      throw new ProfilePhotoError("UPLOAD_FAILED", dbErr.message);
    }

    onProgress?.(85);

    // 3. ONLY AFTER new upload + DB update succeeded, clean up old unused photo
    const oldRef = previousAvatarPath
      ? { bucket: PROFILE_PHOTO_BUCKET, path: previousAvatarPath }
      : resolveStorageRefFromUrl(previousAvatarUrl);

    if (oldRef && oldRef.path !== newPath && oldRef.path.startsWith(`${userId}/`)) {
      // Cleanup is best-effort after commit so a missing historical object never fails a saved photo
      await client.storage.from(oldRef.bucket).remove([oldRef.path]);
    }

    await rewardService.tryClaimVerifiedXp("profile_complete", null);
    onProgress?.(100);

    return updatedProfile as UserProfile;
  },

  /**
   * Deletes the current photo from Supabase Storage FIRST, then clears
   * `avatar_url` and `avatar_path` to NULL on `profiles`.
   * If storage deletion fails, throws an error and never fakes success.
   */
  async removePhoto(params: {
    userId: string;
    currentAvatarPath?: string | null;
    currentAvatarUrl?: string | null;
  }): Promise<UserProfile> {
    const { userId, currentAvatarPath, currentAvatarUrl } = params;
    const client = getSupabaseClient();

    const targetRef = currentAvatarPath
      ? { bucket: PROFILE_PHOTO_BUCKET, path: currentAvatarPath }
      : resolveStorageRefFromUrl(currentAvatarUrl);

    if (targetRef && targetRef.path.startsWith(`${userId}/`)) {
      const { error: removeErr } = await client.storage
        .from(targetRef.bucket)
        .remove([targetRef.path]);

      if (removeErr) {
        throw new ProfilePhotoError("REMOVE_FAILED", removeErr.message);
      }
    }

    const { data: updatedProfile, error: dbErr } = await client
      .from("profiles")
      .update({
        avatar_url: null,
        avatar_path: null,
      })
      .eq("id", userId)
      .select("*")
      .single();

    if (dbErr) {
      throw new ProfilePhotoError("REMOVE_FAILED", dbErr.message);
    }

    return updatedProfile as UserProfile;
  },
};
