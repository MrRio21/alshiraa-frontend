import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProviders } from '@/providers/AppProviders';
import { AppRoutes } from '@/routes/AppRoutes';
import '@/i18n/config';
import './index.css';
import { captureInstallPrompt, registerServiceWorker } from '@/lib/webPush';
import { bindAlertSoundUnlock } from '@/lib/alertSound';
import { installLatinDigitInput } from '@/lib/latinDigits';

// Push notifications (work with the app closed), install-as-app, and the
// in-app alert sound.
void registerServiceWorker();
captureInstallPrompt();
bindAlertSoundUnlock();
// No Arabic-Indic digits anywhere: typed ٠١٢٣ becomes 0123.
installLatinDigitInput();
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  </React.StrictMode>);
