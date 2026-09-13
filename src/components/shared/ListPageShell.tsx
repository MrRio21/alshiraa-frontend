import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
interface ListPageShellProps {
    title: string;
    subtitle?: string;
    description?: string;
    icon?: LucideIcon;
    children?: ReactNode;
}
export function ListPageShell({ title, subtitle, description, icon: Icon, children, }: ListPageShellProps) {
    const { t } = useTranslation('common');
    const desc = description ?? subtitle;
    return (<div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        {Icon && (<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50">
            <Icon className="h-5 w-5 text-navy-700"/>
          </div>)}
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          {desc && <p className="mt-0.5 text-sm text-slate-500">{desc}</p>}
        </div>
      </div>
      <div className="card p-4 sm:p-8">
        {children ?? (<p className="text-slate-500">{t('underDevelopment', { title })}</p>)}
      </div>
    </div>);
}
