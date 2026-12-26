import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";

export function AdminRoute() {
  const { t } = useTranslation();
  const { userId, isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!userId) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container py-16">
        <ErrorState title={t("nav.admin")} message={t("status.forbiddenAdmin")} />
      </div>
    );
  }

  return <Outlet />;
}
