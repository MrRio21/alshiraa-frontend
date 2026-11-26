import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import type { DashboardModule } from '../constants/modules';

interface ModuleCardProps {
    module: DashboardModule;
    /** Position in the grid, shown as "01", "02"… like the identity boards. */
    index: number;
}

function useOpenModule(module: DashboardModule) {
    const navigate = useNavigate();
    const setCurrentModule = useUIStore((state) => state.setCurrentModule);
    return () => {
        setCurrentModule(module.id);
        navigate(module.route);
    };
}

const arrowClass = 'h-4 w-4 ltr:rotate-180';

/** Compact tile: navy icon, numbered. */
export function ModuleCard({ module, index }: ModuleCardProps) {
    const { t } = useTranslation('dashboard');
    const open = useOpenModule(module);
    const Icon = module.icon;
    return (<button type="button" onClick={open} className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white p-6 text-start shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-700 text-white transition-colors group-hover:bg-navy-900">
          <Icon className="h-6 w-6" strokeWidth={2}/>
        </div>
        <span className="font-mono text-xs text-brand-steel">{String(index).padStart(2, '0')}</span>
      </div>

      <h3 className="mt-5 text-lg font-semibold text-navy-900">{t(module.title)}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-brand-steel">{t(module.description)}</p>

      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700">
        {t('home.openModule')}
        <ArrowLeft className={cn(arrowClass, 'transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1')}/>
      </span>
    </button>);
}
