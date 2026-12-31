import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { portfolioService, type PortfolioSocialLinks } from "@/services/portfolio.service";

export function useMyPortfolio(userId?: string) {
  return useQuery({
    queryKey: ["portfolio", userId],
    queryFn: () => portfolioService.getMyPortfolio(userId!),
    enabled: Boolean(userId),
  });
}

export function usePublicPortfolio(slug?: string) {
  return useQuery({
    queryKey: ["public-portfolio", slug?.toLowerCase()],
    queryFn: () => portfolioService.getPublicPortfolioBySlug(slug!),
    enabled: Boolean(slug),
  });
}

export function useSavePortfolioProfile(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      headline: string;
      professional_summary: string;
      public_slug: string | null;
      is_public: boolean;
      open_to_work?: boolean;
      contact_email: string | null;
      social_links: PortfolioSocialLinks;
    }) => portfolioService.upsertPortfolioProfile(userId!, payload),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["portfolio", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
      if (saved.public_slug) {
        queryClient.invalidateQueries({
          queryKey: ["public-portfolio", saved.public_slug.toLowerCase()],
        });
      }
    },
  });
}

export function useSavePortfolioItem(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      itemId?: string;
      title: string;
      description: string;
      category: string;
      image_url: string | null;
      external_url: string | null;
      skills: string[];
      is_public: boolean;
    }) => {
      if (vars.itemId) {
        return portfolioService.updatePortfolioItem(vars.itemId, vars);
      }
      return portfolioService.createPortfolioItem(userId!, vars);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portfolio", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useDeletePortfolioItem(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => portfolioService.deletePortfolioItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portfolio", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}
