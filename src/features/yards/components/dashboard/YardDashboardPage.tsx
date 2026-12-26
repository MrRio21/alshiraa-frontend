import { Link } from 'react-router-dom'
import { Loader2, Plus, Warehouse } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useCurrentYard } from '../../hooks/useCurrentYard'
import { YardSwitcher } from '../YardSwitcher'
import { YardWorkspace } from '../YardWorkspace'

/** Home of the yards section: the current yard itself. */
export function YardDashboardPage() {
  const { yard, isLoading, error, refetch } = useCurrentYard()

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error && !yard) {
    return (
      <div className="card space-y-3 p-8 text-center text-sm text-slate-600">
        <p>{getErrorMessage(error, t('حدث خطأ في تحميل البيانات'))}</p>
        <Button variant="outline" onClick={() => void refetch()}>{t('إعادة المحاولة')}</Button>
      </div>
    )
  }

  const addYard = (
    <Can permission="yards.store">
      <Link to="/yards/new" className="btn-secondary">
        <Plus className="h-4 w-4" />
        {t('إضافة ساحة')}
      </Link>
    </Can>
  )

  if (!yard) {
    return (
      <div className="card flex flex-col items-center gap-3 py-14 text-center">
        <Warehouse className="h-8 w-8 text-slate-300" />
        <p className="text-sm text-slate-500">{t('لا توجد ساحات بعد')}</p>
        {addYard}
      </div>
    )
  }

  return <YardWorkspace key={yard.id} yard={yard} canCheckIn switcher={<YardSwitcher />} actions={addYard} />
}
