import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export function CompanyRoute() {
  const { userId, isCompany, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!userId) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Strict single-role isolation: Admins manage companies via /admin/companies, not Company Portal
  if (isAdmin) {
    return <Navigate to="/admin/companies" replace />;
  }

  if (!isCompany) {
    return <Navigate to="/company/register" replace />;
  }

  return <Outlet />;
}
