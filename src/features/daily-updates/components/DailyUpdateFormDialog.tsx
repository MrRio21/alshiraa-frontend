import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { HijriDatePicker } from '@/components/shared/HijriDatePicker'
import { getValidationErrors } from '@/lib/axios'
import { useShipments } from '@/features/shipments/hooks/useShipments'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useCreateDailyUpdate } from '../hooks/useCreateDailyUpdate'
import { useUpdateDailyUpdate } from '../hooks/useUpdateDailyUpdate'
import { useDailyUpdate } from '../hooks/useDailyUpdates'
import {
  dailyUpdateFormSchema,
  type DailyUpdateFormData,
} from '../schemas/dailyUpdate.schema'
import type {
  CreateDailyUpdatePayload,
  DailyUpdateDashboardItem,
  ShipmentDailyUpdate,
} from '../types/dailyUpdate.type'
import { resolveClientName } from '../utils/dailyUpdateConstants'
import { t } from '@/i18n/t'

interface DailyUpdateFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  dashboardRow?: DailyUpdateDashboardItem | null
  onClose: () => void
}

function toFormValues(record?: ShipmentDailyUpdate | null): DailyUpdateFormData {
  return {
    shipment_id: record?.shipment_id,
    update_date: record?.update_date ?? new Date().toISOString().slice(0, 10),
    update_date_hijri: record?.update_date_hijri ?? '',
    vessel_status_id: record?.vessel_status_id ?? undefined,
    clearance_status_id: record?.clearance_status_id ?? undefined,
    customs_payment_status: record?.customs_payment_status ?? undefined,
    customs_fees_amount: record?.customs_fees_amount ?? undefined,
    delivery_order_status:
      record?.delivery_order_status === 'linked' || record?.delivery_order_status === 1 || record?.delivery_order_status === '1'
        ? 1
        : 0,
    delivery_order_expiry_date: record?.delivery_order_expiry_date ?? '',
    has_ground_rent: record?.has_ground_rent ?? false,
    ground_rent_amount: record?.ground_rent_amount ?? undefined,
    notes: record?.notes ?? '',
  }
}

function toPayload(data: DailyUpdateFormData): CreateDailyUpdatePayload {
  return {
    update_date: data.update_date,
    delivery_order_status: data.delivery_order_status,
    update_date_hijri: data.update_date_hijri || null,
    vessel_status_id: data.vessel_status_id ?? null,
    clearance_status_id: data.clearance_status_id ?? null,
    customs_payment_status: data.customs_payment_status ?? null,
    customs_fees_amount: data.customs_fees_amount ?? null,
    delivery_order_expiry_date: data.delivery_order_expiry_date || null,
    has_ground_rent: data.has_ground_rent,
    ground_rent_amount: data.has_ground_rent ? (data.ground_rent_amount ?? null) : null,
    notes: data.notes || null,
  }
}

export function DailyUpdateFormDialog({
  open,
  mode,
  dashboardRow,
  onClose,
}: DailyUpdateFormDialogProps) {
  const updateId = mode === 'edit' ? dashboardRow?.latest_update_id ?? undefined : undefined
  const { data: fullRecord, isLoading: isLoadingRecord } = useDailyUpdate(updateId)

  const [shipmentSearch, setShipmentSearch] = useState('')
  const debouncedShipmentSearch = useDebouncedValue(shipmentSearch, 450)

  const { data: shipmentsData, isLoading: isLoadingShipments } = useShipments({
    search: debouncedShipmentSearch || undefined,
    per_page: 20,
    page: 1,
  })
  const { data: clearanceData } = useClearanceStatuses({ per_page: 100 })
  const { data: vesselData } = useVesselStatuses({ per_page: 100 })

  const shipments = getPaginatedItems(shipmentsData)
  const clearanceStatuses = getPaginatedItems(clearanceData)
  const vesselStatuses = getPaginatedItems(vesselData)

  const createMutation = useCreateDailyUpdate()
  const updateMutation = useUpdateDailyUpdate()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    setValue,
    formState: { errors },
  } = useForm<DailyUpdateFormData>({
    resolver: zodResolver(dailyUpdateFormSchema),
    defaultValues: toFormValues(),
  })

  const hasGroundRent = watch('has_ground_rent')
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && fullRecord) {
      reset(toFormValues(fullRecord))
    } else if (mode === 'create') {
      reset(toFormValues())
      setShipmentSearch('')
    }
  }, [open, mode, fullRecord, reset])

  const onSubmit = handleSubmit(async (data) => {
    const payload = toPayload(data)

    try {
      if (mode === 'create') {
        if (!data.shipment_id) {
          setError('shipment_id', { message: t('الشحنة مطلوبة') })
          return
        }
        await createMutation.mutateAsync({ shipmentId: data.shipment_id, data: payload })
      } else if (updateId) {
        await updateMutation.mutateAsync({ id: updateId, data: payload })
      }
      onClose()
    } catch (error) {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        for (const [field, messages] of Object.entries(fieldErrors)) {
          setError(field as keyof DailyUpdateFormData, {
            type: 'server',
            message: messages[0],
          })
        }
      }
    }
  })

  const shipmentOptions = useMemo(() => {
    if (mode === 'edit' && dashboardRow) {
      return [
        {
          id: dashboardRow.shipment_id,
          label: [
            dashboardRow.transaction_number,
            dashboardRow.bayan_number,
            dashboardRow.bl_number,
            resolveClientName(dashboardRow.client),
          ]
            .filter(Boolean)
            .join(' — '),
        },
      ]
    }
    return shipments.map((s) => ({
      id: s.id,
      label: [
        s.transaction_number ?? s.shipment_number,
        s.bayan_number,
        s.bl_number,
        s.client?.name_ar,
      ]
        .filter(Boolean)
        .join(' — '),
    }))
  }, [mode, dashboardRow, shipments])

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? t('إضافة تحديث يومي') : t('تعديل تحديث يومي')}
          </DialogTitle>
        </DialogHeader>

        {mode === 'edit' && isLoadingRecord ? (
          <div className="flex items-center justify-center py-12 text-slate-500">
            <Loader2 className="me-2 h-5 w-5 animate-spin" />
            
            {t('جاري تحميل بيانات التحديث...')}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                
                {t('الشحنة')} {mode === 'create' && <span className="text-red-500">*</span>}
              </label>
              {mode === 'create' && (
                <input
                  className="input mb-2 w-full"
                  placeholder={t('بحث برقم المعاملة أو البيان أو البوليصة...')}
                  value={shipmentSearch}
                  onChange={(e) => setShipmentSearch(e.target.value)}
                />
              )}
              <select
                className="input w-full"
                disabled={mode === 'edit'}
                {...register('shipment_id', {
                  setValueAs: (v) => (v === '' || v === '0' ? undefined : Number(v)),
                })}
              >
                <option value={0}>{t('اختر الشحنة')}</option>
                {shipmentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {t(opt.label)}
                  </option>
                ))}
              </select>
              {mode === 'create' && isLoadingShipments && (
                <p className="mt-1 text-xs text-slate-400">{t('جاري البحث...')}</p>
              )}
              {errors.shipment_id && (
                <p className="mt-1 text-sm text-red-500">{errors.shipment_id.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('تاريخ التحديث')} <span className="text-red-500">*</span>
                </label>
                <input type="date" className="input w-full" {...register('update_date')} />
                {errors.update_date && (
                  <p className="mt-1 text-sm text-red-500">{errors.update_date.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('التاريخ الهجري')}
                </label>
                <HijriDatePicker
                  value={watch('update_date_hijri')}
                  onChange={(v) => setValue('update_date_hijri', v)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('حالة إذن التسليم')} <span className="text-red-500">*</span>
                </label>
                <select
                  className="input w-full"
                  {...register('delivery_order_status', { valueAsNumber: true })}
                >
                  <option value={0}>{t('غير مربوط')}</option>
                  <option value={1}>{t('مربوط')}</option>
                </select>
                {errors.delivery_order_status && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.delivery_order_status.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('تاريخ انتهاء إذن التسليم')}
                </label>
                <input
                  type="date"
                  className="input w-full"
                  {...register('delivery_order_expiry_date')}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('حالة الباخرة')}
                </label>
                <select
                  className="input w-full"
                  {...register('vessel_status_id', {
                    setValueAs: (v) => (v === '' ? undefined : Number(v)),
                  })}
                >
                  <option value="">—</option>
                  {vesselStatuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_ar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('حالة التخليص')}
                </label>
                <select
                  className="input w-full"
                  {...register('clearance_status_id', {
                    setValueAs: (v) => (v === '' ? undefined : Number(v)),
                  })}
                >
                  <option value="">—</option>
                  {clearanceStatuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_ar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('حالة الرسوم الجمركية')}
                </label>
                <select
                  className="input w-full"
                  {...register('customs_payment_status', {
                    setValueAs: (v) => (v === '' ? undefined : Number(v)),
                  })}
                >
                  <option value="">—</option>
                  <option value={0}>{t('غير مسدد')}</option>
                  <option value={1}>{t('مسدد جزئيًا')}</option>
                  <option value={2}>{t('مسدد')}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  
                  {t('قيمة الرسوم الجمركية')}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input w-full"
                  {...register('customs_fees_amount', {
                    setValueAs: (v) => (v === '' ? undefined : Number(v)),
                  })}
                />
                {errors.customs_fees_amount && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.customs_fees_amount.message}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="has_ground_rent"
                  className="h-4 w-4"
                  {...register('has_ground_rent')}
                />
                <label htmlFor="has_ground_rent" className="text-sm text-slate-700">
                  
                  {t('هل توجد رسوم أرضيات؟')}
                </label>
              </div>

              {hasGroundRent && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    
                    {t('قيمة رسوم الأرضيات')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="input w-full"
                    {...register('ground_rent_amount', {
                      setValueAs: (v) => (v === '' ? undefined : Number(v)),
                    })}
                  />
                  {errors.ground_rent_amount && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.ground_rent_amount.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">{t('ملاحظات')}</label>
              <textarea className="input min-h-[80px] w-full" {...register('notes')} />
            </div>

            <DialogFooter className="gap-2">
              <button type="button" className="btn-secondary" onClick={onClose}>
                
                {t('إلغاء')}
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {mode === 'create' ? t('حفظ التحديث') : t('تحديث')}
              </button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
