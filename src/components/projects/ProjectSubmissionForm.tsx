import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileUploader } from "@/components/projects/FileUploader";
import { useSubmitProject } from "@/hooks/useProjects";
import {
  parseSubmissionFiles,
  type ProjectSubmissionRow,
  type UploadedSubmissionFile,
} from "@/services/project.service";

interface ProjectSubmissionFormProps {
  userId: string;
  projectId: string;
  editableSubmission?: ProjectSubmissionRow | null;
  onSuccess?: () => void;
}

export function ProjectSubmissionForm({
  userId,
  projectId,
  editableSubmission,
  onSuccess,
}: ProjectSubmissionFormProps) {
  const { t } = useTranslation();
  const submitMutation = useSubmitProject(userId, projectId);
  const [files, setFiles] = useState<UploadedSubmissionFile[]>(() =>
    editableSubmission ? parseSubmissionFiles(editableSubmission.file_urls) : [],
  );
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const schema = z.object({
    submissionText: z
      .string()
      .trim()
      .min(20, t("projects.submissionTextMinError")),
    externalUrl: z
      .string()
      .trim()
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        { message: t("projects.invalidUrlError") },
      ),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      submissionText: editableSubmission?.submission_text ?? "",
      externalUrl: editableSubmission?.external_url ?? "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setFeedbackBanner(null);
    try {
      await submitMutation.mutateAsync({
        submissionId: editableSubmission?.id,
        submissionText: values.submissionText,
        externalUrl: values.externalUrl || null,
        files,
      });
      setFeedbackBanner({
        type: "success",
        text: editableSubmission
          ? t("projects.resubmitSuccess")
          : t("projects.submitSuccess"),
      });
      onSuccess?.();
    } catch (err) {
      setFeedbackBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="submissionText">{t("projects.submissionTextLabel")}</Label>
        <Textarea
          id="submissionText"
          rows={5}
          placeholder={t("projects.submissionTextPlaceholder")}
          {...register("submissionText")}
        />
        {errors.submissionText && (
          <p className="text-xs text-red-600">{errors.submissionText.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="externalUrl">{t("projects.externalUrlLabel")}</Label>
        <Input
          id="externalUrl"
          type="url"
          placeholder={t("projects.externalUrlPlaceholder")}
          {...register("externalUrl")}
        />
        {errors.externalUrl && (
          <p className="text-xs text-red-600">{errors.externalUrl.message}</p>
        )}
      </div>

      <FileUploader
        userId={userId}
        projectId={projectId}
        files={files}
        onChange={setFiles}
        disabled={submitMutation.isPending}
      />

      {feedbackBanner && (
        <div
          className={
            feedbackBanner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
              : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {feedbackBanner.type === "success" && (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedbackBanner.text}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={submitMutation.isPending}>
          {submitMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("projects.submitting")}
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              {editableSubmission
                ? t("projects.resubmitButton")
                : t("projects.submitButton")}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
