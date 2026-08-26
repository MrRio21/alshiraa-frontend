import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { queryClient } from '@/lib/queryClient'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { ErrorBoundary } from '@/components/ErrorBoundary'

/**
 * Runs on every app mount while a session token exists.
 * Keeps the authenticated user's roles and permissions fresh after a reload.
 * Renders nothing — purely a side-effect component.
 */
function AuthBootstrap() {
  useCurrentUser()
  return null
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthBootstrap />
        <ErrorBoundary>{children}</ErrorBoundary>
        <Toaster position="top-left" richColors closeButton />
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
