import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { Can } from '@/components/shared/Can'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { EXTRA_SERVICE_PERMISSIONS } from '../constants/finance.constants'
import { useShipmentExtraServices } from '../hooks/useShipmentExtraServices'
import { FinanceQueryError } from './FinanceQueryError'
import {
  ExtraServiceFormDialog,
  ShipmentExtraServicesTable,
} from './ShipmentExtraServicesTable'
import { t } from '@/i18n/t'

export function ShipmentExtraServicesPage() {
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const txn = transactionNumber.trim()
  const { data, isLoading, isError, error, refetch } = useShipmentExtraServices({
    page,
    per_page: 20,
    transaction_number: txn || undefined,
  })
  const services = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض الخدمات الإضافية')}
        errorMessage={t('حدث خطأ في تحميل الخدمات الإضافية')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Briefcase className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('خدمات إضافية')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {t('ربط خدمة من البيانات الأساسية برقم المعاملة والسعر. تُفوتر للعميل ويمكن تسجيل مصروف الشركة.')}
            </p>
            <Can permission="shipment-extra-service-types.index">
              <Link
                to="/extra-service-types"
                className="mt-1 inline-block text-xs font-medium text-navy-700 hover:underline"
              >
                {t('إدارة أسماء الخدمات')}
              </Link>
            </Can>
          </div>
        </div>
        <Can permission={EXTRA_SERVICE_PERMISSIONS.store}>
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            {t('إضافة خدمة')}
          </button>
        </Can>
      </div>

      <div className="card max-w-sm px-4 py-3">
        <label className="mb-1 block text-xs text-slate-500">{t('رقم المعاملة')}</label>
        <input
          className="input w-full"
          dir="ltr"
          value={transactionNumber}
          onChange={(e) => {
            setTransactionNumber(e.target.value)
            setPage(1)
          }}
          placeholder={t('رقم المعاملة')}
        />
      </div>

      <ShipmentExtraServicesTable services={services} loading={isLoading} showShipment />

      <Pagination meta={data?.meta} onPageChange={setPage} />
      <ExtraServiceFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
