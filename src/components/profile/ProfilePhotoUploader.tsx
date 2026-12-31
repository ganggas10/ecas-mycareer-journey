import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertCircle, Camera, CheckCircle2, Info, Trash2, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { ProfilePhotoCropper } from "@/components/profile/ProfilePhotoCropper";
import { RemovePhotoDialog } from "@/components/profile/RemovePhotoDialog";
import { UploadProgressIndicator } from "@/components/profile/UploadProgressIndicator";
import { useAuth } from "@/hooks/useAuth";
import {
  ProfilePhotoError,
  profilePhotoService,
  validateProfilePhotoFile,
} from "@/services/profile-photo.service";

interface ProfilePhotoUploaderProps {
  compact?: boolean;
  onUpdated?: () => void;
}

export function ProfilePhotoUploader({ compact = false, onUpdated }: ProfilePhotoUploaderProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { userId, email, profile, refreshAuth } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSrc, setSelectedSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const displayName = profile?.full_name || email?.split("@")[0] || "Member";
  const hasPhoto = Boolean(profile?.avatar_url);

  useEffect(() => {
    return () => {
      if (selectedSrc) URL.revokeObjectURL(selectedSrc);
    };
  }, [selectedSrc]);

  const invalidateAllAvatarConsumers = async () => {
    await refreshAuth();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["profile"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
      queryClient.invalidateQueries({ queryKey: ["rewards"] }),
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
    ]);
    onUpdated?.();
  };

  const mapPhotoError = (err: unknown): string => {
    if (err instanceof ProfilePhotoError) {
      if (err.code === "UNSUPPORTED_FILE_FORMAT") return t("profilePhoto.unsupportedFileFormat");
      if (err.code === "FILE_TOO_LARGE") return t("profilePhoto.fileTooLarge");
      if (err.code === "REMOVE_FAILED") return t("profilePhoto.removeFailed");
      return t("profilePhoto.uploadFailed");
    }
    return t("profilePhoto.uploadFailed");
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    e.target.value = "";
    if (!file) return;

    setFeedback(null);
    try {
      validateProfilePhotoFile(file);
      if (selectedSrc) URL.revokeObjectURL(selectedSrc);
      const objectUrl = URL.createObjectURL(file);
      setSelectedSrc(objectUrl);
      setCropOpen(true);
    } catch (err) {
      setFeedback({ type: "error", text: mapPhotoError(err) });
    }
  };

  const handleCloseCropper = () => {
    setCropOpen(false);
    if (selectedSrc) {
      URL.revokeObjectURL(selectedSrc);
      setSelectedSrc(null);
    }
    setUploadProgress(0);
  };

  const handleSaveCroppedPhoto = async (result: {
    blob: Blob;
    contentType: "image/webp" | "image/jpeg";
    extension: "webp" | "jpg";
  }) => {
    if (!userId) return;
    setUploading(true);
    setUploadProgress(10);
    setFeedback(null);
    try {
      await profilePhotoService.uploadAndReplacePhoto({
        userId,
        blob: result.blob,
        contentType: result.contentType,
        extension: result.extension,
        previousAvatarPath: profile?.avatar_path ?? null,
        previousAvatarUrl: profile?.avatar_url ?? null,
        onProgress: (pct) => setUploadProgress(pct),
      });
      await invalidateAllAvatarConsumers();
      handleCloseCropper();
      setFeedback({ type: "success", text: t("profilePhoto.uploadSuccessful") });
    } catch (err) {
      handleCloseCropper();
      setFeedback({ type: "error", text: mapPhotoError(err) });
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!userId) return;
    setRemoving(true);
    setFeedback(null);
    try {
      await profilePhotoService.removePhoto({
        userId,
        currentAvatarPath: profile?.avatar_path ?? null,
        currentAvatarUrl: profile?.avatar_url ?? null,
      });
      await invalidateAllAvatarConsumers();
      setRemoveOpen(false);
      setFeedback({ type: "success", text: t("profilePhoto.photoRemovedSuccessfully") });
    } catch (err) {
      setRemoveOpen(false);
      setFeedback({ type: "error", text: mapPhotoError(err) });
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Card>
        <CardContent className={compact ? "space-y-4 p-5" : "space-y-4 p-6"}>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative">
              <ProfileAvatar
                src={profile?.avatar_url}
                name={displayName}
                size={compact ? "lg" : "xl"}
                ring
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || removing}
                aria-label={hasPhoto ? t("profilePhoto.changePhoto") : t("profilePhoto.uploadPhoto")}
                title={hasPhoto ? t("profilePhoto.changePhoto") : t("profilePhoto.uploadPhoto")}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-brand-teal text-white shadow-sm transition hover:bg-brand-teal/90 disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="text-base font-bold text-brand-navy">
                  {t("profilePhoto.sectionTitle")}
                </h2>
                <p className="text-xs text-brand-muted">{t("profilePhoto.sectionSubtitle")}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="navy"
                  disabled={uploading || removing}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {hasPhoto ? t("profilePhoto.changePhoto") : t("profilePhoto.uploadPhoto")}
                </Button>

                {hasPhoto && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={uploading || removing}
                    onClick={() => setRemoveOpen(true)}
                    className="border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t("profilePhoto.removePhoto")}
                  </Button>
                )}
              </div>

              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-brand-muted break-words">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-teal" />
                <span>{t("profilePhoto.formatInfo")}</span>
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleFileSelected}
              className="hidden"
            />
          </div>

          {uploading && !cropOpen && <UploadProgressIndicator progress={uploadProgress} />}

          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={
                feedback.type === "success"
                  ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800"
                  : "flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              }
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <ProfilePhotoCropper
        open={cropOpen}
        imageSrc={selectedSrc}
        userName={displayName}
        isUploading={uploading}
        uploadProgress={uploadProgress}
        onCancel={handleCloseCropper}
        onSave={handleSaveCroppedPhoto}
      />

      <RemovePhotoDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        onConfirm={handleConfirmRemove}
        loading={removing}
      />
    </>
  );
}
