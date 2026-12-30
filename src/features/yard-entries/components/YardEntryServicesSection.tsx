import { useState } from 'react'
import { Loader2, Plus, Trash2, Lock, Check, X } from 'lucide-react'
import {
  useAddYardEntryCharge,
  useRemoveYardEntryCharge,
  useUpdateYardEntryCharge,
  useYardEntryCharges,
} from '../hooks/useYardEntryCharges'
import { useYardServiceOptions } from '@/features/yard-services/hooks/useYardServices'
import { YardServiceModal } from '@/features/yard-services/components/YardServiceModal'
import { getBillingUnitLabel } from '@/features/yard-service-rates/types/yardServiceRate.type'
import { formatYardMoney } from '../utils/yardStay'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select-field'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import type { YardEntryCharge } from '../api/yardEntryChargeService'

interface YardEntryServicesSectionProps {
  entryId: number
  yardId?: number
  /** True once the exit is recorded: charges are frozen. */
  locked: boolean
}

/**
 * Services added to one yard entry (wrapping, unloading, ...). Each line takes
 * the service's current price (the yard's own rate if it has one); the exit sums them automatically.
 */
export function YardEntryServicesSection({ entryId, yardId, locked }: YardEntryServicesSectionProps) {
  const { data: charges = [], isLoading } = useYardEntryCharges(entryId)
  const { data: services = [], isLoading: isLoadingServices } = useYardServiceOptions(!locked, yardId)

  const { mutate: addCharge, isPending: isAdding } = useAddYardEntryCharge(entryId)
  const { mutate: updateCharge, isPending: isUpdating } = useUpdateYardEntryCharge(entryId)
  const { mutate: removeCharge, isPending: isRemoving } = useRemoveYardEntryCharge(entryId)

  const [serviceId, setServiceId] = useState(0)
  const [quantity, setQuantity] = useState('1')
  const [creatingService, setCreatingService] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editQuantity, setEditQuantity] = useState('')
  // Removing a service or lowering its quantity: the manager's, with a reason (YardChargeGuard on the server).
  const mayLower = useAuthStore((state) => state.hasPermission('yard-entries.special-price'))
  const [lowering, setLowering] = useState<{ charge: YardEntryCharge; quantity: number | null } | null>(null)
  const [reason, setReason] = useState('')

  const added = new Set(charges.map((charge) => charge.yard_service_id))
  const options = services
    // Storage has its own line in the exit; as a service it would be charged twice.
    .filter((service) => service.code !== 'daily_storage')
    .map((service) => ({
      value: service.id,
      label: service.name,
      hint: added.has(service.id)
        ? t('مضافة')
        : service.price == null
          ? t('بدون سعر')
          : `${formatYardMoney(Number(service.price))} / ${getBillingUnitLabel(service.billing_unit)}`,
      disabled: added.has(service.id) || service.price == null,
    }))
  const selected = services.find((service) => service.id === serviceId)
  const preview = selected?.price != null ? Number(selected.price) * (Number(quantity) || 0) : null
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

  const askReason = (charge: YardEntryCharge, newQuantity: number | null) => {
    setReason('')
    setLowering({ charge, quantity: newQuantity })
  }

  const saveQuantity = (charge: YardEntryCharge) => {
    const qty = Number(editQuantity)
    if (!(qty > 0)) return
    if (qty < Number(charge.quantity) && mayLower) return askReason(charge, qty)
    updateCharge({ chargeId: charge.id, quantity: qty }, { onSuccess: () => setEditingId(null) })
  }

  const confirmLowering = () => {
    if (!lowering) return
    const { charge, quantity: newQuantity } = lowering
    const onSuccess = () => {
      setLowering(null)
      setEditingId(null)
    }
    if (newQuantity === null) removeCharge({ chargeId: charge.id, reason: reason.trim() }, { onSuccess })
    else updateCharge({ chargeId: charge.id, quantity: newQuantity, reason: reason.trim() }, { onSuccess })
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-4 sm:px-6 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <h2 className="font-semibold text-navy-700">{t('خدمات الإدخال')}</h2>
        {locked && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            {t('مجمّدة بعد تسجيل الخروج')}
          </span>
        )}
      </div>

      {!isLoading && charges.length === 0 ? (
        <p className="px-4 py-4 text-sm text-slate-500 sm:px-6">{t('لا توجد خدمات مضافة لهذا الإدخال.')}</p>
      ) : (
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
                          onClick={() => saveQuantity(charge)}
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
                          {mayLower && (
                            <button
                              type="button"
                              onClick={() => askReason(charge, null)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                              title={t('حذف')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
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
      )}

      {!locked && (
        <Can permission="yard-entries.update">
          <div className="border-t border-slate-100 p-4 sm:px-6 space-y-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px] space-y-1">
                <label className="text-xs font-medium text-slate-600">{t('الخدمة')}</label>
                <SelectField<number>
                  aria-label={t('الخدمة')}
                  size="sm"
                  options={options}
                  value={serviceId || null}
                  onChange={(value) => setServiceId(value ?? 0)}
                  loading={isLoadingServices}
                  placeholder={t('اختر خدمة')}
                />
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
              <Can permission="yard-services.store">
                <Button type="button" variant="outline" onClick={() => setCreatingService(true)} className="h-9">
                  <Plus className="h-4 w-4" />
                  {t('خدمة جديدة')}
                </Button>
              </Can>
            </div>
            <p className="text-xs text-slate-500">
              {preview != null && (
                <span className="font-medium text-slate-700">
                  {t('المبلغ:')} {formatYardMoney(preview)} ·{' '}
                </span>
              )}
              {t('سعر الخدمة يُضاف تلقائياً إلى حساب الخروج.')}
              {!mayLower && charges.length > 0 && <> {t('حذف خدمة مسجلة أو تقليل كميتها يحتاج موافقة المدير.')}</>}
            </p>
          </div>
        </Can>
      )}

      <Dialog open={lowering !== null} onOpenChange={(open) => !open && setLowering(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{lowering?.quantity === null ? t('حذف خدمة') : t('تقليل كمية خدمة')}</DialogTitle>
            <DialogDescription>
              {lowering?.charge.service_name ?? lowering?.charge.service_code} — {formatYardMoney(Number(lowering?.charge.total_amount ?? 0))}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor="lowering-reason" className="text-sm font-medium text-slate-700">
              {t('السبب')} <span className="text-red-500">*</span>
            </label>
            <Input id="lowering-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLowering(null)}>{t('رجوع')}</Button>
            <Button type="button" onClick={confirmLowering} disabled={reason.trim().length < 3 || isRemoving || isUpdating}>
              {isRemoving || isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t('تأكيد')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {creatingService && (
        <YardServiceModal
          onClose={() => setCreatingService(false)}
          onCreated={(service) => {
            if (service.is_active) setServiceId(service.id)
          }}
        />
      )}
    </div>
  )
}
