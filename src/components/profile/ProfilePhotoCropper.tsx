import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Move, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UploadProgressIndicator } from "@/components/profile/UploadProgressIndicator";
import { ProfilePhotoPreview } from "@/components/profile/ProfilePhotoPreview";
import {
  clampCropOffsets,
  cropAndOptimizeProfilePhoto,
  type CropTransform,
} from "@/services/profile-photo.service";

interface ProfilePhotoCropperProps {
  open: boolean;
  imageSrc: string | null;
  userName: string;
  isUploading: boolean;
  uploadProgress: number;
  onCancel: () => void;
  onSave: (result: {
    blob: Blob;
    contentType: "image/webp" | "image/jpeg";
    extension: "webp" | "jpg";
  }) => Promise<void>;
}

const VIEWPORT_SIZE = 240;

export function ProfilePhotoCropper({
  open,
  imageSrc,
  userName,
  isUploading,
  uploadProgress,
  onCancel,
  onSave,
}: ProfilePhotoCropperProps) {
  const { t } = useTranslation();
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, startOffsetX: 0, startOffsetY: 0 });

  useEffect(() => {
    if (!open || !imageSrc) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setPreviewDataUrl(null);
  }, [open, imageSrc]);

  const baseScale =
    naturalSize.width > 0 && naturalSize.height > 0
      ? Math.max(VIEWPORT_SIZE / naturalSize.width, VIEWPORT_SIZE / naturalSize.height)
      : 1;
  const dispW = naturalSize.width * baseScale * zoom;
  const dispH = naturalSize.height * baseScale * zoom;

  // Generate live circular preview thumbnail whenever zoom/offset settles
  useEffect(() => {
    if (!open || !imageSrc || naturalSize.width === 0) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const transform: CropTransform = {
          offsetX: offset.x,
          offsetY: offset.y,
          zoom,
          viewportSize: VIEWPORT_SIZE,
          naturalWidth: naturalSize.width,
          naturalHeight: naturalSize.height,
        };
        const { blob } = await cropAndOptimizeProfilePhoto(imageSrc, transform);
        if (!active) return;
        const nextUrl = URL.createObjectURL(blob);
        setPreviewDataUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      } catch {
        // Ignore transient preview errors
      }
    }, 80);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, imageSrc, zoom, offset.x, offset.y, naturalSize.width, naturalSize.height]);

  useEffect(() => {
    return () => {
      if (previewDataUrl) URL.revokeObjectURL(previewDataUrl);
    };
  }, [previewDataUrl]);

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    const nextOffset = clampCropOffsets({
      offsetX: offset.x,
      offsetY: offset.y,
      zoom: clampedZoom,
      viewportSize: VIEWPORT_SIZE,
      naturalWidth: naturalSize.width,
      naturalHeight: naturalSize.height,
    });
    setOffset({ x: nextOffset.offsetX, y: nextOffset.offsetY });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isUploading || processing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    const clamped = clampCropOffsets({
      offsetX: dragStartRef.current.startOffsetX + dx,
      offsetY: dragStartRef.current.startOffsetY + dy,
      zoom,
      viewportSize: VIEWPORT_SIZE,
      naturalWidth: naturalSize.width,
      naturalHeight: naturalSize.height,
    });
    setOffset({ x: clamped.offsetX, y: clamped.offsetY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleConfirmSave = async () => {
    if (!imageSrc || naturalSize.width === 0) return;
    setProcessing(true);
    try {
      const result = await cropAndOptimizeProfilePhoto(imageSrc, {
        offsetX: offset.x,
        offsetY: offset.y,
        zoom,
        viewportSize: VIEWPORT_SIZE,
        naturalWidth: naturalSize.width,
        naturalHeight: naturalSize.height,
      });
      await onSave(result);
    } finally {
      setProcessing(false);
    }
  };

  const busy = isUploading || processing;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && !busy && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogTitle>{t("profilePhoto.cropTitle")}</DialogTitle>
        <DialogDescription>{t("profilePhoto.cropHint")}</DialogDescription>

        <div className="mt-4 space-y-4">
          {/* Interactive Circular Crop Viewport */}
          <div className="flex flex-col items-center gap-2">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
              className="relative overflow-hidden rounded-2xl border border-border bg-slate-900 touch-none select-none cursor-grab active:cursor-grabbing"
            >
              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={t("profilePhoto.preview")}
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                  }}
                  style={{
                    width: dispW || VIEWPORT_SIZE,
                    height: dispH || VIEWPORT_SIZE,
                    left: (VIEWPORT_SIZE - (dispW || VIEWPORT_SIZE)) / 2 + offset.x,
                    top: (VIEWPORT_SIZE - (dispH || VIEWPORT_SIZE)) / 2 + offset.y,
                    maxWidth: "none",
                  }}
                  className="pointer-events-none absolute"
                />
              )}

              {/* Circular crop mask overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white shadow-[0_0_0_9999px_rgba(10,15,29,0.62)]"
              />
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
              <Move className="h-3.5 w-3.5 text-brand-teal" />
              {t("profilePhoto.dragHint")}
            </p>
          </div>

          {/* Zoom Controls */}
          <div className="space-y-2 rounded-xl border border-border bg-brand-surface p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-ink">
              <span>{t("profilePhoto.zoomLabel")}</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-brand-teal">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  title={t("profilePhoto.resetPosition")}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-brand-muted hover:bg-muted hover:text-brand-ink"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t("profilePhoto.resetPosition")}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={busy || zoom <= 1}
                onClick={() => handleZoomChange(zoom - 0.15)}
                aria-label={t("profilePhoto.zoomOut")}
                className="rounded-lg border border-border bg-card p-1.5 text-brand-ink hover:bg-muted disabled:opacity-40"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                disabled={busy}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                aria-label={t("profilePhoto.zoomLabel")}
                className="h-2 flex-1 cursor-pointer accent-brand-teal"
              />
              <button
                type="button"
                disabled={busy || zoom >= 3}
                onClick={() => handleZoomChange(zoom + 0.15)}
                aria-label={t("profilePhoto.zoomIn")}
                className="rounded-lg border border-border bg-card p-1.5 text-brand-ink hover:bg-muted disabled:opacity-40"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Live Circular Preview */}
          <ProfilePhotoPreview
            src={previewDataUrl || imageSrc}
            name={userName}
            subtitle={t("profilePhoto.optimizedInfo")}
          />

          {busy && <UploadProgressIndicator progress={isUploading ? uploadProgress : 10} />}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
              {t("profilePhoto.cancel")}
            </Button>
            <Button
              type="button"
              variant="teal"
              onClick={() => void handleConfirmSave()}
              disabled={busy || naturalSize.width === 0}
            >
              {t("profilePhoto.savePhoto")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
