import type { LucideIcon } from 'lucide-react'
import { t } from '@/i18n/t'

interface ModuleStubPageProps {
  title: string
  icon: LucideIcon
}

export function ModuleStubPage({ title, icon: Icon }: ModuleStubPageProps) {
  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      </div>
      <div className="card flex h-96 items-center justify-center">
        <div className="text-center">
          <Icon className="mx-auto h-16 w-16 text-slate-300" />
          <p className="mt-4 text-lg text-slate-500">{t('قيد التطوير')}</p>
          <p className="text-sm text-slate-400">{t('سيتم إطلاق هذه الوحدة قريباً')}</p>
        </div>
      </div>
    </div>
  )
}
