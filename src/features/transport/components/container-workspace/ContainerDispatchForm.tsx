import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Building2, Loader2, MapPin, Play, Truck, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYard } from '@/features/yards/hooks/useYards'
import { CarrierSelect } from '../shared/CarrierSelect'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import { TransportLocationSelect } from '../shared/TransportLocationSelect'
import { TransportVehicleSelect } from '../shared/TransportVehicleSelect'
import { TransportAvailabilityWarning } from '../trips/TransportAvailabilityWarning'
import { useTransportDriver, useTransportDriverAvailability } from '../../hooks/useTransportDrivers'
import {
  useTransportVehicle,
  useTransportVehicleAvailability,
  useTransportVehicles,
} from '../../hooks/useTransportVehicles'
import { useAuthStore } from '@/store/authStore'
import type { TransportCarrier } from '../../types/transportCarrier.types'
import type { TransportVehicle } from '../../types/transportVehicle.types'
import type { TransportOrderContainer } from '../../types/transportOrder.type'
import type {
  CreateTransportContainerMovementPayload,
  TransportMovementExecutionInput,
  TransportTrip,
} from '../../types/transportTrip.type'
import {
  CARRIER_EDIT_ACTION_LABEL,
  CARRIER_SUPPLIER_REQUIRED_MESSAGE,
  MOVEMENT_EXECUTION_OPTIONS,
  MOVEMENT_YARD_KIND_OPTIONS,
} from '../../constants/transportMovement.constants'
import {
  buildContainerMovementPayload,
  carrierDisplayName,
  carrierHasLinkedSupplier,
  containerCustomerPriceNeedsSave,
  formatDispatchRoute,
  formatSupplierCost,
  originUsesPreviousYard,
  resolveDestinationTypeFromYardToggle,
  resolveNextMovementOrigin,
  validateContainerDispatchPrice,
  validateContainerMovementDraft,
  type ContainerMovementDispatchDraft,
  type MovementYardKind,
} from '../../utils/transportMovement.helpers'
import {
  containerCustomerPriceValue,
  formatContainerCustomerPrice,
  formatContainerDestination,
} from '../../utils/transportOrderContainer.helpers'
import {
  formatPlanningPointLabel,
  formatTransportCityName,
  fromDatetimeLocalValue,
  planningLocationSelectFallback,
  planningPointLocationId,
} from '../../utils/transportOrder.helpers'
import { findSuggestedVehicleForDriver } from '../../utils/transportTrip.helpers'
import { t } from '@/i18n/t'

export interface ContainerDispatchSubmitValue {
  payload: CreateTransportContainerMovementPayload
  customerPrice: number
  priceChanged: boolean
}

export interface ContainerDispatchFormProps {
  container: TransportOrderContainer
  currencyCode?: string | null
  carriers: TransportCarrier[]
  previousMovement?: TransportTrip | null
  progressStatus?: string | null
  submitting?: boolean
  canEditPrice?: boolean
  onSubmit: (value: ContainerDispatchSubmitValue) => void
  onCancel: () => void
}

function ChoiceButton({
  selected,
  label,
  description,
  icon,
  tone = 'navy',
  onClick,
  testId,
  className = '',
}: {
  selected: boolean
  label: string
  description?: string
  icon?: ReactNode
  tone?: 'navy' | 'emerald' | 'amber'
  onClick: () => void
  testId?: string
  className?: string
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors',
        selected && tone === 'emerald' && 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-[0_1px_2px_rgba(16,185,129,0.18)]',
        selected && tone === 'amber' && 'border-amber-500 bg-amber-50 text-amber-950 shadow-[0_1px_2px_rgba(245,158,11,0.18)]',
        selected && tone === 'navy' && 'border-navy-700 bg-navy-50 text-navy-900 shadow-[0_1px_2px_rgba(27,79,156,0.12)]',
        !selected && 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
        className
      )}
    >
      {icon ? (
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            selected && tone === 'emerald' && 'bg-white text-emerald-600',
            selected && tone === 'amber' && 'bg-white text-amber-600',
            selected && tone === 'navy' && 'bg-white text-navy-700',
            !selected && 'bg-slate-50 text-slate-500'
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-5">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[11px] font-normal leading-4 text-slate-500">
            {description}
          </span>
        ) : null}
      </span>
    </button>
  )
}

function Section({
  title,
  testId,
  children,
  description,
  icon: Icon,
  iconClassName = 'bg-navy-50 text-navy-700',
  className,
}: {
  title: string
  testId?: string
  children: ReactNode
  description?: string
  icon?: LucideIcon
  iconClassName?: string
  className?: string
}) {
  return (
    <section
      className={cn(
        'rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]',
        className
      )}
      data-testid={testId}
    >
      <div className="flex items-start gap-2.5">
        {Icon ? (
          <span
            className={cn(
              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
              iconClassName
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {description ? <p className="mt-0.5 text-[11px] text-slate-400">{description}</p> : null}
        </div>
      </div>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}

function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-slate-600">{label}</Label>
      {children}
      {hint ? <p className="text-[11px] text-slate-400">{hint}</p> : null}
    </div>
  )
}

function SummaryRow({ label, value, testId }: { label: string; value: ReactNode; testId?: string }) {
  return (
    <div className="flex items-start justify-between gap-3" data-testid={testId}>
      <dt className="shrink-0 text-[11px] text-slate-400">{label}</dt>
      <dd className="min-w-0 text-end text-sm font-medium text-slate-800">{value}</dd>
    </div>
  )
}

function priceInputValue(price: string | number | null | undefined): string {
  const value = containerCustomerPriceValue(price)
  return value == null ? '' : String(value)
}

export function ContainerDispatchForm({
  container,
  currencyCode,
  carriers,
  previousMovement = null,
  progressStatus = null,
  submitting = false,
  canEditPrice = true,
  onSubmit,
  onCancel,
}: ContainerDispatchFormProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canEditCarrier = hasPermission('transport-carriers.update')
  const canViewDriverAvailability = hasPermission('transport-drivers.availability')
  const canViewVehicleAvailability = hasPermission('transport-vehicles.availability')

  const previousCompanyYardId =
    previousMovement?.company_yard_id ?? previousMovement?.company_yard?.id ?? null
  const { data: previousCompanyYard } = useYard(previousCompanyYardId ?? undefined)
  const origin = useMemo(
    () =>
      resolveNextMovementOrigin(container, previousMovement, {
        progressStatus,
        companyYard: previousCompanyYard,
      }),
    [container, previousMovement, progressStatus, previousCompanyYard]
  )
  const originLocked = originUsesPreviousYard(origin)

  const [executionType, setExecutionType] = useState<TransportMovementExecutionInput>('internal')
  const [driverId, setDriverId] = useState<number | null>(null)
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [vehicleTouched, setVehicleTouched] = useState(false)
  const [carrierId, setCarrierId] = useState<number | null>(null)
  const [supplierCost, setSupplierCost] = useState('')
  const [deliverToYard, setDeliverToYard] = useState(false)
  const [yardKind, setYardKind] = useState<MovementYardKind>('company_yard')
  const [companyYardId, setCompanyYardId] = useState<number | null>(null)
  const [externalYardName, setExternalYardName] = useState('')
  const [externalYardCityId, setExternalYardCityId] = useState<number | null>(null)
  const [externalYardAddress, setExternalYardAddress] = useState('')
  const [externalYardUrl, setExternalYardUrl] = useState('')
  const [pickupCityId, setPickupCityId] = useState<number | null>(origin.pickup_city_id)
  const [pickupLocationId, setPickupLocationId] = useState<number | null>(
    origin.pickup_location_id ?? planningPointLocationId(container.pickup)
  )
  const [deliveryCityId, setDeliveryCityId] = useState<number | null>(
    container.delivery?.city_id ?? container.delivery?.city?.id ?? null
  )
  const [deliveryLocationId, setDeliveryLocationId] = useState<number | null>(
    planningPointLocationId(container.delivery)
  )
  const [customerPrice, setCustomerPrice] = useState(() => priceInputValue(container.customer_price))
  const [plannedStart, setPlannedStart] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const destinationType = resolveDestinationTypeFromYardToggle(deliverToYard, yardKind)
  const selectedCarrier = useMemo(
    () => carriers.find((carrier) => carrier.id === carrierId) ?? null,
    [carriers, carrierId]
  )
  const { data: selectedDriver } = useTransportDriver(driverId ?? undefined)
  const { data: selectedVehicle } = useTransportVehicle(vehicleId ?? undefined)
  const { data: vehiclesPage, isLoading: isVehiclesLoading } = useTransportVehicles({
    per_page: 100,
    page: 1,
    status: 'active',
    ownership_type: 'company',
  })
  const vehicles = useMemo(() => getPaginatedItems(vehiclesPage), [vehiclesPage])
  const suggestedVehicle = useMemo(
    () => findSuggestedVehicleForDriver(vehicles, driverId),
    [vehicles, driverId]
  )

  useEffect(() => {
    if (executionType !== 'internal' || vehicleTouched || isVehiclesLoading) return
    const nextId = suggestedVehicle?.id ?? null
    if (nextId === vehicleId) return
    if (!driverId) {
      if (vehicleId != null) setVehicleId(null)
      return
    }
    if (nextId != null) setVehicleId(nextId)
  }, [
    driverId,
    executionType,
    isVehiclesLoading,
    suggestedVehicle,
    vehicleId,
    vehicleTouched,
  ])
  const { data: selectedCompanyYard } = useYard(companyYardId ?? undefined)
  const { data: driverAvailability } = useTransportDriverAvailability(
    driverId ?? undefined,
    Boolean(driverId) && canViewDriverAvailability && executionType === 'internal'
  )
  const { data: vehicleAvailability } = useTransportVehicleAvailability(
    vehicleId ?? undefined,
    Boolean(vehicleId) && canViewVehicleAvailability && executionType === 'internal'
  )

  const pickupSnapshot = originLocked
    ? {
        pickup_city_id: origin.pickup_city_id,
        pickup_location_id: origin.pickup_location_id,
        pickup_location_url: origin.pickup_location_url,
      }
    : {
        pickup_city_id: pickupCityId,
        pickup_location_id: pickupLocationId,
        pickup_location_url: container.pickup?.location_url ?? null,
      }

  const draft: ContainerMovementDispatchDraft = {
    destination_type: destinationType,
    execution_type: executionType,
    driver_id: executionType === 'internal' ? driverId : null,
    vehicle_id: executionType === 'internal' ? vehicleId : null,
    carrier_id: executionType === 'external' ? carrierId : null,
    supplier_cost: executionType === 'external' ? supplierCost : null,
    company_yard_id: destinationType === 'company_yard' ? companyYardId : null,
    external_yard_name: destinationType === 'external_yard' ? externalYardName : null,
    external_yard_city_id: destinationType === 'external_yard' ? externalYardCityId : null,
    external_yard_address: destinationType === 'external_yard' ? externalYardAddress : null,
    external_yard_location_url: destinationType === 'external_yard' ? externalYardUrl : null,
    pickup_city_id: pickupSnapshot.pickup_city_id,
    pickup_location_id: pickupSnapshot.pickup_location_id,
    pickup_location_url: pickupSnapshot.pickup_location_url,
    delivery_city_id: destinationType === 'customer' ? deliveryCityId : null,
    delivery_location_id: destinationType === 'customer' ? deliveryLocationId : null,
    location_url: destinationType === 'customer' ? container.delivery?.location_url ?? null : null,
    notes,
    planned_start_at: plannedStart ? fromDatetimeLocalValue(plannedStart) : null,
  }

  const carrierMissingSupplier =
    executionType === 'external' && Boolean(carrierId) && !carrierHasLinkedSupplier(selectedCarrier)
  const parsedCustomerPrice = canEditPrice
    ? containerCustomerPriceValue(customerPrice)
    : containerCustomerPriceValue(container.customer_price)

  const handleExecutionChange = (next: TransportMovementExecutionInput) => {
    setExecutionType(next)
    setFormError(null)
    if (next === 'internal') {
      setCarrierId(null)
      setSupplierCost('')
    } else {
      setDriverId(null)
      setVehicleId(null)
      setVehicleTouched(false)
    }
  }

  const handleDriverChange = (id: number | null) => {
    setDriverId(id)
    setFormError(null)
  }

  const handleVehicleChange = (id: number | null, vehicle?: TransportVehicle | null) => {
    setVehicleTouched(true)
    setVehicleId(id)
    setFormError(null)
    if (!driverId && vehicle?.default_driver_id) {
      setDriverId(vehicle.default_driver_id)
    }
  }

  const handleYardToggle = (enabled: boolean) => {
    setDeliverToYard(enabled)
    setFormError(null)
    if (!enabled) {
      setYardKind('company_yard')
      setCompanyYardId(null)
      setExternalYardName('')
      setExternalYardCityId(null)
      setExternalYardAddress('')
      setExternalYardUrl('')
    }
  }

  const handleYardKindChange = (next: MovementYardKind) => {
    setYardKind(next)
    setFormError(null)
    if (next === 'company_yard') {
      setExternalYardName('')
      setExternalYardCityId(null)
      setExternalYardAddress('')
      setExternalYardUrl('')
    } else {
      setCompanyYardId(null)
    }
  }

  const handleSubmit = () => {
    const priceError = validateContainerDispatchPrice(
      canEditPrice ? customerPrice : container.customer_price
    )
    if (priceError) {
      setFormError(priceError)
      return
    }
    const error = validateContainerMovementDraft(draft, selectedCarrier)
    if (error) {
      setFormError(error)
      return
    }
    if (parsedCustomerPrice == null) {
      setFormError(t('أدخل سعر النقل'))
      return
    }
    setFormError(null)
    onSubmit({
      payload: buildContainerMovementPayload(draft),
      customerPrice: parsedCustomerPrice,
      priceChanged: canEditPrice
        ? containerCustomerPriceNeedsSave(container.customer_price, parsedCustomerPrice)
        : false,
    })
  }

  const fromLabel = originLocked ? origin.label : formatPlanningPointLabel(container.pickup)
  const toLabel = !deliverToYard
    ? formatContainerDestination(container)
    : yardKind === 'company_yard'
      ? selectedCompanyYard?.name?.trim() ||
        selectedCompanyYard?.name_ar?.trim() ||
        selectedCompanyYard?.code?.trim() ||
        t('ساحة الشركة')
      : externalYardName.trim() || t('ساحة خارجية')
  const driverLabel =
    selectedDriver?.name_ar?.trim() ||
    selectedDriver?.name_en?.trim() ||
    selectedDriver?.driver_code?.trim() ||
    (driverId ? t('تم الاختيار') : '—')
  const vehicleLabel =
    selectedVehicle?.plate_number?.trim() ||
    selectedVehicle?.vehicle_code?.trim() ||
    suggestedVehicle?.plate_number?.trim() ||
    suggestedVehicle?.vehicle_code?.trim() ||
    (vehicleId ? t('تم الاختيار') : '—')
  const suggestedVehicleApplied =
    Boolean(suggestedVehicle) && vehicleId === suggestedVehicle?.id && !vehicleTouched
  const pickupCityName =
    pickupCityId != null &&
    (pickupCityId === origin.pickup_city_id ||
      pickupCityId === container.pickup?.city_id ||
      pickupCityId === container.pickup?.city?.id)
      ? formatTransportCityName(container.pickup?.city)
      : null
  const deliveryCityName =
    deliveryCityId != null &&
    (deliveryCityId === container.delivery?.city_id ||
      deliveryCityId === container.delivery?.city?.id)
      ? formatTransportCityName(container.delivery?.city)
      : null
  const summaryPrice = formatContainerCustomerPrice(
    parsedCustomerPrice ?? customerPrice,
    currencyCode
  )
  const priceLabel = executionType === 'internal' ? t('سعر الحمولة') : t('سعر النقل')

  return (
    <div
      className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20.5rem]"
      data-testid="dispatch-page-layout"
    >
      <div className="space-y-3">
        <div
          className={cn(
            'rounded-xl border border-slate-200/80 border-t-4 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]',
            executionType === 'internal' ? 'border-t-emerald-500' : 'border-t-amber-500'
          )}
        >
          <div data-testid="dispatch-method-section">
            <div className="mb-3 flex items-start gap-2.5">
              <span
                className={cn(
                  'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                  executionType === 'internal'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                )}
              >
                <Truck className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-800">{t('طريقة النقل')}</h2>
                <p className="mt-0.5 text-[11px] text-slate-400">{t('اختر من ينفّذ الحركة')}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MOVEMENT_EXECUTION_OPTIONS.map((option) => (
                <ChoiceButton
                  key={option.value}
                  selected={executionType === option.value}
                  label={t(option.label)}
                  description={
                    option.value === 'internal' ? t('سائق وسيارة الشركة') : t('شركة نقل خارجية')
                  }
                  icon={
                    option.value === 'internal' ? (
                      <Truck className="h-4 w-4" />
                    ) : (
                      <Building2 className="h-4 w-4" />
                    )
                  }
                  tone={option.value === 'internal' ? 'emerald' : 'amber'}
                  testId={`execution-${option.value}`}
                  className="w-full"
                  onClick={() => handleExecutionChange(option.value)}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4" data-testid="dispatch-execution-section">
            <h3 className="mb-3 text-xs font-semibold text-slate-500">{t('بيانات التنفيذ')}</h3>
            {executionType === 'internal' ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="internal-execution-fields">
                <Field label={t('السائق')}>
                  <TransportDriverSelect
                    value={driverId}
                    onChange={handleDriverChange}
                    driverType="company"
                  />
                  <TransportAvailabilityWarning kind="driver" availability={driverAvailability} />
                </Field>
                <Field
                  label={t('السيارة')}
                  hint={
                    suggestedVehicleApplied
                      ? t('المركبة المقترحة للسائق')
                      : driverId && !suggestedVehicle && !isVehiclesLoading && !vehicleTouched
                        ? t('لا توجد مركبة افتراضية مرتبطة بهذا السائق — اختر المركبة يدوياً.')
                        : undefined
                  }
                >
                  <TransportVehicleSelect
                    value={vehicleId}
                    onChange={handleVehicleChange}
                    ownershipType="company"
                  />
                  <TransportAvailabilityWarning kind="vehicle" availability={vehicleAvailability} />
                </Field>
              </div>
            ) : (
              <div className="space-y-3" data-testid="external-execution-fields">
                <Field label={t('شركة النقل')}>
                  <CarrierSelect value={carrierId} onChange={setCarrierId} />
                  {carriers.length === 0 ? (
                    <p className="text-[11px] text-amber-800">{t('لا توجد شركات نقل متاحة حالياً.')}</p>
                  ) : null}
                </Field>
                {carrierMissingSupplier ? (
                  <div
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
                    data-testid="carrier-incomplete-setup"
                  >
                    <p>{t(CARRIER_SUPPLIER_REQUIRED_MESSAGE)}</p>
                    {canEditCarrier && carrierId ? (
                      <Link
                        to={`/transport/carriers/${carrierId}/edit`}
                        className="mt-1 inline-block text-xs font-medium text-navy-700 hover:underline"
                      >
                        {t(CARRIER_EDIT_ACTION_LABEL)}
                      </Link>
                    ) : null}
                  </div>
                ) : null}
                <Field
                  label={t('تكلفة الناقل')}
                  hint={t('ما تستحقه شركة النقل مقابل هذه الحركة — ليس سعر البيع للعميل.')}
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    dir="ltr"
                    className="input py-2 text-sm"
                    value={supplierCost}
                    onChange={(event) => setSupplierCost(event.target.value)}
                    data-testid="supplier-cost"
                  />
                </Field>
              </div>
            )}
          </div>
        </div>

        <Section
          title={t('مسار النقل')}
          testId="dispatch-route-section"
          icon={MapPin}
          iconClassName="bg-sky-100 text-sky-700"
          className="border-t-4 border-t-sky-500"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-start">
            <div
              className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50/80 p-3"
              data-testid="dispatch-from"
            >
              <Label className="text-xs font-semibold text-sky-800">{t('من')}</Label>
              {originLocked ? (
                <div className="rounded-lg border border-sky-100 bg-white px-3 py-2.5 text-sm">
                  <p className="font-medium text-slate-800">{origin.label}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <CitySelect
                    value={pickupCityId}
                    onChange={setPickupCityId}
                    allowEmpty
                    emptyLabel={t('— اختر المدينة —')}
                    selectedFallback={
                      container.pickup?.city
                        ? {
                            id: container.pickup.city.id,
                            name:
                              container.pickup.city.name_ar ||
                              container.pickup.city.name_en ||
                              String(container.pickup.city.id),
                          }
                        : null
                    }
                  />
                  <TransportLocationSelect
                    value={pickupLocationId}
                    onChange={(id) => setPickupLocationId(id)}
                    city={pickupCityName}
                    selectedFallback={planningLocationSelectFallback(container.pickup?.location)}
                  />
                </div>
              )}
            </div>
            <div className="hidden items-center justify-center pt-8 text-navy-500 md:flex" aria-hidden>
              <ArrowLeft className="h-5 w-5" />
            </div>
            <div
              className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3"
              data-testid="dispatch-to"
            >
              <Label className="text-xs font-semibold text-emerald-800">{t('إلى')}</Label>
              {!deliverToYard ? (
                <div className="space-y-2">
                  <CitySelect
                    value={deliveryCityId}
                    onChange={setDeliveryCityId}
                    allowEmpty
                    emptyLabel={t('— اختر المدينة —')}
                    selectedFallback={
                      container.delivery?.city
                        ? {
                            id: container.delivery.city.id,
                            name:
                              container.delivery.city.name_ar ||
                              container.delivery.city.name_en ||
                              String(container.delivery.city.id),
                          }
                        : null
                    }
                  />
                  <TransportLocationSelect
                    value={deliveryLocationId}
                    onChange={(id) => setDeliveryLocationId(id)}
                    city={deliveryCityName}
                    selectedFallback={planningLocationSelectFallback(container.delivery?.location)}
                  />
                  {container.delivery?.location_url?.trim() ? (
                    <a
                      href={container.delivery.location_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-[11px] font-medium text-navy-700 hover:underline"
                      dir="ltr"
                    >
                      {container.delivery.location_url}
                    </a>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-100 bg-white px-3 py-2.5 text-sm">
                  <p className="font-medium text-slate-800">{toLabel}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2" data-testid="dispatch-yard-section">
            <label
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5',
                deliverToYard ? 'border-navy-200 bg-navy-50/70' : 'border-slate-200 bg-slate-50'
              )}
            >
              <span>
                <span className="block text-sm font-medium text-slate-800">{t('التسليم إلى ساحة')}</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {t('بدل التسليم المباشر للعميل')}
                </span>
              </span>
              <Checkbox
                checked={deliverToYard}
                onChange={(event) => handleYardToggle(event.target.checked)}
                data-testid="yard-delivery-toggle"
              />
            </label>
            {deliverToYard ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">{t('نوع الساحة')}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {MOVEMENT_YARD_KIND_OPTIONS.map((option) => (
                      <ChoiceButton
                        key={option.value}
                        selected={yardKind === option.value}
                        label={t(option.label)}
                        testId={`yard-kind-${option.value}`}
                        className="w-full justify-center py-2"
                        onClick={() => handleYardKindChange(option.value)}
                      />
                    ))}
                  </div>
                </div>
                {yardKind === 'company_yard' ? (
                  <Field
                    label={t('الساحة')}
                    hint={t('إذا لم تظهر ساحات، أضف ساحة شركة من إعدادات الساحات.')}
                  >
                    <YardSelect
                      value={companyYardId}
                      onChange={setCompanyYardId}
                      allowEmpty
                      emptyLabel={t('— اختر الساحة —')}
                    />
                  </Field>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Field label={t('اسم الساحة')}>
                      <input
                        className="input py-2 text-sm"
                        value={externalYardName}
                        onChange={(event) => setExternalYardName(event.target.value)}
                        data-testid="external-yard-name"
                      />
                    </Field>
                    <Field label={t('المدينة')}>
                      <CitySelect
                        value={externalYardCityId}
                        onChange={setExternalYardCityId}
                        allowEmpty
                        emptyLabel={t('— اختر المدينة —')}
                      />
                    </Field>
                    <Field label={t('العنوان')}>
                      <input
                        className="input py-2 text-sm"
                        value={externalYardAddress}
                        onChange={(event) => setExternalYardAddress(event.target.value)}
                      />
                    </Field>
                    <Field label={t('الموقع / رابط خرائط')}>
                      <input
                        className="input py-2 text-sm"
                        dir="ltr"
                        value={externalYardUrl}
                        onChange={(event) => setExternalYardUrl(event.target.value)}
                      />
                    </Field>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </Section>

        <div className="rounded-xl border border-slate-200/80 border-t-4 border-t-emerald-500 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
          <div data-testid="dispatch-price-section">
            <div className="mb-3 flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-800">{priceLabel}</h2>
              </div>
            </div>
            {canEditPrice ? (
              <div className="space-y-1.5 rounded-xl bg-emerald-50/90 p-3">
                <Label htmlFor="dispatch-customer-price" className="text-xs text-emerald-800">
                  {priceLabel}
                </Label>
                <div className="flex max-w-xs items-center gap-2">
                  <input
                    id="dispatch-customer-price"
                    type="number"
                    min="0"
                    step="0.01"
                    dir="ltr"
                    className="input py-2 text-sm"
                    value={customerPrice}
                    onChange={(event) => setCustomerPrice(event.target.value)}
                    data-testid="customer-price-input"
                  />
                  {currencyCode ? (
                    <span className="text-xs font-semibold text-emerald-700">{currencyCode}</span>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-slate-800" data-testid="customer-price-readonly">
                {formatContainerCustomerPrice(container.customer_price, currencyCode)}
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4" data-testid="dispatch-operation-section">
            <h3 className="mb-3 text-xs font-semibold text-slate-500">{t('بيانات التشغيل')}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field label={t('موعد البدء المخطط')} hint={t('اختياري')}>
                <input
                  type="datetime-local"
                  className="input py-2 text-sm"
                  dir="ltr"
                  value={plannedStart}
                  onChange={(event) => setPlannedStart(event.target.value)}
                />
              </Field>
              <Field label={t('ملاحظات')} hint={t('اختياري')}>
                <textarea
                  className="input min-h-[64px] py-2 text-sm"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </Field>
            </div>
          </div>
        </div>
      </div>

      <aside className="xl:sticky xl:top-3">
        <section
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
          data-testid="dispatch-summary"
        >
          <div className="bg-[#1B4F9C] px-4 py-3 text-white">
            <h2 className="text-sm font-semibold">{t('ملخص قبل التشغيل')}</h2>
            <p className="mt-0.5 text-[11px] text-white/70">{t('راجع البيانات ثم شغّل الحركة')}</p>
          </div>
          <div className="space-y-3 px-4 py-3">
            <div className="rounded-xl bg-sky-50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-sky-700">{t('المسار')}</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {formatDispatchRoute(fromLabel, toLabel)}
              </p>
            </div>
            <dl className="space-y-2.5">
              <SummaryRow
                label={t('طريقة النقل')}
                value={executionType === 'internal' ? t('نقل داخلي') : t('ناقل خارجي')}
              />
              {executionType === 'internal' ? (
                <>
                  <SummaryRow label={t('السائق')} value={driverLabel} />
                  <SummaryRow label={t('السيارة')} value={vehicleLabel} />
                </>
              ) : (
                <>
                  <SummaryRow label={t('شركة النقل')} value={carrierDisplayName(selectedCarrier)} />
                  <SummaryRow
                    label={t('تكلفة الناقل')}
                    value={formatSupplierCost(supplierCost || null, currencyCode)}
                    testId="summary-carrier-cost"
                  />
                </>
              )}
              {deliverToYard ? (
                <SummaryRow
                  label={t('التسليم')}
                  value={yardKind === 'company_yard' ? t('ساحة الشركة') : t('ساحة خارجية')}
                />
              ) : null}
              <div
                className="flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2"
                data-testid="summary-customer-price"
              >
                <dt className="shrink-0 text-[11px] text-emerald-700">{priceLabel}</dt>
                <dd className="min-w-0 text-end text-sm font-semibold text-emerald-900">{summaryPrice}</dd>
              </div>
            </dl>
          </div>
          <div className="space-y-2 border-t border-slate-100 px-4 py-3">
            {formError ? (
              <p className="text-sm text-red-600" data-testid="dispatch-form-error">
                {formError}
              </p>
            ) : null}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || carrierMissingSupplier}
              data-testid="dispatch-submit"
              className="btn-primary w-full"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {t('تشغيل الحركة')}
            </button>
            <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary w-full">
              {t('إلغاء')}
            </button>
          </div>
        </section>
      </aside>
    </div>
  )
}
