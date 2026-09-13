import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import { queryClient } from '@/lib/queryClient';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppToaster } from '@/i18n/AppToaster';
import i18n from '@/i18n/config';
/**
 * Runs on every app mount while a session token exists.
 * Keeps the authenticated user's roles and permissions fresh after a reload.
 * Renders nothing — purely a side-effect component.
 */
function AuthBootstrap() {
    useCurrentUser();
    return null;
}
export function AppProviders({ children }: {
    children: React.ReactNode;
}) {
    return (<I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthBootstrap />
          <ErrorBoundary>{children}</ErrorBoundary>
          <AppToaster />
        </BrowserRouter>
        <ReactQueryDevtools initialIsOpen={false}/>
      </QueryClientProvider>
    </I18nextProvider>);
}
