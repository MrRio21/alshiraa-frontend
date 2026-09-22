import type { AuthUser } from '@/features/auth/types/auth.type'
import { calendarDateFromValue } from '@/lib/businessTime'
import { REPRESENTATIVE_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import type { ChargeType } from '@/features/charge-types/types/chargeType.type'
import type { PaymentRequest, ShipmentCharge } from '../types/clearanceWorkflow.type'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import type {
  FollowUpCuttingStatus,
  FollowUpDeliveryOrder,
  FollowUpDeliveryOrderStatus,
  FollowUpDeliveryOrderStatusCode,
  FollowUpNestedDeliveryOrder,
  ShipmentFollowUp,
  UpdateFollowUpDeliveryOrderInput,
  UpdateShipmentFollowUpInput,
} from '../types/followUp.type'
import { isAirShipment, isBulkCargo, isCurrentShipmentAssignee, isSeaContainer } from './shipmentWorkflow'
import { t } from '@/i18n/t'

export const FOLLOW_UP_UPDATE_PERMISSION = 'daily-updates.update'
export const FOLLOW_UP_DO_UPDATE_PERMISSION = 'daily-updates.update-delivery-order'
export const FOLLOW_UP_STAGE_TRANSFER_PERMISSION = 'shipment-stages.transfer'

export const FOLLOW_UP_CUTTING_LABELS: Record<FollowUpCuttingStatus, string> = {
  not_started: 'لم يبدأ القص',
  in_progress: 'القص جارٍ',
  completed: 'تم القص',
}

export { FOLLOW_UP_CHARGE_CODE_LABELS } from './followUpLabels'

export function requiredFollowUpChargeCodes(
  shipment: Pick<Shipment, 'shipment_mode' | 'cargo_form'> | null | undefined
): string[] {
  if (isSeaContainer(shipment)) {
    return ['customs_duty', 'delivery_order_fee', 'labor_charges', 'port_fee']
  }
  if (isAirShipment(shipment)) return ['customs_duty', 'sal_fee']
  if (isBulkCargo(shipment)) return ['customs_duty', 'bulk_depot_fee', 'cutting_fee']
  return ['customs_duty']
}

export function isFollowUpReadOnlyStage(stage: ShipmentStage | null | undefined): boolean {
  if (!stage) return false
  return stage !== 'follow_up'
}

export function isFollowUpWorkspaceStage(stage: ShipmentStage | null | undefined): boolean {
  if (!stage) return false
  return (
    stage === 'follow_up' ||
    stage === 'transport' ||
    stage === 'yard' ||
    stage === 'closure' ||
    stage === 'closed' ||
    stage === 'settled'
  )
}

export function followUpReadOnlyReason(options: {
  stage: ShipmentStage | null | undefined
  isCurrentAssignee: boolean
  listTab?: string | null
}): string | null {
  if (options.listTab === 'transport' || options.stage === 'transport') {
    return t('هذه المعاملة في مرحلة النقل .')
  }
  if (
    options.listTab === 'completed' ||
    options.stage === 'closed' ||
    options.stage === 'settled' ||
    options.stage === 'closure' ||
    options.stage === 'yard'
  ) {
    return t('هذه المعاملة مكتملة أو خرجت من المتابعة النشطة — يمكنك الاطلاع على السجل فقط')
  }
  if (options.stage === 'follow_up' && !options.isCurrentAssignee) {
    return t('هذه المعاملة مسندة إلى موظف متابعة آخر، ويمكنك الاطلاع عليها فقط')
  }
  return null
}

export function isRepresentativeSession(user: AuthUser | null | undefined): boolean {
  const department = user?.department
  if (!department) return false
  const code = department.code?.trim().toLowerCase()
  if (code === REPRESENTATIVE_DEPARTMENT_CODE || code === 'rep') return true
  const nameEn = department.name_en?.trim().toLowerCase() ?? ''
  const nameAr = department.name_ar?.trim() ?? ''
  return nameEn.includes('representative') || nameAr.includes(t('مندوب'))
}

export function canWriteFollowUpWorkspace(options: {
  shipment: Pick<Shipment, 'current_stage' | 'current_assignee_id'> | null | undefined
  user: AuthUser | null | undefined
  readOnly: boolean
}): boolean {
  if (options.readOnly) return false
  if (options.shipment?.current_stage !== 'follow_up') return false
  return isCurrentShipmentAssignee(options.shipment, options.user)
}

export function canEditFollowUpDeliveryOrder(options: {
  shipment: Pick<Shipment, 'current_stage' | 'current_assignee_id'> | null | undefined
  user: AuthUser | null | undefined
  hasFollowUpUpdatePermission: boolean
  hasDoPermission: boolean
  deliveryOrderApplicable: boolean
  readOnly: boolean
}): boolean {
  if (options.readOnly || !options.deliveryOrderApplicable) return false
  if (options.shipment?.current_stage !== 'follow_up') return false
  if (isRepresentativeSession(options.user)) return options.hasDoPermission
  if (!isCurrentShipmentAssignee(options.shipment, options.user)) return false
  return options.hasFollowUpUpdatePermission || options.hasDoPermission
}

export function normalizeFollowUpDoStatus(
  value: FollowUpDeliveryOrderStatus | null | undefined
): FollowUpDeliveryOrderStatusCode {
  if (value === 'linked' || value === 1 || value === '1') return 'linked'
  return 'not_linked'
}

export function isFollowUpDoLinked(value: FollowUpDeliveryOrderStatus | null | undefined): boolean {
  return normalizeFollowUpDoStatus(value) === 'linked'
}

export function hasFollowUpDoStatus(
  value: FollowUpDeliveryOrderStatus | null | undefined
): boolean {
  return (
    value === 'linked' ||
    value === 'not_linked' ||
    value === 1 ||
    value === 0 ||
    value === '1' ||
    value === '0'
  )
}

export function isFollowUpDeliveryOrderVisible(options: {
  dedicatedRecord: FollowUpDeliveryOrder | null | undefined
  dedicatedSuccess: boolean
  nested?: FollowUpNestedDeliveryOrder | null
  seaContainerFallback?: boolean
}): boolean {
  if (options.dedicatedSuccess && options.dedicatedRecord == null) return false
  if (options.dedicatedRecord) return true
  if (hasFollowUpDoStatus(options.nested?.status ?? options.nested?.delivery_order_status ?? null)) {
    return true
  }
  return options.seaContainerFallback === true
}

export function resolveFollowUpDeliveryOrderSource(options: {
  dedicatedRecord: FollowUpDeliveryOrder | null | undefined
  nested?: FollowUpNestedDeliveryOrder | null
}): {
  status: FollowUpDeliveryOrderStatus | null
  delivery_order_number: string | null
  agent_id: number | null
  issued_at: string | null
  expires_at: string | null
  linked_at: string | null
  notes: string | null
  container_return_email: string | null
  container_return_date: string | null
} {
  if (options.dedicatedRecord) {
    return {
      status: options.dedicatedRecord.status,
      delivery_order_number: options.dedicatedRecord.delivery_order_number,
      agent_id: options.dedicatedRecord.agent_id,
      issued_at: options.dedicatedRecord.issued_at,
      expires_at: options.dedicatedRecord.expires_at,
      linked_at: options.dedicatedRecord.linked_at,
      notes: options.dedicatedRecord.notes,
      container_return_email: options.dedicatedRecord.container_return_email ?? null,
      container_return_date: options.dedicatedRecord.container_return_date ?? null,
    }
  }
  return {
    status: options.nested?.status ?? options.nested?.delivery_order_status ?? null,
    delivery_order_number: options.nested?.delivery_order_number ?? null,
    agent_id: options.nested?.agent_id ?? null,
    issued_at: options.nested?.issued_at ?? null,
    expires_at: options.nested?.expires_at ?? null,
    linked_at: options.nested?.linked_at ?? null,
    notes: options.nested?.notes ?? null,
    container_return_email: options.nested?.container_return_email ?? null,
    container_return_date: options.nested?.container_return_date ?? null,
  }
}

export function toDateTimeLocalValue(value: string | null | undefined): string {
  if (!value) return ''
  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
  }
  return value.length >= 16 ? value.slice(0, 16) : value
}

export function toBackendDateTime(value: string | null | undefined): string | null {
  if (!value?.trim()) return null
  const trimmed = value.trim()
  if (trimmed.length === 16) return `${trimmed}:00`
  return trimmed
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return ''
  return calendarDateFromValue(value) ?? ''
}

export function resolveRepresentativeReturnDate(options: {
  deliveryOrderDate?: string | null
  shipmentDate?: string | null
  containers?: Array<{ return_due_date?: string | null; return_due_at?: string | null }>
}): string {
  const fromOrder = toDateInputValue(options.deliveryOrderDate)
  if (fromOrder) return fromOrder
  const fromShipment = toDateInputValue(options.shipmentDate)
  if (fromShipment) return fromShipment
  for (const container of options.containers ?? []) {
    const due = toDateInputValue(container.return_due_date ?? container.return_due_at)
    if (due) return due
  }
  return ''
}

export function latestFollowUpEta(
  followUp: ShipmentFollowUp | null | undefined,
  shipment?: Shipment | null
): string | null {
  return (
    followUp?.follow_up_expected_arrival_at ??
    shipment?.latest_expected_arrival_at ??
    null
  )
}

export function buildFollowUpUpdatePayload(input: {
  clearanceStatusId: number | null
  vesselStatusId: number | null
  followUpExpectedArrivalAt: string
  cuttingStatus: FollowUpCuttingStatus | ''
  includeCutting: boolean
}): UpdateShipmentFollowUpInput {
  const payload: UpdateShipmentFollowUpInput = {
    clearance_status_id: input.clearanceStatusId,
    vessel_status_id: input.vesselStatusId,
    follow_up_expected_arrival_at: toBackendDateTime(input.followUpExpectedArrivalAt),
  }
  if (input.includeCutting) {
    payload.cutting_status = input.cuttingStatus || null
  }
  return payload
}

export function buildFollowUpDeliveryOrderPayload(input: {
  status: FollowUpDeliveryOrderStatusCode
  deliveryOrderNumber: string
  agentId: number | null
  issuedAt?: string
  expiresAt?: string
  notes: string
  containerReturnDate?: string
}): UpdateFollowUpDeliveryOrderInput {
  const payload: UpdateFollowUpDeliveryOrderInput = {
    status: input.status,
    delivery_order_number: input.deliveryOrderNumber.trim() || null,
    agent_id: input.agentId,
    notes: input.notes.trim() || null,
  }
  if (input.issuedAt !== undefined) {
    payload.issued_at = toBackendDateTime(input.issuedAt)
  }
  if (input.expiresAt !== undefined) {
    payload.expires_at = input.expiresAt.trim() || null
  }
  if (input.containerReturnDate !== undefined) {
    payload.container_return_date = input.containerReturnDate.trim() || null
  }
  return payload
}

const CHARGE_CODE_CANONICAL: Record<string, string> = {
  labour_charges: 'labor_charges',
  labor: 'labor_charges',
  labour: 'labor_charges',
  handling: 'labor_charges',
  handling_charges: 'labor_charges',
  handling_fee: 'labor_charges',
  port_fees: 'port_fee',
  customs_fees: 'customs_duty',
  customs_fee: 'customs_duty',
  storage: 'storage_fee',
  storage_fees: 'storage_fee',
  do_fee: 'delivery_order_fee',
}

function normalizeChargeCode(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_')
}

function canonicalChargeCode(value: string | null | undefined): string {
  const normalized = normalizeChargeCode(value)
  return CHARGE_CODE_CANONICAL[normalized] ?? normalized
}

export function chargeCodesEquivalent(
  left: string | null | undefined,
  right: string | null | undefined
): boolean {
  const a = canonicalChargeCode(left)
  const b = canonicalChargeCode(right)
  return Boolean(a && b && a === b)
}

export function chargeMatchesCode(charge: ShipmentCharge, code: string): boolean {
  return chargeCodesEquivalent(charge.charge_type?.code, code)
}

export function findChargeByCode(charges: ShipmentCharge[], code: string): ShipmentCharge | undefined {
  return charges.find((charge) => chargeMatchesCode(charge, code))
}

export function chargeHasInvoice(charge: ShipmentCharge | undefined): boolean {
  if (!charge) return false
  return Boolean(
    charge.has_invoice ||
      charge.invoice?.download_url ||
      charge.invoice_url ||
      charge.invoice_file_url
  )
}

export function isChargePaid(charge: ShipmentCharge | undefined): boolean {
  return charge?.payment_status === 'paid'
}

export function isOpenPaymentRequest(request: PaymentRequest): boolean {
  return request.status === 'pending'
}

export function paymentRequestsForCharge(
  requests: PaymentRequest[],
  chargeId: number
): PaymentRequest[] {
  return requests.filter((request) => request.shipment_charge_id === chargeId)
}

export function openPaymentRequestForCharge(
  requests: PaymentRequest[],
  chargeId: number
): PaymentRequest | undefined {
  return paymentRequestsForCharge(requests, chargeId).find(isOpenPaymentRequest)
}

export function resolveChargeTypeId(types: ChargeType[], code: string): number | null {
  const matched = types.filter((type) => chargeCodesEquivalent(type.code, code))
  return matched.find((type) => type.is_active)?.id ?? matched[0]?.id ?? null
}

export function fieldError(
  errors: Record<string, string[]> | null | undefined,
  key: string
): string | null {
  const value = errors?.[key]
  if (!value?.length) return null
  return value[0]
}
