import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface ProtectedRouteProps {
  requireOnboarding?: boolean;
}

export function ProtectedRoute({ requireOnboarding = true }: ProtectedRouteProps) {
  const { userId, profile, isAdmin, isCompany, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!userId) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Strict single-role isolation: Admin and Company accounts stay inside their own portals
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (isCompany) {
    return <Navigate to="/company" replace />;
  }

  // Safely redirect authenticated learners with missing or incomplete onboarding profile
  if (
    requireOnboarding &&
    (!profile || !profile.onboarding_completed) &&
    location.pathname !== "/onboarding"
  ) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
