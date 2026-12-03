import { QueryClient } from "@tanstack/react-query";

/**
 * Centralized TanStack Query client configured for zero-latency navigation.
 * Data stays fresh in memory for 5 minutes and cached for 30 minutes,
 * allowing instant route transitions without blocking spinners.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 30 * 60 * 1000, // 30 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
});
