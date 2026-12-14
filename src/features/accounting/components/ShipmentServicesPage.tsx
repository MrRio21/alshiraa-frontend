import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ArrowRight, Loader2, Package, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  EmptyValue,
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { ShipmentProfitCard } from './reports/ShipmentProfitabilityResults'
import {
  useAccountingShipment,
  useAddShipmentService,
  useDeleteShipmentService,
  useServiceContractPrice,
  useShipmentServiceItems,
  useUpdateShipmentService,
} from '../hooks/useShipmentServices'
import {
  PRICES_VIEW,
  SERVICE_EXPENSES_INDEX,
  SHIPMENT_SERVICES_DESTROY,
  SHIPMENT_SERVICES_STORE,
  SHIPMENT_SERVICES_UPDATE,
  SHIPMENT_PROFITABILITY,
} from '../constants/permissions'
import { shipmentServiceSchema, type ShipmentServiceFormInput } from '../schemas/shipmentService.schema'
import type { ShipmentServiceItem, ShipmentServiceItemInput } from '../types/shipmentService.type'
import { ShipmentLifecycleBadge } from './ShipmentLifecycleBadge'
import { ServiceExpensesDialog } from './expenses/ServiceExpensesDialog'
import { tripLabel } from './tripLabel'
import { t } from '@/i18n/t'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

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

/** Services billed on one shipment: contract price copied in, raise only, optional trip. */
export function ShipmentServicesPage() {
  const shipmentId = Number(useParams().shipmentId ?? 0)
  const canSeePrices = useAuthStore((state) => state.hasPermission(PRICES_VIEW))
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ShipmentServiceItem | null>(null)
  const [expensesOf, setExpensesOf] = useState<number | null>(null)

  const { data: detail, isLoading: detailLoading } = useAccountingShipment(shipmentId)
  const { data: items = [], isLoading } = useShipmentServiceItems(shipmentId)
  const add = useAddShipmentService(shipmentId)
  const update = useUpdateShipmentService(shipmentId)
  const remove = useDeleteShipmentService(shipmentId)
  const isPending = add.isPending || update.isPending

  const shipment = detail?.shipment
  const isCancelled = shipment?.lifecycle_status === 'cancelled'
  const liveTrips = (detail?.trips ?? []).filter((trip) => trip.status !== 'cancelled')
  const canWrite = !isCancelled && detail?.contract != null

  const {
    handleSubmit,
    reset,
    control,
    register,
    setError,
    formState: { errors },
  } = useForm<ShipmentServiceFormInput>({
    resolver: zodResolver(shipmentServiceSchema),
    defaultValues: DEFAULTS,
  })
  const serviceId = useWatch({ control, name: 'service_id' })
  const contractPriceQuery = useServiceContractPrice(shipmentId, editing ? 0 : serviceId)
  const contractPrice = editing ? editing.contract_price : (contractPriceQuery.data ?? null)

  const openCreate = () => {
    setEditing(null)
    reset(DEFAULTS)
    setOpen(true)
  }

  const openEdit = (item: ShipmentServiceItem) => {
    setEditing(item)
    reset({
      service_id: item.service_id,
      transport_trip_id: item.transport_trip_id,
      quantity: String(Number(item.quantity)),
      unit_label: item.unit_label ?? '',
      price: item.price === null ? '' : String(Number(item.price)),
      notes: item.notes ?? '',
    })
    setOpen(true)
  }

  const onSubmit = (form: ShipmentServiceFormInput) => {
    if (canSeePrices && contractPrice !== null && form.price !== '' && Number(form.price) < Number(contractPrice)) {
      setError('price', { type: 'min', message: t('لا يمكن أن يقل السعر عن سعر العقد') })
      return
    }

    const payload = toPayload(form, canSeePrices, editing !== null)
    const done = {
      onSuccess: () => setOpen(false),
      onError: (err: unknown) => {
        for (const [field, messages] of Object.entries(getValidationErrors(err) ?? {})) {
          setError(field as keyof ShipmentServiceFormInput, { type: 'server', message: messages[0] })
        }
      },
    }
    if (editing) update.mutate({ id: editing.id, data: payload }, done)
    else add.mutate(payload, done)
  }

  const grandTotal = items.reduce((sum, item) => sum + Number(item.total ?? 0), 0)
  const columns = [
    { key: 'service', label: t('الخدمة') },
    { key: 'trip', label: t('الرحلة / العربية') },
    { key: 'quantity', label: t('الكمية') },
    ...(canSeePrices
      ? [
          { key: 'contract', label: t('سعر العقد') },
          { key: 'price', label: t('السعر') },
          { key: 'total', label: t('الإجمالي') },
        ]
      : []),
    { key: 'notes', label: t('ملاحظات') },
    { key: 'actions', label: t('الإجراءات') },
  ]

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to="/accounting/shipments" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('خدمات الشحنات')}
          </Link>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold text-slate-800">
            {t('خدمات الشحنة')}
            <span className="font-mono">{shipment?.transaction_number ?? (detailLoading ? '…' : '')}</span>
            <ShipmentLifecycleBadge status={shipment?.lifecycle_status ?? null} />
          </h1>
          <p className="text-sm text-slate-500">
            {shipment?.client ? localizedName(shipment.client) : null}
            {detail?.contract ? ` — ${t('العقد')} ${detail.contract.contract_number}` : null}
          </p>
        </div>
        {canWrite ? (
          <Can permission={SHIPMENT_SERVICES_STORE}>
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('إضافة خدمة')}
            </button>
          </Can>
        ) : null}
      </div>

      {canSeePrices && hasPermission(SHIPMENT_PROFITABILITY) && shipmentId > 0 ? <ShipmentProfitCard shipmentId={shipmentId} /> : null}

      {isCancelled ? (
        <Notice>{t('الشحنة ملغاة، لا يمكن العمل عليها.')}</Notice>
      ) : detail && detail.contract === null ? (
        <Notice>{detail.contract_error ?? t('لا يوجد عقد ساري للعميل')}</Notice>
      ) : null}

      <RegisterTable
        columns={columns}
        footer={
          canSeePrices && items.length > 0 ? (
            <div className="flex justify-end gap-2 px-4 py-3 text-sm">
              <span className="text-slate-500">{t('إجمالي الخدمات')}</span>
              <span dir="ltr" className="font-mono font-bold text-slate-800">
                {formatMoney(grandTotal.toFixed(2))}
              </span>
            </div>
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={columns.length} />
        ) : items.length === 0 ? (
          <EmptyState
            title={t('لا توجد خدمات على الشحنة')}
            description={t('أضف الخدمات المنفذة على الشحنة بسعر العقد')}
            icon={Package}
            colSpan={columns.length}
            action={canWrite && hasPermission(SHIPMENT_SERVICES_STORE) ? { label: t('إضافة خدمة'), onClick: openCreate } : undefined}
          />
        ) : (
          items.map((item) => {
            const name = item.service ? localizedName(item.service) : `#${item.service_id}`
            const raised = item.price !== null && item.contract_price !== null && Number(item.price) > Number(item.contract_price)

            return (
              <RegisterRow key={item.id}>
                <RegisterCell>
                  <span className="font-medium text-slate-800">{name}</span>
                </RegisterCell>
                <RegisterCell>
                  {item.trip ? <span className="text-sm text-slate-700">{tripLabel(item.trip)}</span> : <span className="text-xs text-slate-400">{t('على الشحنة')}</span>}
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono">{Number(item.quantity)}</span>
                  {item.unit_label ? <span className="ms-1 text-sm text-slate-500">{item.unit_label}</span> : null}
                </RegisterCell>
                {canSeePrices ? (
                  <>
                    <RegisterCell>
                      <span dir="ltr" className="font-mono text-slate-500">{formatMoney(item.contract_price ?? '0')}</span>
                    </RegisterCell>
                    <RegisterCell>
                      <span dir="ltr" className={cn('font-mono', raised ? 'font-semibold text-amber-700' : 'text-slate-800')}>
                        {formatMoney(item.price ?? '0')}
                      </span>
                    </RegisterCell>
                    <RegisterCell>
                      <span dir="ltr" className="font-mono font-semibold text-slate-800">{formatMoney(item.total ?? '0')}</span>
                    </RegisterCell>
                  </>
                ) : null}
                <RegisterCell>{item.notes ? <span className="text-sm text-slate-600">{item.notes}</span> : <EmptyValue />}</RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center justify-center gap-0.5">
                    {hasPermission(SERVICE_EXPENSES_INDEX) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-teal-50 hover:text-teal-700')}
                        title={t('المصروفات')}
                        aria-label={`${t('المصروفات')} ${name}`}
                        onClick={() => setExpensesOf(item.id)}
                      >
                        <Wallet className="h-4 w-4" />
                      </button>
                    ) : null}
                  {canWrite ? (
                    <>
                      <Can permission={SHIPMENT_SERVICES_UPDATE}>
                        <button
                          type="button"
                          className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
                          title={t('تعديل')}
                          aria-label={`${t('تعديل')} ${name}`}
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </Can>
                      <Can permission={SHIPMENT_SERVICES_DESTROY}>
                        <button
                          type="button"
                          className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                          title={t('حذف')}
                          aria-label={`${t('حذف')} ${name}`}
                          onClick={() => {
                            if (confirm(`${t('حذف الخدمة')} "${name}"؟`)) remove.mutate(item.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Can>
                    </>
                  ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>

      <ServiceExpensesDialog
        item={expensesOf === null ? null : (items.find((row) => row.id === expensesOf) ?? null)}
        onClose={() => setExpensesOf(null)}
      />

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto bg-white p-6"
            data-testid="shipment-service-form"
          >
            <h3 className="font-semibold text-slate-800">{editing ? t('تعديل خدمة') : t('إضافة خدمة على الشحنة')}</h3>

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
              <Label htmlFor="shipment-service-trip">{t('الرحلة / العربية')}</Label>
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
                {t('اربط الخدمة بالرحلة لو اتنفذت على نقلة معينة، عشان تظهر في تقارير الرحلة والعربية والسائق')}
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
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t('إلغاء')}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
                {t('حفظ')}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </TransportListPageLayout>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      {children}
    </div>
  )
}
