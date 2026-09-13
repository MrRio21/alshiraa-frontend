import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  ClipboardList,
  Link2,
  Package,
  Truck,
  ClipboardCheck,
  Wallet,
  ShieldAlert,
  StickyNote,
} from 'lucide-react'
import { useCreateYardEntry, useUpdateYardEntry, useYardEntry } from '../hooks/useYardEntries'
import { yardEntrySchema, type YardEntryFormInput } from '../schemas/yardEntry.schema'
import type { CreateYardEntryInput, UpdateYardEntryInput, YardEntryType } from '../types/yardEntry.type'
import {
  ENTRY_TYPES,
  ENTRY_TYPE_LABELS,
  CONDITION_STATUS_OPTIONS,
  STORAGE_TYPE_OPTIONS,
  PRICING_BASIS_OPTIONS,
} from '../types/yardEntry.type'
import { emptyToNull, toDateTimeLocalValue } from '../utils/yardStay'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardSlots } from '@/features/yards/hooks/useYardSlots'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { ShipmentSelect } from '@/features/transport/components/shared/ShipmentSelect'
import { TransportOrderSelect } from '@/features/transport/components/shared/TransportOrderSelect'
import { ShipmentContainerSelect } from './ShipmentContainerSelect'
import { t } from '@/i18n/t'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

function FormSectionCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  )
}

const CREATE_DEFAULTS: YardEntryFormInput = {
  entry_number: '',
  entry_reference_number: '',
  entry_type: 'standalone',
  yard_slot_id: null,
  client_id: null,
  shipment_id: null,
  shipment_container_id: null,
  transport_order_id: null,
  free_days: 0,
  is_hazardous: false,
  is_refrigerated: false,
  needs_special_handling: false,
}

const optionalNumber = (value: number | null | undefined) =>
  value == null || Number.isNaN(Number(value)) ? null : Number(value)

export function YardEntryFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const entryId = id ? parseInt(id, 10) : 0

  const { data: entry, isLoading: isLoadingEntry } = useYardEntry(isEdit ? entryId : undefined)
  const { mutate: createEntry, isPending: isCreating } = useCreateYardEntry()
  const { mutate: updateEntry, isPending: isUpdating } = useUpdateYardEntry()
  const isPending = isCreating || isUpdating

  const [selectedYardId, setSelectedYardId] = useState<number | null>(null)

  const { data: slotsData } = useYardSlots(
    selectedYardId ?? 0,
    { per_page: 200, status: 'available' },
    !isEdit && selectedYardId != null
  )
  const availableSlots = getPaginatedItems(slotsData)

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<YardEntryFormInput>({
    resolver: zodResolver(yardEntrySchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const shipmentId = watch('shipment_id') ?? null

  useEffect(() => {
    if (!entry) return
    reset({
      entry_number: entry.entry_number,
      entry_reference_number: entry.entry_reference_number ?? '',
      entry_type: entry.entry_type,
      client_id: entry.client_id,
      shipment_id: entry.shipment_id,
      shipment_container_id: entry.shipment_container_id,
      transport_order_id: entry.transport_order_id,
      external_reference: entry.external_reference ?? '',
      external_customer_name: entry.external_customer_name ?? '',
      item_description: entry.item_description ?? '',
      goods_description: entry.goods_description ?? '',
      condition_on_entry: entry.condition_on_entry ?? '',
      notes: entry.notes ?? '',
      inspection_notes: entry.inspection_notes ?? '',
      special_instructions: entry.special_instructions ?? '',
      free_days: entry.free_days,
      entered_at: toDateTimeLocalValue(entry.entered_at),
      expected_exit_at: toDateTimeLocalValue(entry.expected_exit_at),
      weight_kg: entry.weight_kg,
      volume_cbm: entry.volume_cbm,
      packages_count: entry.packages_count,
      seal_number: entry.seal_number ?? '',
      driver_name: entry.driver_name ?? '',
      driver_phone: entry.driver_phone ?? '',
      vehicle_plate: entry.vehicle_plate ?? '',
      transport_notice_number: entry.transport_notice_number ?? '',
      condition_status: entry.condition_status,
      storage_type: entry.storage_type,
      pricing_basis: entry.pricing_basis,
      price: entry.price,
      grace_period_hours: entry.grace_period_hours,
      is_hazardous: entry.is_hazardous,
      is_refrigerated: entry.is_refrigerated,
      needs_special_handling: entry.needs_special_handling,
      scanned_by_device: entry.scanned_by_device ?? '',
    })
    if (entry.yard_id) setSelectedYardId(entry.yard_id)
  }, [entry, reset])

  const onSubmit = (data: YardEntryFormInput) => {
    const shared = {
      client_id: data.client_id ?? null,
      shipment_id: data.shipment_id ?? null,
      shipment_container_id: data.shipment_container_id ?? null,
      transport_order_id: data.transport_order_id ?? null,
      entry_reference_number: emptyToNull(data.entry_reference_number),
      external_reference: emptyToNull(data.external_reference),
      external_customer_name: emptyToNull(data.external_customer_name),
      item_description: emptyToNull(data.item_description),
      goods_description: emptyToNull(data.goods_description),
      condition_on_entry: emptyToNull(data.condition_on_entry),
      notes: emptyToNull(data.notes),
      inspection_notes: emptyToNull(data.inspection_notes),
      special_instructions: emptyToNull(data.special_instructions),
      entry_type: data.entry_type as YardEntryType,
      entered_at: data.entered_at || undefined,
      expected_exit_at: emptyToNull(data.expected_exit_at),
      free_days: data.free_days,
      weight_kg: optionalNumber(data.weight_kg),
      volume_cbm: optionalNumber(data.volume_cbm),
      packages_count: optionalNumber(data.packages_count),
      seal_number: emptyToNull(data.seal_number),
      driver_name: emptyToNull(data.driver_name),
      driver_phone: emptyToNull(data.driver_phone),
      vehicle_plate: emptyToNull(data.vehicle_plate),
      transport_notice_number: emptyToNull(data.transport_notice_number),
      condition_status: optionalNumber(data.condition_status),
      storage_type: optionalNumber(data.storage_type),
      pricing_basis: optionalNumber(data.pricing_basis),
      price: optionalNumber(data.price),
      grace_period_hours: optionalNumber(data.grace_period_hours),
      is_hazardous: Boolean(data.is_hazardous),
      is_refrigerated: Boolean(data.is_refrigerated),
      needs_special_handling: Boolean(data.needs_special_handling),
      scanned_by_device: emptyToNull(data.scanned_by_device),
    }

    if (isEdit) {
      const payload: UpdateYardEntryInput = shared
      updateEntry(
        { id: entryId, data: payload },
        { onSuccess: () => navigate(`/yard-entries/${entryId}`) },
      )
      return
    }

    if (!selectedYardId) return
    const payload: CreateYardEntryInput = {
      ...shared,
      entry_number: data.entry_number,
      yard_id: selectedYardId,
      yard_slot_id: data.yard_slot_id ?? null,
    }
    createEntry(payload, { onSuccess: (created) => navigate(`/yard-entries/${created.id}`) })
  }

  if (isEdit && isLoadingEntry) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              
              {t('سجلات الدخول والخروج')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? t('تعديل سجل الدخول') : t('تسجيل دخول')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${entry?.entry_number}` : t('تسجيل دخول للساحة')}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('الروابط الاختيارية معلوماتية فقط ولن تغيّر الشحنة أو النقل.')}
          </p>
        </div>
        <Link to="/yard-entries">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<ClipboardList className="h-5 w-5" />} title={t('البيانات الأساسية')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                
                {t('رقم الدخول')} <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('entry_number')}
                placeholder="YE-2026-001"
                dir="ltr"
                disabled={isEdit}
              />
              {errors.entry_number && (
                <p className="text-sm text-red-500">{errors.entry_number.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('الرقم المرجعي للدخول')}</Label>
              <Input {...register('entry_reference_number')} placeholder={t('اختياري')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('نوع الدخول')}</Label>
              <select {...register('entry_type')} className={selectClassName}>
                {ENTRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(ENTRY_TYPE_LABELS[type])}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الساحة')} <span className="text-red-500">*</span>
              </Label>
              <YardSelect
                value={selectedYardId}
                allowEmpty
                disabled={isEdit}
                onChange={(yardId) => {
                  setSelectedYardId(yardId)
                  setValue('yard_slot_id', null)
                }}
                className={selectClassName}
              />
            </div>
            {!isEdit && (
              <div className="space-y-2">
                <Label>{t('موقع التخزين')}</Label>
                <select
                  {...register('yard_slot_id', {
                    setValueAs: (v) => (v === '' ? null : Number(v)),
                  })}
                  className={selectClassName}
                  disabled={!selectedYardId}
                >
                  <option value="">{t('— بدون موقع —')}</option>
                  {availableSlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.slot_code}
                    </option>
                  ))}
                </select>
                {selectedYardId != null && availableSlots.length === 0 && (
                  <p className="text-sm text-amber-600">{t('لا توجد مواقع متاحة في هذه الساحة')}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label>{t('وقت الدخول')}</Label>
              <Input type="datetime-local" {...register('entered_at')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('الخروج المتوقع')}</Label>
              <Input type="datetime-local" {...register('expected_exit_at')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Link2 className="h-5 w-5" />} title={t('الربط الاختياري')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('العميل')}</Label>
              <Controller
                name="client_id"
                control={control}
                render={({ field }) => (
                  <ClientSelect
                    value={field.value ?? null}
                    onChange={field.onChange}
                    allowEmpty
                    emptyLabel={t('— بدون عميل —')}
                    className={selectClassName}
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('المرجع الخارجي')}</Label>
              <Input {...register('external_reference')} dir="ltr" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('الشحنة')}</Label>
              <Controller
                name="shipment_id"
                control={control}
                render={({ field }) => (
                  <ShipmentSelect
                    value={field.value ?? null}
                    onChange={(id) => {
                      field.onChange(id)
                      setValue('shipment_container_id', null)
                    }}
                    onShipmentSelected={(shipment) => {
                      if (shipment.client_id) {
                        setValue('client_id', shipment.client_id, { shouldValidate: true })
                      }
                    }}
                  />
                )}
              />
            </div>
            {shipmentId != null && (
              <div className="space-y-2 md:col-span-2">
                <Label>{t('حاوية الشحنة')}</Label>
                <Controller
                  name="shipment_container_id"
                  control={control}
                  render={({ field }) => (
                    <ShipmentContainerSelect
                      shipmentId={shipmentId}
                      value={field.value ?? null}
                      onChange={field.onChange}
                      className={selectClassName}
                    />
                  )}
                />
              </div>
            )}
            <div className="space-y-2 md:col-span-2">
              <Label>{t('أمر النقل')}</Label>
              <Controller
                name="transport_order_id"
                control={control}
                render={({ field }) => (
                  <TransportOrderSelect
                    value={field.value ?? null}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('اسم العميل الخارجي')}</Label>
              <Input {...register('external_customer_name')} />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Package className="h-5 w-5" />} title={t('الحاوية / الحمولة')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>{t('وصف الحمولة')}</Label>
              <textarea
                {...register('item_description')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('وصف البضاعة')}</Label>
              <textarea
                {...register('goods_description')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('الوزن (كجم)')}</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                {...register('weight_kg', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('الحجم (م³)')}</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                {...register('volume_cbm', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('عدد الطرود')}</Label>
              <Input
                type="number"
                min={0}
                {...register('packages_count', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('رقم الختم')}</Label>
              <Input {...register('seal_number')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Truck className="h-5 w-5" />} title={t('السائق والمركبة')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('اسم السائق')}</Label>
              <Input {...register('driver_name')} />
            </div>
            <div className="space-y-2">
              <Label>{t('هاتف السائق')}</Label>
              <Input {...register('driver_phone')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('لوحة المركبة')}</Label>
              <Input {...register('vehicle_plate')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('رقم إشعار النقل')}</Label>
              <Input {...register('transport_notice_number')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<ClipboardCheck className="h-5 w-5" />} title={t('المعاينة والاستلام')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('حالة المعاينة')}</Label>
              <select
                {...register('condition_status', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={selectClassName}
              >
                <option value="">{t('— غير محدد —')}</option>
                {CONDITION_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('حالة الحمولة عند الاستلام')}</Label>
              <Input {...register('condition_on_entry')} placeholder={t('سليم / تالف...')} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('ملاحظات المعاينة')}</Label>
              <textarea
                {...register('inspection_notes')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('جهاز المسح')}</Label>
              <Input {...register('scanned_by_device')} dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Wallet className="h-5 w-5" />} title={t('التخزين والتسعير')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('أيام مجانية')}</Label>
              <Input
                type="number"
                min={0}
                {...register('free_days', { setValueAs: (v) => Number(v) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('نوع التخزين')}</Label>
              <select
                {...register('storage_type', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={selectClassName}
              >
                <option value="">{t('— غير محدد —')}</option>
                {STORAGE_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('أساس التسعير')}</Label>
              <select
                {...register('pricing_basis', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className={selectClassName}
              >
                <option value="">{t('— غير محدد —')}</option>
                {PRICING_BASIS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('السعر')}</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                {...register('price', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('فترة السماح (ساعات)')}</Label>
              <Input
                type="number"
                min={0}
                {...register('grace_period_hours', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<ShieldAlert className="h-5 w-5" />} title={t('معالجة خاصة')}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer rounded-lg border border-slate-200 px-3 py-2">
              <input type="checkbox" {...register('is_hazardous')} className="rounded" />
              
              {t('مواد خطرة')}
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer rounded-lg border border-slate-200 px-3 py-2">
              <input type="checkbox" {...register('is_refrigerated')} className="rounded" />
              
              {t('مبرّد')}
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer rounded-lg border border-slate-200 px-3 py-2">
              <input type="checkbox" {...register('needs_special_handling')} className="rounded" />
              
              {t('يحتاج معالجة خاصة')}
            </label>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<StickyNote className="h-5 w-5" />} title={t('الملاحظات')}>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('ملاحظات عامة')}</Label>
              <textarea
                {...register('notes')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('تعليمات خاصة')}</Label>
              <textarea
                {...register('special_instructions')}
                rows={2}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex flex-wrap items-center justify-end gap-3 pb-8">
          <Link to="/yard-entries" className="w-full sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending || (!isEdit && !selectedYardId)} className="w-full min-w-0 sm:w-auto sm:min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('تسجيل الدخول')}
          </Button>
        </div>
      </form>
    </div>
  )
}
