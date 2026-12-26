import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Loader2, Lock, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  projectService,
  validateSubmissionFile,
  type UploadedSubmissionFile,
} from "@/services/project.service";

interface FileUploaderProps {
  userId: string;
  projectId: string;
  files: UploadedSubmissionFile[];
  onChange: (files: UploadedSubmissionFile[]) => void;
  disabled?: boolean;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileUploader({
  userId,
  projectId,
  files,
  onChange,
  disabled,
}: FileUploaderProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;
    setErrorMsg(null);
    setUploading(true);

    try {
      const uploaded: UploadedSubmissionFile[] = [];
      for (const file of selected) {
        const validation = validateSubmissionFile(file);
        if (!validation.valid) {
          setErrorMsg(
            validation.errorCode === "size"
              ? t("projects.fileSizeError")
              : t("projects.fileTypeError"),
          );
          continue;
        }
        const saved = await projectService.uploadSubmissionFile(userId, projectId, file);
        uploaded.push(saved);
      }

      if (uploaded.length > 0) {
        onChange([...files, ...uploaded]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("status.errorGeneric");
      if (msg === "FILE_TOO_LARGE") {
        setErrorMsg(t("projects.fileSizeError"));
      } else if (msg === "INVALID_FILE_TYPE") {
        setErrorMsg(t("projects.fileTypeError"));
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleRemove = (pathToRemove: string) => {
    onChange(files.filter((f) => f.path !== pathToRemove));
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-dashed border-border bg-slate-50/70 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-brand-ink">
              {t("projects.fileUploadLabel")}
            </p>
            <p className="flex items-start gap-1.5 text-xs text-brand-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-navy" />
              <span>{t("projects.fileUploadHint")}</span>
            </p>
          </div>

          <div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,application/pdf,image/jpeg,image/png,image/webp,application/zip"
              className="hidden"
              onChange={handleFileChange}
              disabled={disabled || uploading}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("projects.uploadingFile")}
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  {t("projects.chooseFiles")}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file) => (
            <li
              key={file.path}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-white px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate font-medium text-brand-ink">{file.name}</span>
                {file.size > 0 && (
                  <span className="shrink-0 text-brand-muted">({formatBytes(file.size)})</span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled}
                onClick={() => handleRemove(file.path)}
                aria-label={t("projects.removeFile")}
              >
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
