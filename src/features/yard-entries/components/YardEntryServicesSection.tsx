import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Loader2, Plus, Trash2, Lock, Check, X } from 'lucide-react'
import {
  useAddYardEntryCharge,
  useRemoveYardEntryCharge,
  useUpdateYardEntryCharge,
  useYardEntryCharges,
} from '../hooks/useYardEntryCharges'
import { useYardServiceRates } from '@/features/yard-service-rates/hooks/useYardServiceRates'
import { getBillingUnitLabel, getServiceRateName } from '@/features/yard-service-rates/types/yardServiceRate.type'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { formatYardMoney } from '../utils/yardStay'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'

interface YardEntryServicesSectionProps {
  entryId: number
  yardId?: number
  /** True once the exit is recorded: charges are frozen. */
  locked: boolean
}

/**
 * Services added to one yard entry (wrapping, unloading, ...). Each line takes
 * the yard's current rate for that service; the exit sums them automatically.
 */
export function YardEntryServicesSection({ entryId, yardId, locked }: YardEntryServicesSectionProps) {
  const { data: charges = [], isLoading } = useYardEntryCharges(entryId)
  const { data: ratesData } = useYardServiceRates(
    { per_page: 200, ...(yardId ? { yard_id: yardId } : {}) },
    !!yardId && !locked
  )
  const rates = getPaginatedItems(ratesData)

  const { mutate: addCharge, isPending: isAdding } = useAddYardEntryCharge(entryId)
  const { mutate: updateCharge, isPending: isUpdating } = useUpdateYardEntryCharge(entryId)
  const { mutate: removeCharge } = useRemoveYardEntryCharge(entryId)

  const [serviceId, setServiceId] = useState(0)
  const [quantity, setQuantity] = useState('1')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editQuantity, setEditQuantity] = useState('')

  const selectedRate = rates.find((r) => r.yard_service_id === serviceId)
  const preview = selectedRate ? Number(selectedRate.rate) * (Number(quantity) || 0) : null
  const total = charges.reduce((sum, c) => sum + Number(c.total_amount), 0)

  const handleAdd = () => {
    const qty = Number(quantity)
    if (!serviceId || !(qty > 0)) return
    addCharge(
      { yard_service_id: serviceId, quantity: qty },
      {
        onSuccess: () => {
          setServiceId(0)
          setQuantity('1')
        },
      }
    )
  }

  const saveQuantity = (chargeId: number) => {
    const qty = Number(editQuantity)
    if (!(qty > 0)) return
    updateCharge({ chargeId, quantity: qty }, { onSuccess: () => setEditingId(null) })
  }

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('خدمات الإدخال')}</h2>
        </div>
        {locked && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            {t('مجمّدة بعد تسجيل الخروج')}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('الخدمة')}</th>
              <th className="table-header-cell">{t('الوحدة')}</th>
              <th className="table-header-cell text-center">{t('الكمية')}</th>
              <th className="table-header-cell text-center">{t('سعر الوحدة')}</th>
              <th className="table-header-cell text-center">{t('الإجمالي')}</th>
              <th className="table-header-cell w-24">{t('الإجراءات')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center">
                  <Loader2 className="h-5 w-5 animate-spin text-navy-700 mx-auto" />
                </td>
              </tr>
            ) : charges.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                  {t('لا توجد خدمات مضافة لهذا الإدخال.')}
                </td>
              </tr>
            ) : (
              charges.map((charge) => (
                <tr key={charge.id} className="table-row">
                  <td className="table-cell font-medium text-slate-800">
                    {charge.service_name ?? charge.service_code ?? '—'}
                  </td>
                  <td className="table-cell text-slate-600">{getBillingUnitLabel(charge.billing_unit)}</td>
                  <td className="table-cell text-center">
                    {editingId === charge.id ? (
                      <div className="flex items-center justify-center gap-1">
                        <Input
                          type="number"
                          min={0.001}
                          step="0.001"
                          value={editQuantity}
                          onChange={(e) => setEditQuantity(e.target.value)}
                          className="h-8 w-20 text-center"
                          dir="ltr"
                        />
                        <button
                          type="button"
                          onClick={() => saveQuantity(charge.id)}
                          disabled={isUpdating}
                          className="p-1 text-emerald-700 hover:bg-emerald-50 rounded-md"
                          title={t('حفظ')}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 text-slate-500 hover:bg-slate-100 rounded-md"
                          title={t('إلغاء')}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono" dir="ltr">{Number(charge.quantity)}</span>
                    )}
                  </td>
                  <td className="table-cell text-center text-slate-600">{formatYardMoney(Number(charge.unit_rate))}</td>
                  <td className="table-cell text-center font-semibold text-navy-700">
                    {formatYardMoney(Number(charge.total_amount))}
                  </td>
                  <td className="table-cell">
                    {!locked && (
                      <Can permission="yard-entries.update">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(charge.id)
                              setEditQuantity(String(Number(charge.quantity)))
                            }}
                            className="px-2 py-1 text-xs text-blue-700 hover:bg-blue-50 rounded-md"
                          >
                            {t('الكمية')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(t('إزالة هذه الخدمة من الإدخال؟'))) removeCharge(charge.id)
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                            title={t('حذف')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </Can>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {charges.length > 0 && (
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50">
                <td className="table-cell font-semibold text-slate-700" colSpan={4}>
                  {t('إجمالي الخدمات')}
                </td>
                <td className="table-cell text-center font-bold text-navy-700">{formatYardMoney(total)}</td>
                <td className="table-cell" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {!locked && (
        <Can permission="yard-entries.update">
          <div className="border-t border-slate-100 p-4 sm:px-6 space-y-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px] space-y-1">
                <label className="text-xs font-medium text-slate-600">{t('الخدمة')}</label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(Number(e.target.value))}
                  className="input h-9 w-full"
                >
                  <option value={0}>{t('اختر خدمة مسعّرة في هذه الساحة')}</option>
                  {rates
                    .filter((r) => r.yard_service_id != null)
                    .map((rate) => (
                      <option key={rate.id} value={rate.yard_service_id!}>
                        {getServiceRateName(rate)} — {formatYardMoney(Number(rate.rate))} / {getBillingUnitLabel(rate.billing_unit)}
                      </option>
                    ))}
                </select>
              </div>
              <div className="w-28 space-y-1">
                <label className="text-xs font-medium text-slate-600">{t('الكمية')}</label>
                <Input
                  type="number"
                  min={0.001}
                  step="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  dir="ltr"
                  className="h-9"
                />
              </div>
              <Button type="button" onClick={handleAdd} disabled={!serviceId || isAdding} className="h-9">
                {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {t('إضافة')}
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              {preview != null && (
                <span className="font-medium text-slate-700">
                  {t('المبلغ:')} {formatYardMoney(preview)} ·{' '}
                </span>
              )}
              {t('السعر يؤخذ من أسعار الساحة وقت الإضافة، ويُجمع تلقائياً في رسوم الخروج. لإضافة خدمة جديدة:')}{' '}
              <Link to="/yard-services" className="text-navy-700 font-medium hover:underline">
                {t('خدمات الساحات')}
              </Link>
            </p>
          </div>
        </Can>
      )}
    </div>
  )
}
