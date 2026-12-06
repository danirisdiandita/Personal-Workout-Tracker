import { QueryClient } from '@tanstack/react-query';

/**
 * Data is local (SQLite), so there is no network to wait for or retry against.
 * Freshness comes from invalidation after mutations, not background refetching.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'always',
      retry: false,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    mutations: {
      networkMode: 'always',
      retry: false,
    },
  },
});
