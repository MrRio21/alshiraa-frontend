import type { AuthUser } from '@/features/auth/types/auth.type'
import { REPRESENTATIVE_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import type {
  CreateDailyUpdatePayload,
  DailyUpdateCuttingStatus,
  DailyUpdateDoStatus,
  DailyUpdateDoStatusCode,
  ShipmentDailyUpdate,
} from '@/features/daily-updates/types/dailyUpdate.type'
import type { ChargeType } from '@/features/charge-types/types/chargeType.type'
import type { PaymentRequest, ShipmentCharge } from '../types/clearanceWorkflow.type'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import { isAirShipment, isBulkCargo, isCurrentShipmentAssignee, isSeaContainer } from './shipmentWorkflow'

export const FOLLOW_UP_DO_UPDATE_PERMISSION = 'daily-updates.update-delivery-order'
export const FOLLOW_UP_STAGE_TRANSFER_PERMISSION = 'shipment-stages.transfer'

export const FOLLOW_UP_CUTTING_LABELS: Record<DailyUpdateCuttingStatus, string> = {
  not_started: 'لم يبدأ القص',
  in_progress: 'القص جارٍ',
  completed: 'تم القص',
}

export const FOLLOW_UP_CHARGE_CODE_LABELS: Record<string, string> = {
  customs_duty: 'الرسوم الجمركية',
  delivery_order_fee: 'رسوم إذن التسليم',
  labor_charges: 'الأجور/المناولة',
  port_fee: 'رسوم الموانئ',
  sal_fee: 'رسوم SAL',
  bulk_depot_fee: 'رسوم الإيداع/الفرط',
  cutting_fee: 'رسوم القص/التقطيع',
}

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
    stage === 'closed'
  )
}

export function followUpReadOnlyReason(options: {
  stage: ShipmentStage | null | undefined
  isCurrentAssignee: boolean
  listTab?: string | null
}): string | null {
  if (options.listTab === 'transport' || options.stage === 'transport') {
    return 'هذه المعاملة في مرحلة النقل — للمتابعة للعرض فقط، ولا يُنشأ أمر نقل أو رحلة من هنا'
  }
  if (
    options.listTab === 'completed' ||
    options.stage === 'closed' ||
    options.stage === 'closure' ||
    options.stage === 'yard'
  ) {
    return 'هذه المعاملة مكتملة أو خرجت من المتابعة النشطة — يمكنك الاطلاع على السجل فقط'
  }
  if (options.stage === 'follow_up' && !options.isCurrentAssignee) {
    return 'هذه المعاملة مسندة إلى موظف متابعة آخر، ويمكنك الاطلاع عليها فقط'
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
  return nameEn.includes('representative') || nameAr.includes('مندوب')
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
  shipment: Pick<Shipment, 'current_stage' | 'current_assignee_id' | 'shipment_mode' | 'cargo_form'> | null | undefined
  user: AuthUser | null | undefined
  hasDoPermission: boolean
  readOnly: boolean
}): boolean {
  if (options.readOnly || !options.hasDoPermission) return false
  if (!isSeaContainer(options.shipment)) return false
  if (options.shipment?.current_stage !== 'follow_up') return false
  return (
    isCurrentShipmentAssignee(options.shipment, options.user) ||
    isRepresentativeSession(options.user)
  )
}

export function normalizeDailyUpdateDoStatus(
  value: DailyUpdateDoStatus | null | undefined
): DailyUpdateDoStatusCode {
  if (value === 'linked' || value === 1 || value === '1') return 'linked'
  return 'not_linked'
}

export function isDailyUpdateDoLinked(value: DailyUpdateDoStatus | null | undefined): boolean {
  return normalizeDailyUpdateDoStatus(value) === 'linked'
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

export function todayDateInput(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function latestFollowUpEta(
  shipment: Shipment | null | undefined,
  history: ShipmentDailyUpdate[] | undefined
): string | null {
  const latestWithEta = (history ?? []).find((item) => item.expected_arrival_at)
  return (
    latestWithEta?.expected_arrival_at ??
    shipment?.latest_expected_arrival_at ??
    null
  )
}

export function buildFollowUpDailyUpdatePayload(input: {
  shipment: Pick<Shipment, 'shipment_mode' | 'cargo_form'>
  clearanceStatusId: number | null
  vesselStatusId: number | null
  expectedArrivalAt: string
  clientVisibleText: string
  internalNote: string
  isClientVisible: boolean
  doStatus: DailyUpdateDoStatusCode
  doNumber: string
  doLinkedAt: string
  doExpiry: string
  doIssuedAt: string
  agentId: number | null
  containerReturnEmail: string
  doNotes: string
  cuttingStatus: DailyUpdateCuttingStatus | ''
}): CreateDailyUpdatePayload {
  const payload: CreateDailyUpdatePayload = {
    update_date: todayDateInput(),
    clearance_status_id: input.clearanceStatusId,
    vessel_status_id: input.vesselStatusId,
    expected_arrival_at: toBackendDateTime(input.expectedArrivalAt),
    notes: input.clientVisibleText.trim() || null,
    internal_note: input.internalNote.trim() || null,
    is_client_visible: input.isClientVisible,
  }

  if (isSeaContainer(input.shipment)) {
    payload.delivery_order_status = input.doStatus
    payload.delivery_order_number = input.doNumber.trim() || null
    payload.delivery_order_linked_at = toBackendDateTime(input.doLinkedAt)
    payload.delivery_order_expiry_date = input.doExpiry.trim() || null
    payload.delivery_order_issued_at = toBackendDateTime(input.doIssuedAt)
    payload.agent_id = input.agentId
    payload.container_return_email = input.containerReturnEmail.trim() || null
    payload.delivery_order_notes = input.doNotes.trim() || null
  }

  if (isBulkCargo(input.shipment) && input.cuttingStatus) {
    payload.cutting_status = input.cuttingStatus
  }

  return payload
}

export function buildFollowUpDoOnlyPayload(input: {
  doStatus: DailyUpdateDoStatusCode
  doNumber: string
  doLinkedAt: string
  doExpiry: string
  doIssuedAt: string
  agentId: number | null
  containerReturnEmail: string
  doNotes: string
}): CreateDailyUpdatePayload {
  return {
    update_date: todayDateInput(),
    delivery_order_status: input.doStatus,
    delivery_order_number: input.doNumber.trim() || null,
    delivery_order_linked_at: toBackendDateTime(input.doLinkedAt),
    delivery_order_expiry_date: input.doExpiry.trim() || null,
    delivery_order_issued_at: toBackendDateTime(input.doIssuedAt),
    agent_id: input.agentId,
    container_return_email: input.containerReturnEmail.trim() || null,
    delivery_order_notes: input.doNotes.trim() || null,
  }
}

export function chargeMatchesCode(charge: ShipmentCharge, code: string): boolean {
  return charge.charge_type?.code === code
}

export function findChargeByCode(charges: ShipmentCharge[], code: string): ShipmentCharge | undefined {
  return charges.find((charge) => chargeMatchesCode(charge, code))
}

export function chargeHasInvoice(charge: ShipmentCharge | undefined): boolean {
  if (!charge) return false
  return Boolean(
    charge.invoice_number?.trim() || charge.invoice_url || charge.invoice_file_url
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
  return types.find((type) => type.code === code && type.is_active)?.id ?? types.find((type) => type.code === code)?.id ?? null
}

export function fieldError(
  errors: Record<string, string[]> | null | undefined,
  key: string
): string | null {
  const value = errors?.[key]
  if (!value?.length) return null
  return value[0]
}
