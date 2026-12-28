import { useState } from 'react'
import { Eye, Plus, Pencil, Trash2, DollarSign, Loader2 } from 'lucide-react'
import { useYardServiceRates, useDeleteYardServiceRate } from '../hooks/useYardServiceRates'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { YardServiceRateModal } from './YardServiceRateModal'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardFilter } from '@/features/yards/hooks/useCurrentYard'
import { YardServicesPage } from '@/features/yard-services/components/YardServicesPage'
import { useAuthStore } from '@/store/authStore'
import {
  BILLING_UNIT_LABELS,
  getServiceRateName,
  type YardServiceRate,
} from '../types/yardServiceRate.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface YardServiceRatesSectionProps {
  yardId?: number
  embedded?: boolean
}

export function YardServiceRatesSection({
  yardId,
  embedded = false,
}: YardServiceRatesSectionProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selectedRate, setSelectedRate] = useState<YardServiceRate | null>(null)
  const filter = useYardFilter()
  const showYard = !embedded && filter.spansYards
  const columns = showYard ? 7 : 6

  const effectiveYardId = yardId ?? filter.yardId
  const { data, isPending: isLoading } = useYardServiceRates(
    { per_page: 200, ...(effectiveYardId != null ? { yard_id: effectiveYardId } : {}) },
    yardId != null || !filter.isLoading
  )
  const { mutate: deleteRate } = useDeleteYardServiceRate()
  const rates = getPaginatedItems(data)
  const canSeeServices = useAuthStore((state) => state.hasPermission('yard-services.index'))

  const openModal = (mode: 'create' | 'edit' | 'view', rate: YardServiceRate | null = null) => {
    setSelectedRate(rate)
    setModalMode(mode)
  }

  const handleDelete = (rate: YardServiceRate) => {
    if (confirm(`هل أنت متأكد من حذف خدمة "${getServiceRateName(rate)}"؟`)) {
      deleteRate(rate.id)
    }
  }

  // One yard with no rates of its own: the services' own prices are the yard's prices.
  if (canSeeServices && !filter.isLoading && !filter.hasChoice && data && rates.length === 0) {
    return <YardServicesPage />
  }

  return (
    <div className="space-y-4">
      {!embedded && (
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-slate-800">{t('أسعار الساحات')}</h2>
            <p className="text-slate-500 text-sm mt-0.5">
              
              {filter.hasChoice ? t('سعر كل خدمة من الكتالوج في كل ساحة') : t('سعر كل خدمة من الكتالوج في الساحة')}
            </p>
          </div>
          <Can permission="yard-service-rates.store">
            <button type="button" className="btn-primary" onClick={() => openModal('create')}>
              <Plus className="w-4 h-4" />
              
              {t('إضافة خدمة')}
            </button>
          </Can>
        </div>
      )}

      {embedded && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">{t('أسعار الخدمات لهذه الساحة')}</p>
          <Can permission="yard-service-rates.store">
            <button type="button" className="btn-primary text-sm" onClick={() => openModal('create')}>
              <Plus className="w-4 h-4" />
              
              {t('إضافة')}
            </button>
          </Can>
        </div>
      )}

      {!embedded && filter.hasChoice && (
        <div className="card px-4 py-3 max-w-sm">
          <YardSelect
            label={t('الساحة')}
            value={filter.yardId}
            onChange={filter.onChange}
            allowEmpty
            emptyLabel={t('كل الساحات')}
          />
        </div>
      )}

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                {showYard && <th className="table-header-cell">{t('الساحة')}</th>}
                <th className="table-header-cell">{t('الخدمة')}</th>
                <th className="table-header-cell">{t('الرمز')}</th>
                <th className="table-header-cell text-center">{t('السعر')}</th>
                <th className="table-header-cell">{t('وحدة الفوترة')}</th>
                <th className="table-header-cell text-center">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columns} className="py-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-navy-700 mx-auto" />
                  </td>
                </tr>
              ) : rates.length === 0 ? (
                <EmptyState
                  title={t('لا توجد خدمات تسعير')}
                  description={t('أضف خدمة تسعير جديدة للبدء')}
                  icon={DollarSign}
                  colSpan={columns}
                  action={{ label: t('إضافة خدمة'), onClick: () => openModal('create') }}
                />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    {showYard && (
                      <td className="table-cell text-slate-600">
                        {rate.yard?.name || rate.yard?.name_ar || '—'}
                      </td>
                    )}
                    <td className="table-cell font-medium">{getServiceRateName(rate)}</td>
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {rate.service_code}
                    </td>
                    <td className="table-cell text-center font-bold text-navy-700">
                      {Number(rate.rate).toLocaleString(getDateLocale())}
                    </td>
                    <td className="table-cell text-slate-600">
                      {t(BILLING_UNIT_LABELS[rate.billing_unit]) ?? rate.billing_unit}
                    </td>
                    <td className="table-cell text-center">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          rate.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {rate.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yard-service-rates.show">
                          <button
                            type="button"
                            onClick={() => openModal('view', rate)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                            title={t('عرض')}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Can>
                        <Can permission="yard-service-rates.update">
                          <button
                            type="button"
                            onClick={() => openModal('edit', rate)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                            title={t('تعديل')}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Can>
                        <Can permission="yard-service-rates.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(rate)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                            title={t('حذف')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalMode && (
        <YardServiceRateModal
          yardId={effectiveYardId ?? undefined}
          rate={selectedRate}
          mode={modalMode}
          onClose={() => {
            setModalMode(null)
            setSelectedRate(null)
          }}
        />
      )}
    </div>
  )
}
