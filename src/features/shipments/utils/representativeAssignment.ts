import type { Shipment } from '../types/shipment.type'
import { t } from '@/i18n/t'


export const REPRESENTATIVE_UNASSIGNED = 'REPRESENTATIVE_UNASSIGNED'
export const REPRESENTATIVE_COVERAGE_MISMATCH = 'REPRESENTATIVE_COVERAGE_MISMATCH'

export const REPRESENTATIVE_ASSIGNMENT_STATE_LABELS: Record<string, string> = {
  REPRESENTATIVE_UNASSIGNED: 'غير مسند لمندوب',
  REPRESENTATIVE_COVERAGE_MISMATCH: 'المندوب خارج نطاق التغطية',
}

export const REPRESENTATIVE_ASSIGNMENT_STATE_LABELS_EN: Record<string, string> = {
  REPRESENTATIVE_UNASSIGNED: 'No Representative Assigned',
  REPRESENTATIVE_COVERAGE_MISMATCH: 'Representative Coverage Mismatch',
}

export const REPRESENTATIVE_COVERAGE_MISMATCH_REVIEW_NOTE =
  'تم الإبقاء على المندوب الحالي ويحتاج مراجعة أو إعادة إسناد يدوية.'

type AssignmentStateSource = Pick<Shipment, 'assigned_representative' | 'assigned_representative_id'> & {
  representative_assignment_state?: string | null
  representative_assignment_status?: string | null
  assigned_representative_state?: string | null
}

function asStateCode(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed || null
}

function hasAssignedRepresentative(shipment: AssignmentStateSource): boolean {
  return Boolean(shipment.assigned_representative_id || shipment.assigned_representative?.id)
}

function nestedRepresentativeName(
  representative: Shipment['assigned_representative'] | string | null | undefined
): string | null {
  if (!representative) return null
  if (typeof representative === 'string') {
    const trimmed = representative.trim()
    return trimmed || null
  }
  const name =
    representative.name?.trim() ||
    representative.name_ar?.trim() ||
    representative.name_en?.trim() ||
    ''
  return name || null
}

/**
 * Prefer an explicit exception code when Backend still sends one.
 * Otherwise derive UNASSIGNED from the ShipmentResource representative fields.
 */
export function resolveRepresentativeAssignmentState(
  shipment?: AssignmentStateSource | null
): string | null {
  if (!shipment) return null

  const explicit =
    asStateCode(shipment.representative_assignment_state) ??
    asStateCode(shipment.representative_assignment_status) ??
    asStateCode(shipment.assigned_representative_state) ??
    asStateCode(
      shipment.assigned_representative &&
        typeof shipment.assigned_representative === 'object' &&
        'assignment_state' in shipment.assigned_representative
        ? (shipment.assigned_representative as { assignment_state?: unknown }).assignment_state
        : null
    )

  if (explicit) return explicit
  return hasAssignedRepresentative(shipment) ? null : REPRESENTATIVE_UNASSIGNED
}

/** ManagementExceptionCode values — not a ShipmentResource field. */
export function getRepresentativeAssignmentStateLabel(state: string | null | undefined): string | null {
  if (!state) return null
  const normalized = state.trim()
  if (normalized in REPRESENTATIVE_ASSIGNMENT_STATE_LABELS) {
    return REPRESENTATIVE_ASSIGNMENT_STATE_LABELS[normalized]
  }
  const upper = normalized.toUpperCase()
  return upper in REPRESENTATIVE_ASSIGNMENT_STATE_LABELS
    ? REPRESENTATIVE_ASSIGNMENT_STATE_LABELS[upper]
    : null
}

export function assignedRepresentativeName(
  shipment?: Pick<Shipment, 'assigned_representative' | 'assigned_representative_id'> | null
): string | null {
  return nestedRepresentativeName(shipment?.assigned_representative)
}

export function getAssignedRepresentativeDisplay(
  shipment?: Pick<Shipment, 'assigned_representative' | 'assigned_representative_id'> | null
): string {
  return (
    assignedRepresentativeName(shipment) ??
    (shipment?.assigned_representative_id ? t('مسند لمندوب') : t('غير مسند لمندوب'))
  )
}

export function isRepresentativeCoverageMismatchState(state: string | null | undefined): boolean {
  return state?.trim().toUpperCase() === REPRESENTATIVE_COVERAGE_MISMATCH
}

export function isRepresentativeUnassignedState(state: string | null | undefined): boolean {
  return state?.trim().toUpperCase() === REPRESENTATIVE_UNASSIGNED
}
