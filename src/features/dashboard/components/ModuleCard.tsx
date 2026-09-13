import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUIStore } from '@/store/uiStore';
import type { DashboardModule } from '../constants/modules';
interface ModuleCardProps {
    module: DashboardModule;
}
export function ModuleCard({ module }: ModuleCardProps) {
    const navigate = useNavigate();
    const { t } = useTranslation('dashboard');
    const setCurrentModule = useUIStore((state) => state.setCurrentModule);
    const Icon = module.icon;
    return (<button type="button" onClick={() => {
            setCurrentModule(module.id);
            navigate(module.route);
        }} className="group relative flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-2">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl transition-transform group-hover:scale-110" style={{ backgroundColor: `${module.color}15` }}>
        <Icon className="h-8 w-8" style={{ color: module.color }}/>
      </div>

      <h3 className="text-lg font-bold text-slate-800">{t(module.title)}</h3>
      <p className="text-center text-sm text-slate-500">{t(module.description)}</p>

      <ArrowLeft className="absolute bottom-4 end-4 h-5 w-5 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 ltr:rotate-180"/>
    </button>);
}
