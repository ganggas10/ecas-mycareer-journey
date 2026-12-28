import { useTranslation } from "react-i18next";
import { Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface RemovePhotoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  loading?: boolean;
}

export function RemovePhotoDialog({
  open,
  onOpenChange,
  onConfirm,
  loading = false,
}: RemovePhotoDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-lg font-bold text-brand-ink">
          {t("profilePhoto.removeConfirmTitle")}
        </DialogTitle>
        <DialogDescription className="mt-2 text-sm text-brand-muted">
          {t("profilePhoto.removeConfirmDesc")}
        </DialogDescription>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {t("profilePhoto.cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void onConfirm()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {t("profilePhoto.confirmRemoveButton")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
