import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Search, X } from 'lucide-react'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { getValidationErrors } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import { PRICES_VIEW } from '../constants/permissions'
import {
  useAccountingShipment,
  useAccountingShipments,
  useAddShipmentService,
  useServiceContractPrice,
  useUpdateShipmentService,
} from '../hooks/useShipmentServices'
import { shipmentServiceSchema, type ShipmentServiceFormInput } from '../schemas/shipmentService.schema'
import type { ShipmentServiceItem, ShipmentServiceItemInput } from '../types/shipmentService.type'
import { ShipmentLifecycleBadge } from './ShipmentLifecycleBadge'
import { tripLabel } from './tripLabel'

const DEFAULTS: ShipmentServiceFormInput = {
  service_id: 0,
  transport_trip_id: null,
  quantity: '1',
  unit_label: '',
  price: '',
  notes: '',
}

function toPayload(form: ShipmentServiceFormInput, canSeePrices: boolean, isEdit: boolean): ShipmentServiceItemInput {
  return {
    ...(isEdit ? {} : { service_id: form.service_id }),
    transport_trip_id: form.transport_trip_id,
    quantity: Number(form.quantity),
    unit_label: form.unit_label?.trim() || null,
    ...(canSeePrices ? { price: form.price === '' ? null : Number(form.price) } : {}),
    notes: form.notes?.trim() || null,
  }
}

/** Find a shipment by its number, bill of lading or client, without leaving the form. */
function ShipmentPicker({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) {
  const [search, setSearch] = useState('')
  const { data: detail } = useAccountingShipment(value ?? 0)
  const { data, isFetching } = useAccountingShipments({ page: 1, per_page: 8, search: search || undefined })
  const shipments = getPaginatedItems(data)
  const total = getTotalCount(data)

  if (value !== null) {
    const shipment = detail?.shipment
    return (
      <div className="space-y-1">
        <Label>{t('الشحنة')} <span className="text-red-500">*</span></Label>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" data-testid="picked-shipment">
          <div className="min-w-0">
            <span className="font-mono font-semibold text-slate-800">{shipment?.transaction_number ?? '…'}</span>
            {shipment?.client ? <span className="ms-2 text-sm text-slate-500">{localizedName(shipment.client)}</span> : null}
          </div>
          <button type="button" className="inline-flex items-center gap-1 text-xs text-navy-700 hover:underline" onClick={() => onChange(null)}>
            <X className="h-3.5 w-3.5" />
            {t('تغيير')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <Label htmlFor="service-shipment-search">{t('الشحنة')} <span className="text-red-500">*</span></Label>
      <FieldInput
        id="service-shipment-search"
        startIcon={Search}
        placeholder={t('ابحث برقم المعاملة أو البوليصة أو الحاوية أو اسم العميل...')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200" role="listbox" aria-label={t('الشحنات')}>
        {shipments.length === 0 ? (
          <li className="px-3 py-3 text-center text-sm text-slate-400">{isFetching ? t('جارٍ البحث...') : t('لا توجد شحنات')}</li>
        ) : (
          shipments.map((shipment) => (
            <li key={shipment.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                disabled={shipment.lifecycle_status === 'cancelled'}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                onClick={() => onChange(shipment.id)}
              >
                <span className="min-w-0">
                  <span className="font-mono text-sm font-semibold text-slate-800">{shipment.transaction_number}</span>
                  {shipment.client ? <span className="ms-2 text-xs text-slate-500">{localizedName(shipment.client)}</span> : null}
                </span>
                <ShipmentLifecycleBadge status={shipment.lifecycle_status} />
              </button>
            </li>
          ))
        )}
      </ul>
      {total > shipments.length ? (
        <p className="text-xs text-slate-500">
          {search ? t('أول {{shown}} نتيجة من {{total}} — زِد البحث لتضييق النتائج', { shown: shipments.length, total }) : t('أحدث {{shown}} شحنات من {{total}} — ابحث للوصول لأي شحنة', { shown: shipments.length, total })}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Adds or edits a service on a shipment: contract price copied in, raise only,
 * optional trip. Without shipmentId the shipment is picked inside the form.
 */
export function ShipmentServiceFormDialog({ shipmentId, editing, onClose }: {
  shipmentId: number | null
  editing: ShipmentServiceItem | null
  onClose: () => void
}) {
  const canSeePrices = useAuthStore((state) => state.hasPermission(PRICES_VIEW))
  const [picked, setPicked] = useState<number | null>(null)
  const targetId = shipmentId ?? picked ?? 0
  const { data: detail } = useAccountingShipment(targetId)
  const add = useAddShipmentService(targetId)
  const update = useUpdateShipmentService(targetId)
  const isPending = add.isPending || update.isPending
  const liveTrips = (detail?.trips ?? []).filter((trip) => trip.status !== 'cancelled')
  const blocked = shipmentId !== null || !detail
    ? null
    : detail.shipment.lifecycle_status === 'cancelled'
      ? t('الشحنة ملغاة، لا يمكن العمل عليها.')
      : detail.contract === null
        ? (detail.contract_error ?? t('لا يوجد عقد ساري للعميل'))
        : null

  const {
    handleSubmit,
    reset,
    control,
    register,
    setError,
    formState: { errors },
  } = useForm<ShipmentServiceFormInput>({
    resolver: zodResolver(shipmentServiceSchema),
    defaultValues: editing
      ? {
          service_id: editing.service_id,
          transport_trip_id: editing.transport_trip_id,
          quantity: String(Number(editing.quantity)),
          unit_label: editing.unit_label ?? '',
          price: editing.price === null ? '' : String(Number(editing.price)),
          notes: editing.notes ?? '',
        }
      : DEFAULTS,
  })
  const serviceId = useWatch({ control, name: 'service_id' })
  const contractPriceQuery = useServiceContractPrice(targetId, editing ? 0 : serviceId)
  const contractPrice = editing ? editing.contract_price : (contractPriceQuery.data ?? null)

  const onSubmit = (form: ShipmentServiceFormInput) => {
    if (targetId === 0) return
    if (canSeePrices && contractPrice !== null && form.price !== '' && Number(form.price) < Number(contractPrice)) {
      setError('price', { type: 'min', message: t('لا يمكن أن يقل السعر عن سعر العقد') })
      return
    }

    const payload = toPayload(form, canSeePrices, editing !== null)
    const done = {
      onSuccess: onClose,
      onError: (err: unknown) => {
        for (const [field, messages] of Object.entries(getValidationErrors(err) ?? {})) {
          setError(field as keyof ShipmentServiceFormInput, { type: 'server', message: messages[0] })
        }
      },
    }
    if (editing) update.mutate({ id: editing.id, data: payload }, done)
    else add.mutate(payload, done)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto bg-white p-6"
        data-testid="shipment-service-form"
      >
        <h3 className="font-semibold text-slate-800">{editing ? t('تعديل خدمة') : t('إضافة خدمة على الشحنة')}</h3>
          {shipmentId === null ? (
            <ShipmentPicker value={picked} onChange={(id) => { setPicked(id); reset(DEFAULTS) }} />
          ) : null}
          {blocked ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{blocked}</p> : null}

        <div className="space-y-2">
          <Label>
            {t('الخدمة')} <span className="text-red-500">*</span>
          </Label>
          <Controller
            name="service_id"
            control={control}
            render={({ field }) => (
              <ResourceOptionSelect
                resourcePath="services"
                value={field.value || null}
                onChange={(id) => field.onChange(id ?? 0)}
                disabled={editing !== null}
                emptyLabel={t('— اختر الخدمة —')}
                selectedFallback={editing?.service ? { id: editing.service.id, name: localizedName(editing.service) } : null}
              />
            )}
          />
          {errors.service_id ? <p className="text-sm text-red-500">{errors.service_id.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="shipment-service-trip">{t('الرحلة / المركبة')}</Label>
          <Controller
            name="transport_trip_id"
            control={control}
            render={({ field }) => (
              <select
                id="shipment-service-trip"
                className="input w-full"
                value={field.value ?? ''}
                onChange={(event) => field.onChange(event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">{t('على الشحنة كلها (بدون رحلة)')}</option>
                {liveTrips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {tripLabel(trip)}
                  </option>
                ))}
              </select>
            )}
          />
          <p className="text-xs text-slate-500">
            {t('اربط الخدمة بالرحلة إذا نُفذت على نقلة محددة، لتظهر في تقارير الرحلة والمركبة والسائق')}
          </p>
          {errors.transport_trip_id ? <p className="text-sm text-red-500">{errors.transport_trip_id.message}</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="shipment-service-quantity">
              {t('الكمية')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="quantity"
              control={control}
              render={({ field }) => (
                <NumberInput id="shipment-service-quantity" value={field.value} onValueChange={field.onChange} />
              )}
            />
            {errors.quantity ? <p className="text-sm text-red-500">{errors.quantity.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="shipment-service-unit">{t('الوحدة')}</Label>
            <input
              id="shipment-service-unit"
              className="input w-full"
              placeholder={t('يوم، ملف، وحدة...')}
              {...register('unit_label')}
            />
          </div>
        </div>

        {canSeePrices ? (
          <div className="space-y-2">
            <Label htmlFor="shipment-service-price">{t('السعر')}</Label>
            <Controller
              name="price"
              control={control}
              render={({ field }) => (
                <NumberInput
                  id="shipment-service-price"
                  value={field.value}
                  onValueChange={field.onChange}
                  unit={t('ر.س')}
                  className="pr-12"
                  placeholder={contractPrice !== null ? String(Number(contractPrice)) : undefined}
                />
              )}
            />
            <p className="text-xs text-slate-500">
              {contractPriceQuery.isFetching
                ? t('جارٍ جلب سعر العقد...')
                : contractPrice !== null
                  ? `${t('سعر العقد')}: ${formatMoney(contractPrice)} — ${t('اتركه فارغاً لسعر العقد، ويمكن الزيادة فقط')}`
                  : contractPriceQuery.isError
                    ? t('الخدمة غير مسعّرة في عقد العميل')
                    : t('اختر الخدمة لعرض سعر العقد')}
            </p>
            {errors.price ? <p className="text-sm text-red-500">{errors.price.message}</p> : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="shipment-service-notes">{t('ملاحظات')}</Label>
          <textarea id="shipment-service-notes" className="input min-h-[64px]" {...register('notes')} />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="submit" disabled={isPending || targetId === 0 || blocked !== null}>
            {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('حفظ')}
          </Button>
        </div>
      </form>
    </div>
  )
}
