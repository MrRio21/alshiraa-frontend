import type { CargoForm, Shipment, ShipmentMode, ShipmentStage } from '../types/shipment.type'
import { t } from '@/i18n/t'

function normalizeEntityId(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null
  const numeric = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isFinite(numeric)) return null
  return numeric
}

/**
 * Current assignment ownership. Backend `current_assignee_id` is the source of truth.
 * Does not use role, department, creator, history, or client_follow_up_user.
 */
export function isCurrentShipmentAssignee(
  shipment: Pick<Shipment, 'current_assignee_id'> | null | undefined,
  user: { id: number | string } | null | undefined
): boolean {
  const assigneeId = normalizeEntityId(shipment?.current_assignee_id)
  const userId = normalizeEntityId(user?.id)
  return assigneeId != null && userId != null && assigneeId === userId
}

/** Current V5 container applicability: cargo_form === 'container' (not FCL/LCL). */
export function usesContainers(
  cargoForm: CargoForm | null | undefined
): cargoForm is 'container' {
  return cargoForm === 'container'
}

export function isOperationStage(
  shipment: Pick<Shipment, 'current_stage'> | null | undefined
) {
  return shipment?.current_stage === 'operation'
}

export const SHIPMENT_UPDATE_PERMISSION = 'shipments.update'
export const OPERATION_LOCK_OVERRIDE_PERMISSION = 'shipments.override-operation-lock'

/** Backend locks BL / client / sub-client / containers after leaving Operation. */
export function isCoreFieldsLocked(shipment: Pick<Shipment, 'current_stage'> | null | undefined) {
  if (!shipment?.current_stage) return false
  return shipment.current_stage !== 'operation'
}

/** Normal Operation edit: stage is Operation, user has shipments.update, and is current assignee. */
export function canEditOperationShipment(
  shipment: Pick<Shipment, 'current_stage' | 'current_assignee_id'> | null | undefined,
  hasUpdate: boolean,
  user: { id: number | string } | null | undefined
) {
  return Boolean(
    hasUpdate && isOperationStage(shipment) && isCurrentShipmentAssignee(shipment, user)
  )
}

/**
 * Post-handoff reception correction requires shipments.update AND
 * shipments.override-operation-lock. Does not use role, department, or current assignee.
 */
export function canCorrectReception(
  shipment: Pick<Shipment, 'current_stage'> | null | undefined,
  hasUpdate: boolean,
  hasOverride: boolean
) {
  return Boolean(
    shipment?.current_stage &&
      shipment.current_stage !== 'operation' &&
      hasUpdate &&
      hasOverride
  )
}

/**
 * After Operation, container mutations also need override (no assignee required).
 * During Operation, mutations require current assignment.
 * `readOnly` (e.g. Entry workspace) always wins and stays locked.
 */
export function canMutateShipmentContainers(options: {
  applicable: boolean
  readOnly: boolean
  operationLocked: boolean
  hasOverride: boolean
  isCurrentAssignee: boolean
}) {
  if (!options.applicable || options.readOnly) return false
  if (options.operationLocked) return options.hasOverride
  return options.isCurrentAssignee
}

export function getMyShipmentOpenActionLabel(
  shipment: Pick<Shipment, 'current_stage' | 'bayan_number'>
): string {
  if (shipment.current_stage === 'operation') return t('متابعة العمليات')
  if (shipment.current_stage === 'entry') {
    return shipment.bayan_number?.trim() ? t('متابعة الإدخال') : t('إضافة رقم البيان')
  }
  if (shipment.current_stage === 'follow_up') return t('متابعة العملاء')
  if (shipment.current_stage === 'transport') return t('عرض المتابعة')
  if (shipment.current_stage === 'closed' || shipment.current_stage === 'closure' || shipment.current_stage === 'settled') {
    return t('عرض المتابعة')
  }
  return t('فتح المعاملة')
}

export type MyShipmentListTab = 'active' | 'transport' | 'completed'

export function getMyShipmentOpenPath(
  shipment: Pick<Shipment, 'id' | 'current_stage'>,
  tab?: MyShipmentListTab
): string {
  const suffix = tab ? `?tab=${tab}` : ''
  if (shipment.current_stage === 'entry') return `/shipments/my/${shipment.id}${suffix}`
  if (shipment.current_stage === 'follow_up') {
    return `/shipments/my/follow-up/${shipment.id}${suffix}`
  }
  if (tab === 'transport' || tab === 'completed') {
    return `/shipments/my/follow-up/${shipment.id}${suffix}`
  }
  if (
    shipment.current_stage === 'transport' ||
    shipment.current_stage === 'yard' ||
    shipment.current_stage === 'closure' ||
    shipment.current_stage === 'closed' ||
    shipment.current_stage === 'settled'
  ) {
    return `/shipments/my/follow-up/${shipment.id}${suffix}`
  }
  return `/shipments/${shipment.id}`
}

/** Delivery Order applies only to Port (sea + container). */
export function isSeaContainer(
  shipment: Pick<Shipment, 'shipment_mode' | 'cargo_form'> | null | undefined
) {
  return shipment?.shipment_mode === 'sea' && shipment?.cargo_form === 'container'
}

export function isBulkCargo(
  shipment: Pick<Shipment, 'cargo_form'> | null | undefined
) {
  return shipment?.cargo_form === 'bulk'
}

export function isAirShipment(
  shipment: Pick<Shipment, 'shipment_mode'> | null | undefined
) {
  return shipment?.shipment_mode === 'air'
}

export function isDeliveryOrderApplicable(
  mode: ShipmentMode | null | undefined,
  cargoForm: CargoForm | null | undefined
) {
  return mode === 'sea' && cargoForm === 'container'
}

export function expectedArrivalDate(shipment: Shipment): string | null {
  return shipment.expected_arrival_date ?? shipment.expected_arrival_at ?? null
}

/**
 * Approved forward transitions for the UI.
 * Blocked by Backend: operation→follow_up, operation→transport, entry→transport.
 */
export function getApprovedNextStages(current: ShipmentStage): ShipmentStage[] {
  switch (current) {
    case 'operation':
      return ['entry']
    case 'entry':
      return ['follow_up']
    case 'follow_up':
      return ['transport']
    case 'transport':
      return ['yard', 'closure']
    case 'yard':
      return ['closure']
    case 'closure':
      return ['closed']
    default:
      return []
  }
}

export const SHIPMENT_CUSTOMS_PAYMENT_LABELS: Record<number, string> = {
  0: 'غير مدفوع',
  1: 'جزئي',
  2: 'مدفوع',
}

export const SHIPMENT_PAYMENT_RESPONSIBILITY_LABELS: Record<number, string> = {
  0: 'الوكالة',
  1: 'العميل',
}
