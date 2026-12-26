import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboard.service";
import { useAuth } from "@/hooks/useAuth";

export function useDashboard() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["dashboard", userId],
    queryFn: () => dashboardService.fetchSummary(userId!),
    enabled: Boolean(userId),
  });
}
