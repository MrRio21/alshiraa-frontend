import type { TransportCarrier } from '../types/transportCarrier.types'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import type {
  CreateTransportContainerMovementPayload,
  TransportMovementDestinationType,
  TransportMovementExecutionInput,
  TransportTrip,
  TransportTripExecutionMode,
  TransportTripStatus,
} from '../types/transportTrip.type'
import {
  CARRIER_SUPPLIER_REQUIRED_MESSAGE,
  CONTAINER_DISPATCH_PLANNING_ACTION,
  CONTAINER_DISPATCH_PRICE_ACTION,
  getMovementDestinationLabel,
  getMovementExecutionLabel,
  LEGACY_RENTED_LABEL,
} from '../constants/transportMovement.constants'
import { getTransportTripStatusLabel } from '../constants/transportTrip.constants'
import {
  formatPlanningPointLabel,
  formatTransportDateTime,
  formatTransportMoney,
  planningPointLocationId,
} from './transportOrder.helpers'
import { containerCustomerPriceValue } from './transportOrderContainer.helpers'
import { t } from '@/i18n/t'

export type MovementYardKind = Exclude<TransportMovementDestinationType, 'customer' | 'empty_return'>

export type NextMovementOriginKind =
  | 'container_pickup'
  | 'company_yard'
  | 'external_yard'
  | 'previous_delivery'
  | 'unknown_yard'

export interface NextMovementOrigin {
  kind: NextMovementOriginKind
  label: string
  locked: boolean
  pickup_place_id: number | null
  pickup_city_id: number | null
  pickup_location_id: number | null
  pickup_location_url: string | null
}

export interface ContainerMovementDispatchDraft {
  destination_type: TransportMovementDestinationType
  execution_type: TransportMovementExecutionInput
  driver_id?: number | null
  vehicle_id?: number | null
  carrier_id?: number | null
  supplier_cost?: number | string | null
  company_yard_id?: number | null
  external_yard_name?: string | null
  external_yard_city_id?: number | null
  external_yard_address?: string | null
  external_yard_location_url?: string | null
  pickup_place_id?: number | null
  pickup_location_id?: number | null
  pickup_location_url?: string | null
  delivery_place_id?: number | null
  delivery_location_id?: number | null
  location_url?: string | null
  notes?: string | null
  planned_start_at?: string | null
}

export type ContainerDispatchBlockReason = 'price' | 'planning' | null

export function resolveTripExecutionMode(
  trip?: Pick<TransportTrip, 'execution_mode' | 'execution_type'> | null
): TransportTripExecutionMode | string | null {
  if (trip?.execution_mode) return trip.execution_mode
  const stored = trip?.execution_type
  if (stored === 'company') return 'internal'
  if (stored === 'external_carrier') return 'external'
  if (stored === 'rented') return 'rented'
  if (stored === 'internal' || stored === 'external') return stored
  return stored ?? null
}

export function isLegacyRentedMovement(
  trip?: Pick<TransportTrip, 'execution_mode' | 'execution_type'> | null
): boolean {
  const mode = resolveTripExecutionMode(trip)
  return mode === 'rented' || trip?.execution_type === 'rented'
}

export function isExternalMovement(
  trip?: Pick<TransportTrip, 'execution_mode' | 'execution_type'> | null
): boolean {
  const mode = resolveTripExecutionMode(trip)
  return mode === 'external' || trip?.execution_type === 'external_carrier'
}

export function isInternalMovement(
  trip?: Pick<TransportTrip, 'execution_mode' | 'execution_type'> | null
): boolean {
  const mode = resolveTripExecutionMode(trip)
  return mode === 'internal' || trip?.execution_type === 'company'
}

export function resolveTripDestinationType(
  trip?: Pick<TransportTrip, 'destination_type'> | null
): TransportMovementDestinationType {
  const value = trip?.destination_type
  if (
    value === 'company_yard' ||
    value === 'external_yard' ||
    value === 'customer' ||
    value === 'empty_return'
  ) {
    return value
  }
  return 'customer'
}

export function isYardDestination(
  trip?: Pick<TransportTrip, 'destination_type'> | null
): boolean {
  const destination = resolveTripDestinationType(trip)
  return destination === 'company_yard' || destination === 'external_yard'
}

export function isCustomerDestination(
  trip?: Pick<TransportTrip, 'destination_type'> | null
): boolean {
  return resolveTripDestinationType(trip) === 'customer'
}

/** The empty is handed back (line / port / agent). */
export function isEmptyReturnDestination(
  trip?: Pick<TransportTrip, 'destination_type'> | null
): boolean {
  return resolveTripDestinationType(trip) === 'empty_return'
}

/** A movement after the customer delivery — never needs a POD. */
export function isEmptyLeg(trip?: Pick<TransportTrip, 'leg_type'> | null): boolean {
  return trip?.leg_type === 'empty'
}

export function tripHasRequiredAssignment(
  trip?: Pick<
    TransportTrip,
    | 'execution_mode'
    | 'execution_type'
    | 'driver_id'
    | 'vehicle_id'
    | 'driver'
    | 'vehicle'
    | 'carrier_id'
    | 'carrier'
    | 'is_assigned'
  > | null
): boolean {
  if (!trip) return false
  if (isLegacyRentedMovement(trip)) {
    return Boolean((trip.driver_id ?? trip.driver?.id) && (trip.vehicle_id ?? trip.vehicle?.id))
  }
  if (isExternalMovement(trip)) {
    return Boolean(trip.carrier_id ?? trip.carrier?.id ?? (trip.is_assigned && trip.carrier))
  }
  if (trip.is_assigned && !isExternalMovement(trip)) return true
  return Boolean((trip.driver_id ?? trip.driver?.id) && (trip.vehicle_id ?? trip.vehicle?.id))
}

export function getExecutableNextMovementStatus(
  current: TransportTripStatus | string,
  destinationType?: string | null
): TransportTripStatus | null {
  switch (current) {
    case 'planned':
    case 'assigned':
      return 'heading_to_pickup'
    case 'heading_to_pickup':
    case 'at_pickup':
    case 'loaded':
    case 'port_exited':
      // Port → Yard has no in-transit step.
      return destinationType === 'company_yard' || destinationType === 'external_yard'
        ? 'at_yard'
        : 'in_transit'
    case 'in_transit':
    case 'arrived':
      if (destinationType === 'empty_return') return 'completed'
      return destinationType === 'company_yard' || destinationType === 'external_yard'
        ? 'at_yard'
        : 'delivered'
    case 'at_yard':
    case 'delivered':
      return 'completed'
    default:
      return null
  }
}

export function carrierHasLinkedSupplier(
  carrier?: Pick<TransportCarrier, 'supplier_id' | 'supplier'> | null
): boolean {
  return Boolean(carrier?.supplier_id ?? carrier?.supplier?.id)
}

export function carrierSupplierDisplayName(
  carrier?: { supplier?: { name?: string | null; name_ar?: string | null; name_en?: string | null } | null } | null
): string {
  const supplier = carrier?.supplier
  if (!supplier) return '—'
  return supplier.name_ar?.trim() || supplier.name?.trim() || supplier.name_en?.trim() || '—'
}

export function carrierDisplayName(
  carrier?: {
    name?: string | null
    name_ar?: string | null
    carrier_code?: string | null
  } | null
): string {
  if (!carrier) return '—'
  return carrier.name_ar?.trim() || carrier.name?.trim() || carrier.carrier_code?.trim() || '—'
}

export function containerHasRequiredDestinationPlanning(
  container?: Pick<TransportOrderContainer, 'delivery' | 'pickup'> | null
): boolean {
  return Boolean(container?.pickup?.city_id && container?.delivery?.city_id)
}

export function getContainerDispatchBlockReason(
  container?: Pick<TransportOrderContainer, 'customer_price' | 'delivery' | 'pickup'> | null
): ContainerDispatchBlockReason {
  if (!containerHasRequiredDestinationPlanning(container)) return 'planning'
  return null
}

export function validateContainerDispatchPrice(
  price: string | number | null | undefined
): string | null {
  if (containerCustomerPriceValue(price) == null) return t('أدخل سعر النقل')
  return null
}

export function containerCustomerPriceNeedsSave(
  current: string | number | null | undefined,
  next: string | number | null | undefined
): boolean {
  const nextValue = containerCustomerPriceValue(next)
  if (nextValue == null) return false
  const currentValue = containerCustomerPriceValue(current)
  if (currentValue == null) return true
  return currentValue !== nextValue
}

export function getContainerDispatchBlockAction(reason: ContainerDispatchBlockReason): string | null {
  if (reason === 'price') return t(CONTAINER_DISPATCH_PRICE_ACTION)
  if (reason === 'planning') return t(CONTAINER_DISPATCH_PLANNING_ACTION)
  return null
}

export function canOpenContainerDispatch(
  container?: Pick<TransportOrderContainer, 'customer_price' | 'delivery' | 'pickup'> | null
): boolean {
  return getContainerDispatchBlockReason(container) == null
}

export function movementAllowsFinalCustomerPod(
  trip?: Pick<TransportTrip, 'destination_type'> | null
): boolean {
  return isCustomerDestination(trip)
}

export function formatMovementYardLabel(
  trip?: Pick<TransportTrip, 'destination_type' | 'company_yard' | 'external_yard'> | null
): string | null {
  if (!trip) return null
  if (trip.destination_type === 'company_yard') {
    return trip.company_yard?.name?.trim() || trip.company_yard?.code?.trim() || t('ساحة الشركة')
  }
  if (trip.destination_type === 'external_yard') {
    return trip.external_yard?.name?.trim() || t('ساحة خارجية')
  }
  return (
    trip.company_yard?.name?.trim() ||
    trip.company_yard?.code?.trim() ||
    trip.external_yard?.name?.trim() ||
    null
  )
}

function isHttpUrl(value?: string | null): boolean {
  const trimmed = value?.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function optionalId(value?: number | null): number | null {
  return value != null && value > 0 ? value : null
}

function optionalText(value?: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function formatDispatchRoute(fromLabel?: string | null, toLabel?: string | null): string {
  const from = fromLabel?.trim() && fromLabel !== '—' ? fromLabel.trim() : t('غير محدد')
  const to = toLabel?.trim() && toLabel !== '—' ? toLabel.trim() : t('غير محدد')
  return `${from} → ${to}`
}

export function resolveDestinationTypeFromYardToggle(
  deliverToYard: boolean,
  yardKind?: MovementYardKind | null
): TransportMovementDestinationType {
  if (!deliverToYard) return 'customer'
  return yardKind === 'external_yard' ? 'external_yard' : 'company_yard'
}

export function resolveNextMovementOrigin(
  container?: Pick<TransportOrderContainer, 'pickup'> | null,
  previousMovement?: TransportTrip | null,
  options?: {
    progressStatus?: string | null
    companyYard?: {
      city_id?: number | null
      name?: string | null
      name_ar?: string | null
      code?: string | null
      location?: string | null
    } | null
  }
): NextMovementOrigin {
  const containerPickup: NextMovementOrigin = {
    kind: 'container_pickup',
    label: formatPlanningPointLabel(container?.pickup),
    locked: false,
    pickup_place_id: optionalId(container?.pickup?.place_id),
    pickup_city_id: optionalId(container?.pickup?.city_id),
    pickup_location_id: planningPointLocationId(container?.pickup),
    pickup_location_url: optionalText(container?.pickup?.location_url),
  }

  const atYard = options?.progressStatus === 'at_yard' || previousMovement?.status === 'at_yard'
  const previousIsYard = Boolean(previousMovement && isYardDestination(previousMovement))
  const previousHasYardRecord = Boolean(
    previousMovement?.company_yard?.id ||
      previousMovement?.company_yard_id ||
      previousMovement?.external_yard?.name ||
      previousMovement?.external_yard?.city_id
  )

  if (!previousMovement && atYard) {
    return {
      kind: 'unknown_yard',
      label: t('الساحة الحالية'),
      locked: true,
      pickup_place_id: null,
      pickup_city_id: null,
      pickup_location_id: null,
      pickup_location_url: null,
    }
  }

  if (!previousMovement || (!previousIsYard && !previousHasYardRecord && !atYard)) {
    return containerPickup
  }

  const destination = resolveTripDestinationType(previousMovement)
  const yardLabel = formatMovementYardLabel(previousMovement)

  if (destination === 'company_yard' || previousMovement.company_yard || previousMovement.company_yard_id) {
    const cityId =
      optionalId(previousMovement.delivery?.city_id) ??
      optionalId(options?.companyYard?.city_id) ??
      optionalId(previousMovement.company_yard?.city_id) ??
      optionalId(previousMovement.company_yard?.city?.id)
    const locationUrl =
      optionalText(previousMovement.delivery?.location_url) ??
      (isHttpUrl(options?.companyYard?.location) ? optionalText(options?.companyYard?.location) : null)
    return {
      kind: 'company_yard',
      label:
        yardLabel ||
        options?.companyYard?.name?.trim() ||
        options?.companyYard?.name_ar?.trim() ||
        options?.companyYard?.code?.trim() ||
        t('ساحة الشركة'),
      locked: true,
      pickup_place_id: optionalId(previousMovement.delivery?.place_id),
      pickup_city_id: cityId,
      pickup_location_id: planningPointLocationId(previousMovement.delivery),
      pickup_location_url: locationUrl,
    }
  }

  if (destination === 'external_yard' || previousMovement.external_yard) {
    return {
      kind: 'external_yard',
      label: yardLabel || previousMovement.external_yard?.name?.trim() || t('ساحة خارجية'),
      locked: true,
      pickup_place_id: optionalId(previousMovement.delivery?.place_id),
      pickup_city_id:
        optionalId(previousMovement.external_yard?.city_id) ??
        optionalId(previousMovement.delivery?.city_id),
      pickup_location_id: planningPointLocationId(previousMovement.delivery),
      pickup_location_url:
        optionalText(previousMovement.external_yard?.location_url) ??
        optionalText(previousMovement.delivery?.location_url),
    }
  }

  if (atYard && previousMovement.delivery) {
    return {
      kind: 'previous_delivery',
      label: formatPlanningPointLabel(previousMovement.delivery),
      locked: true,
      pickup_place_id: optionalId(previousMovement.delivery.place_id),
      pickup_city_id: optionalId(previousMovement.delivery.city_id),
      pickup_location_id: planningPointLocationId(previousMovement.delivery),
      pickup_location_url: optionalText(previousMovement.delivery.location_url),
    }
  }

  return containerPickup
}

export function originUsesPreviousYard(origin: NextMovementOrigin): boolean {
  return origin.kind !== 'container_pickup'
}

export function formatCurrentMovementSummary(
  trip?: TransportTrip | null,
  progressStatus?: string | null
): string {
  if (progressStatus === 'at_yard' || trip?.status === 'at_yard') {
    const yard = formatMovementYardLabel(trip)
    return yard ? `${t('في الساحة')} — ${yard}` : t('في الساحة')
  }

  if (!trip) return t('لم يتم تجهيز النقل')

  if (isLegacyRentedMovement(trip)) return t(LEGACY_RENTED_LABEL)

  if (isExternalMovement(trip)) {
    return `${t('شركة النقل')}: ${carrierDisplayName(trip.carrier)}`
  }

  const driver = trip.driver ? formatDriverShort(trip.driver) : null
  const vehicle = trip.vehicle ? formatMovementVehicleLabel(trip.vehicle) : null
  if (driver && vehicle && vehicle !== '—') return `${driver} / ${vehicle}`
  if (driver) return driver
  if (vehicle && vehicle !== '—') return vehicle
  return t('لم يكتمل التعيين')
}

function formatDriverShort(driver: {
  name_ar?: string | null
  name?: string | null
  driver_code?: string | null
}): string {
  return driver.name_ar?.trim() || driver.name?.trim() || driver.driver_code?.trim() || '—'
}

function formatMovementVehicleLabel(vehicle: {
  vehicle_code?: string | null
  plate_number?: string | null
}): string {
  const parts = [vehicle.vehicle_code, vehicle.plate_number].filter(Boolean)
  return parts.join(' — ') || '—'
}

export function formatMovementRoute(trip: TransportTrip): string {
  const from = formatPlanningPointLabel(trip.pickup)
  const to = isEmptyReturnDestination(trip)
    ? t('تسليم الفارغ')
    : isYardDestination(trip)
      ? formatMovementYardLabel(trip) || formatPlanningPointLabel(trip.delivery)
      : formatPlanningPointLabel(trip.delivery)
  if (from === '—' && (to === '—' || !to)) return '—'
  return `${from === '—' ? t('غير محدد') : from} → ${to || t('غير محدد')}`
}

export function formatMovementHistoryLine(trip: TransportTrip): {
  title: string
  route: string
  execution: string
  status: string
  timestamps: string[]
} {
  const sequence = trip.sequence ?? trip.id
  const yard = isYardDestination(trip)
  const statusLabel = formatMovementHistoryStatus(trip)
  const timestamps = [
    trip.actual_start_at ? `${t('البدء')}: ${formatTransportDateTime(trip.actual_start_at)}` : null,
    trip.delivered_at && !yard
      ? `${t('الوصول للعميل')}: ${formatTransportDateTime(trip.delivered_at)}`
      : null,
    trip.completed_at
      ? `${yard ? t('اكتمال الحركة') : t('الاكتمال')}: ${formatTransportDateTime(trip.completed_at)}`
      : null,
  ].filter((row): row is string => Boolean(row && !row.endsWith('—')))

  return {
    title: isEmptyLeg(trip) ? `${t('رحلة فارغ')} — ${sequence}` : `${t('الحركة')} ${sequence}`,
    route: formatMovementRoute(trip),
    execution: formatMovementHistoryExecution(trip),
    status: statusLabel,
    timestamps,
  }
}

function formatMovementHistoryStatus(trip: TransportTrip): string {
  if (trip.status === 'completed' && isEmptyReturnDestination(trip)) {
    return t('تم تسليم الفارغ')
  }
  if (trip.status === 'completed' && isYardDestination(trip)) {
    return isEmptyLeg(trip) ? t('مكتملة — الفارغ في الساحة') : t('مكتملة — الحاوية في الساحة')
  }
  if (trip.status === 'completed') return t('مكتمل')
  if (trip.status === 'delivered') return t('تم الوصول للعميل')
  if (trip.status === 'at_yard') return t('في الساحة')
  if (trip.status === 'cancelled') return t('ملغى')
  return trip.status_label || getTransportTripStatusLabel(trip.status)
}

function formatMovementHistoryExecution(trip: TransportTrip): string {
  if (isLegacyRentedMovement(trip)) return t(LEGACY_RENTED_LABEL)
  if (isExternalMovement(trip)) {
    const carrier = carrierDisplayName(trip.carrier)
    return carrier && carrier !== '—'
      ? `${getMovementExecutionLabel('external')} — ${carrier}`
      : getMovementExecutionLabel('external')
  }
  const driver = trip.driver
    ? trip.driver.name_ar?.trim() || trip.driver.name?.trim() || trip.driver.driver_code?.trim()
    : null
  const vehicle = trip.vehicle
    ? [trip.vehicle.vehicle_code, trip.vehicle.plate_number].filter(Boolean).join(' — ')
    : null
  const assignment = [driver, vehicle].filter(Boolean).join(' / ')
  const internal = getMovementExecutionLabel(resolveTripExecutionMode(trip) || 'internal')
  return assignment ? `${internal} — ${assignment}` : internal
}

export function formatSupplierCost(
  cost?: number | string | null,
  currencyCode?: string | null
): string {
  if (cost == null || cost === '') return '—'
  const numeric = typeof cost === 'number' ? cost : Number.parseFloat(String(cost))
  if (!Number.isFinite(numeric)) return '—'
  return formatTransportMoney(numeric, currencyCode)
}

export function selectableMovementExecutionValues(): TransportMovementExecutionInput[] {
  return ['internal', 'external']
}

export function isRentedSelectable(): boolean {
  return false
}

export function validateContainerMovementDraft(
  draft: ContainerMovementDispatchDraft,
  carrier?: Pick<TransportCarrier, 'supplier_id' | 'supplier'> | null
): string | null {
  if (draft.execution_type !== 'internal' && draft.execution_type !== 'external') {
    return t('اختر طريقة النقل')
  }
  if (draft.execution_type === 'internal') {
    if (!draft.driver_id || !draft.vehicle_id) {
      return t('اختر السائق والمركبة للنقل الداخلي')
    }
  }
  if (draft.execution_type === 'external') {
    if (!draft.carrier_id) return t('اختر شركة النقل')
    if (!carrierHasLinkedSupplier(carrier)) return t(CARRIER_SUPPLIER_REQUIRED_MESSAGE)
    // No carrier cost here: the external carrier's price is set in its contract.
  }
  if (draft.destination_type === 'company_yard' && !draft.company_yard_id) {
    return t('اختر ساحة الشركة')
  }
  if (draft.destination_type === 'external_yard' && !draft.external_yard_name?.trim()) {
    return t('أدخل اسم الساحة الخارجية')
  }
  if (draft.destination_type === 'customer' && !optionalId(draft.delivery_place_id)) {
    return t('حدد وجهة التسليم')
  }
  return null
}

export function buildContainerMovementPayload(
  draft: ContainerMovementDispatchDraft
): CreateTransportContainerMovementPayload {
  const payload: CreateTransportContainerMovementPayload = {
    execution_type: draft.execution_type,
    destination_type: draft.destination_type,
    notes: optionalText(draft.notes),
    planned_start_at: draft.planned_start_at || null,
  }

  const pickupPlaceId = optionalId(draft.pickup_place_id)
  const pickupLocationId = optionalId(draft.pickup_location_id)
  const pickupLocationUrl = optionalText(draft.pickup_location_url)
  if (pickupPlaceId != null) payload.pickup_place_id = pickupPlaceId
  if (pickupLocationId != null) payload.pickup_location_id = pickupLocationId
  if (pickupLocationUrl) payload.pickup_location_url = pickupLocationUrl

  if (draft.execution_type === 'internal') {
    payload.driver_id = draft.driver_id ?? null
    payload.vehicle_id = draft.vehicle_id ?? null
  }

  if (draft.execution_type === 'external') {
    payload.carrier_id = draft.carrier_id ?? null
  }

  if (draft.destination_type === 'customer') {
    const deliveryPlaceId = optionalId(draft.delivery_place_id)
    const deliveryLocationId = optionalId(draft.delivery_location_id)
    const locationUrl = optionalText(draft.location_url)
    if (deliveryPlaceId != null) payload.delivery_place_id = deliveryPlaceId
    if (deliveryLocationId != null) payload.delivery_location_id = deliveryLocationId
    if (locationUrl) payload.location_url = locationUrl
  }

  if (draft.destination_type === 'company_yard') {
    payload.company_yard_id = draft.company_yard_id ?? null
  }

  if (draft.destination_type === 'external_yard') {
    payload.external_yard_name = optionalText(draft.external_yard_name)
    payload.external_yard_city_id = optionalId(draft.external_yard_city_id)
    payload.external_yard_address = optionalText(draft.external_yard_address)
    payload.external_yard_location_url = optionalText(draft.external_yard_location_url)
  }

  return payload
}

export function defaultDispatchDestination(
  progressStatus?: string | null
): TransportMovementDestinationType {
  return progressStatus === 'at_yard' ? 'customer' : 'customer'
}

export function movementHistoryOrdered(movements: TransportTrip[]): TransportTrip[] {
  return [...movements].sort((a, b) => {
    const seq = (a.sequence ?? 0) - (b.sequence ?? 0)
    if (seq !== 0) return seq
    return a.id - b.id
  })
}

export { getMovementDestinationLabel, getMovementExecutionLabel }
