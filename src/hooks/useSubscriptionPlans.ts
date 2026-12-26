import { useQuery } from "@tanstack/react-query";
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import { subscriptionService } from "@/services/subscription.service";

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: ["subscription_plans", "active"],
    queryFn: () => subscriptionService.listActivePlans(),
    enabled: isSupabaseConfigured,
  });
}
