import { useTranslation } from "react-i18next";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";

interface ProfilePhotoPreviewProps {
  src: string | null;
  name: string;
  subtitle?: string;
}

export function ProfilePhotoPreview({ src, name, subtitle }: ProfilePhotoPreviewProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-border bg-brand-surface p-3.5">
      <ProfileAvatar src={src} name={name} size="lg" ring />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-brand-teal">
          {t("profilePhoto.preview")}
        </p>
        <p className="truncate text-sm font-bold text-brand-ink">{name || "Member"}</p>
        {subtitle && <p className="truncate text-xs text-brand-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
