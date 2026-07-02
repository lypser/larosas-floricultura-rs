import { useQuery } from "@tanstack/react-query";
import { fetchSiteSettings } from "@/lib/catalog";

export function useSiteSettings() {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
