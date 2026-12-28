import { useTranslation } from "react-i18next";
import { ExternalLink, Video } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VideoPlayerWrapperProps {
  videoUrl: string | null;
  title: string;
}

function toSafeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

    if (
      parsed.hostname.includes("youtube.com") &&
      parsed.searchParams.get("v")
    ) {
      return `https://www.youtube.com/embed/${encodeURIComponent(parsed.searchParams.get("v")!)}`;
    }
    if (parsed.hostname === "youtu.be" && parsed.pathname.length > 1) {
      return `https://www.youtube.com/embed/${encodeURIComponent(parsed.pathname.slice(1))}`;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function VideoPlayerWrapper({ videoUrl, title }: VideoPlayerWrapperProps) {
  const { t } = useTranslation();

  if (!videoUrl) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-slate-50 px-6 py-8 text-center">
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
          <Video className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-brand-ink">{t("learning.videoTitle")}</p>
        <p className="mt-1 max-w-md text-xs text-brand-muted">{t("learning.noVideoNote")}</p>
      </div>
    );
  }

  const embedUrl = toSafeEmbedUrl(videoUrl);

  if (embedUrl) {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <div className="aspect-video w-full bg-black">
          <iframe
            src={embedUrl}
            title={title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-brand-surface px-4 py-2.5 text-xs">
          <span className="font-medium text-brand-muted">{title}</span>
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t("learning.openExternalVideo")}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Video className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-brand-ink">{t("learning.videoTitle")}</p>
          <p className="text-xs text-brand-muted">{title}</p>
        </div>
      </div>
      <Button asChild size="sm" variant="outline">
        <a href={videoUrl} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" />
          {t("learning.openExternalVideo")}
        </a>
      </Button>
    </div>
  );
}
