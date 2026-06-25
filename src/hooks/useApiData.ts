import { useQuery } from "@tanstack/react-query";
import { getCollection, getDashboard } from "../services/api";

export function useDashboardStats(enabled: boolean) {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    enabled,
  });
}

export function useApiCollection(path: string, enabled: boolean, params: Record<string, unknown> = {}) {
  return useQuery({
    queryKey: [path, params],
    queryFn: () => getCollection(path, params),
    enabled,
  });
}
