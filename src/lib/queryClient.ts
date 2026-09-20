import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: false,
      retry: 1,
      retryDelay: 2000,
    },
    mutations: {
      retry: 0,
    },
  },
})
