import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type ProfileAvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export interface ProfileAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: ProfileAvatarSize;
  className?: string;
  ring?: boolean;
}

const SIZE_CLASSES: Record<ProfileAvatarSize, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-7 w-7 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
  "2xl": "h-24 w-24 text-3xl",
};

export function getAvatarInitials(name?: string | null): string {
  const clean = (name ?? "").trim();
  if (!clean) return "MC";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase() || "MC";
}

export function ProfileAvatar({
  src,
  name,
  size = "md",
  className,
  ring = false,
}: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const initials = getAvatarInitials(name);
  const showImage = Boolean(src && src.trim().length > 0 && !imgFailed);

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none",
        showImage
          ? "bg-muted"
          : "bg-gradient-to-br from-brand-navy to-brand-teal font-extrabold text-white",
        ring && "ring-2 ring-brand-teal/40 ring-offset-2 ring-offset-background",
        SIZE_CLASSES[size],
        className,
      )}
      aria-label={name || "User avatar"}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={name || "Profile photo"}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}
