import { supabase } from "@/integrations/supabase/client";

export interface SubscriptionPlan {
  id: string;
  name: string;
  price_monthly: number;
  currency: string;
  features: string[];
  is_active: boolean;
}

export const subscriptionService = {
  async listActivePlans(): Promise<SubscriptionPlan[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("id, name, price_monthly, currency, features, is_active")
      .eq("is_active", true)
      .order("price_monthly", { ascending: true });

    if (error) throw error;

    return (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      price_monthly: Number(row.price_monthly),
      currency: row.currency,
      features: Array.isArray(row.features)
        ? row.features.filter((item): item is string => typeof item === "string")
        : [],
      is_active: row.is_active,
    }));
  },
};
