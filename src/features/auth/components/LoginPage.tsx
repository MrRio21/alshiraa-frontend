import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { LoginForm } from './LoginForm';
import { useAuth } from '@/hooks/useAuth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { BrandLogo } from '@/components/brand/BrandLogo';

function BrandContent({ compact = false }: {
    compact?: boolean;
}) {
    const { t } = useTranslation('auth');
    return (<div className={`relative z-10 ${compact ? 'px-6 text-center' : 'px-14'}`}>
      <BrandLogo tone="reversed" className={compact ? 'mx-auto w-56' : 'w-80'}/>
      <p className={`font-display font-semibold text-white ${compact ? 'mt-4 text-base' : 'mt-10 text-2xl'}`}>
        {t('tagline')}
      </p>
      {!compact && (<p className="mt-4 max-w-md text-sm leading-relaxed text-brand-silver">
          {t('hero')}
        </p>)}
    </div>);
}

/**
 * Identity graphic language: one red diagonal slash per layout and the
 * monogram as a large tone-on-tone supergraphic (never next to the logo
 * at the same scale).
 */
function BrandBackground({ compact = false }: {
    compact?: boolean;
}) {
    return (<>
      <BrandLogo variant="mark" tone="reversed" className={`pointer-events-none absolute opacity-[0.05] ${compact ? '-bottom-10 -end-16 w-[26rem]' : '-bottom-24 -end-40 w-[60rem]'}`}/>
      {/* Sits on the far edge, opposite the text, so it never crosses the logo. */}
      <div aria-hidden="true" className={`absolute top-0 h-full -skew-x-[24deg] bg-brand-red ${compact ? 'end-6 w-2' : 'end-12 w-4'}`}/>
    </>);
}

export function LoginPage() {
    const { isAuthenticated, isSessionReady } = useAuth();
    const { t } = useTranslation('auth');
    const { t: tShell } = useTranslation('shell');
    if (!isSessionReady) {
        return (<div className="flex min-h-screen items-center justify-center bg-navy-50">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700"/>
      </div>);
    }
    if (isAuthenticated) {
        return <Navigate to="/" replace/>;
    }
    return (<div className="flex min-h-screen flex-col lg:flex-row">
      <div className="relative flex h-48 flex-col items-center justify-center overflow-hidden bg-navy-700 lg:hidden">
        <BrandBackground compact/>
        <BrandContent compact/>
      </div>

      <div className="relative hidden flex-col justify-center overflow-hidden bg-navy-700 lg:flex lg:w-1/2">
        <BrandBackground />
        <BrandContent />
      </div>

      <div className="flex w-full flex-1 flex-col items-center justify-center bg-navy-50 p-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-4 flex justify-end">
            <LanguageSwitcher />
          </div>
          <div className="rounded-2xl border border-navy-100 bg-white p-8 shadow-card">
            <h2 className="mb-2 text-2xl font-bold text-navy-900">{t('welcomeBack')}</h2>
            <p className="mb-6 text-sm text-brand-steel">{t('signInHint')}</p>
            <LoginForm />
            <div className="mt-6 text-center text-xs text-brand-steel">
              {tShell('copyright')}
            </div>
          </div>
        </div>
      </div>
    </div>);
}
