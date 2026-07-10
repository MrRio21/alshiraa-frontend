import { useState } from 'react'
import { Plus, Pencil, Trash2, DollarSign, Loader2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYardServiceRates } from '../hooks/useYardServiceRates'
import { useDeleteYardServiceRate } from '../hooks/useDeleteYardServiceRate'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { YardServiceRateModal } from './YardServiceRateModal'
import { PRICING_BASIS_LABELS, type YardServiceRate } from '../types/yardServiceRate.type'

export function YardServiceRatesPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<YardServiceRate | null>(null)

  const { data, isLoading, error } = useYardServiceRates({ per_page: 200 })
  const { mutate: deleteRate } = useDeleteYardServiceRate()

  const rates = getPaginatedItems(data)

  const openCreate = () => {
    setEditingRate(null)
    setModalOpen(true)
  }

  const openEdit = (rate: YardServiceRate) => {
    setEditingRate(rate)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingRate(null)
  }

  const handleDelete = (rate: YardServiceRate) => {
    if (confirm(`هل أنت متأكد من حذف خدمة "${rate.name_ar}"؟`)) {
      deleteRate(rate.id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up" dir="rtl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">إعدادات أسعار الخدمات</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            التسعير المركزي المستخدم كقيم افتراضية عند الدخول والخروج — {rates.length} خدمة
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          إضافة خدمة
        </button>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">اسم الخدمة (عربي)</th>
                <th className="table-header-cell">اسم الخدمة (إنجليزي)</th>
                <th className="table-header-cell">المفتاح</th>
                <th className="table-header-cell text-center">السعر</th>
                <th className="table-header-cell">أساس التسعير</th>
                <th className="table-header-cell text-center">الحالة</th>
                <th className="table-header-cell w-24">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-navy-700 mx-auto" />
                  </td>
                </tr>
              ) : rates.length === 0 ? (
                <EmptyState
                  title="لا توجد خدمات تسعير"
                  description="أضف خدمة تسعير جديدة للبدء"
                  icon={DollarSign}
                  colSpan={8}
                  action={{ label: 'إضافة خدمة جديدة', onClick: openCreate }}
                />
              ) : (
                rates.map((rate) => (
                  <tr key={rate.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{rate.id}</td>
                    <td className="table-cell font-medium">{rate.name_ar}</td>
                    <td className="table-cell">
                      {rate.name_en ? (
                        <span dir="ltr" className="text-slate-600">
                          {rate.name_en}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-cell font-mono text-sm text-slate-600" dir="ltr">
                      {rate.service_key}
                    </td>
                    <td className="table-cell text-center">
                      <span className="font-bold text-navy-700">
                        {rate.amount.toLocaleString('ar-SA')} ر.س
                      </span>
                    </td>
                    <td className="table-cell text-slate-600">
                      {rate.pricing_basis != null ? (
                        PRICING_BASIS_LABELS[rate.pricing_basis]
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-cell text-center">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          rate.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {rate.is_active ? 'نشط' : 'غير نشط'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(rate)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="تعديل"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rate)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && <YardServiceRateModal rate={editingRate} onClose={closeModal} />}
    </div>
  )
}
