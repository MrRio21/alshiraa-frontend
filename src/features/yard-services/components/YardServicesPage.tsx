import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Layers, Loader2, Lock } from 'lucide-react'
import { useYardServices, useDeleteYardService } from '../hooks/useYardServices'
import { YardServiceModal } from './YardServiceModal'
import type { YardServiceItem } from '../types/yardService.type'
import { getBillingUnitLabel } from '@/features/yard-service-rates/types/yardServiceRate.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Input } from '@/components/ui/input'
import { formatYardMoney } from '@/features/yard-entries/utils/yardStay'
import { useCurrentYard } from '@/features/yards/hooks/useCurrentYard'
import { t } from '@/i18n/t'

/**
 * Yard service catalog: each service with its price. With several yards, one
 * may have its own price, set in the rates tab of that yard.
 */
export function YardServicesPage() {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<YardServiceItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const { data, isLoading, error } = useYardServices({ per_page: 200, status: 'all', search: search || undefined })
  const { mutate: deleteService } = useDeleteYardService()
  const services = getPaginatedItems(data)
  const { hasChoice } = useCurrentYard()

  const openModal = (service: YardServiceItem | null) => {
    setEditing(service)
    setModalOpen(true)
  }

  const handleDelete = (service: YardServiceItem) => {
    const warning = service.is_system
      ? `\n${t('حساب رسوم الخروج لن يضيفها تلقائياً بعد الحذف.')}`
      : ''
    if (confirm(`هل أنت متأكد من حذف خدمة "${service.name}"؟${warning}`)) {
      deleteService(service.id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{t('خدمات الساحات')}</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('أضف الخدمة وسعرها من هنا.')}
            {hasChoice && (
              <>
                {' '}
                {t('إذا اختلف سعرها في ساحة معينة، يُرجى تحديده من تبويب «الأسعار والخدمات» في')}{' '}
                <Link to="/yards/dashboard" className="text-navy-700 font-medium hover:underline">
                  {t('صفحة الساحة')}
                </Link>
              </>
            )}
          </p>
        </div>
        <Can permission="yard-services.store">
          <button type="button" className="btn-primary" onClick={() => openModal(null)}>
            <Plus className="w-4 h-4" />
            {t('إضافة خدمة')}
          </button>
        </Can>
      </div>

      <div className="card px-4 py-3 max-w-sm">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('بحث بالاسم أو الكود...')}
        />
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الخدمة')}</th>
                <th className="table-header-cell">{t('الكود')}</th>
                <th className="table-header-cell">{t('وحدة الفوترة')}</th>
                <th className="table-header-cell">{t('السعر')}</th>
                <th className="table-header-cell text-center">{t('مسعّرة في')}</th>
                <th className="table-header-cell text-center">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-navy-700 mx-auto" />
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <EmptyState
                  title={t('لا توجد خدمات')}
                  description={t('أضف أول خدمة إلى الكتالوج')}
                  icon={Layers}
                  colSpan={7}
                  action={{ label: t('إضافة خدمة'), onClick: () => openModal(null) }}
                />
              ) : (
                services.map((service) => (
                  <tr key={service.id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        {service.name}
                        {service.is_system && (
                          <span title={t('خدمة أساسية')}>
                            <Lock className="h-3.5 w-3.5 text-slate-400" />
                          </span>
                        )}
                      </div>
                      {service.description && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{service.description}</p>
                      )}
                    </td>
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {service.code}
                    </td>
                    <td className="table-cell text-slate-600">{getBillingUnitLabel(service.billing_unit)}</td>
                    <td className="table-cell font-semibold text-navy-700">
                      {service.price == null ? '—' : formatYardMoney(Number(service.price))}
                    </td>
                    <td className="table-cell text-center text-slate-600">
                      {service.rates_count ?? 0} {t('ساحة')}
                    </td>
                    <td className="table-cell text-center">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          service.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {service.is_active ? t('نشط') : t('غير نشط')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="yard-services.update">
                          <button
                            type="button"
                            onClick={() => openModal(service)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                            title={t('تعديل')}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Can>
                        <Can permission="yard-services.destroy">
                          <button
                            type="button"
                            onClick={() => handleDelete(service)}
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

      {modalOpen && (
        <YardServiceModal
          service={editing}
          onClose={() => {
            setModalOpen(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
