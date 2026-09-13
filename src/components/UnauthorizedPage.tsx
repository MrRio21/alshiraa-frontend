import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Ship } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
export function UnauthorizedPage() {
    const { t } = useTranslation('auth');
    return (<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f0f4f8] px-6">
      <div className="absolute end-6 top-6">
        <LanguageSwitcher />
      </div>
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700">
        <Ship className="h-8 w-8 text-white"/>
      </div>
      <h1 className="text-2xl font-bold text-slate-900">{t('unauthorizedTitle')}</h1>
      <p className="max-w-md text-center text-slate-600">{t('unauthorizedBody')}</p>
      <Button asChild variant="outline">
        <Link to="/">{t('backHome')}</Link>
      </Button>
    </div>);
}
