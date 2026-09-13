import type { AssignedRepresentative, Shipment } from '../types/shipment.type'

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

const KNOWN_ASSIGNMENT_STATES = new Set(Object.keys(REPRESENTATIVE_ASSIGNMENT_STATE_LABELS))

function asStateCode(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export function resolveRepresentativeAssignmentState(
  shipment?: Pick<
    Shipment,
    | 'representative_assignment_state'
    | 'representative_assignment_status'
    | 'assigned_representative_state'
    | 'assigned_representative'
  > | null
): string | null {
  if (!shipment) return null
  return (
    asStateCode(shipment.representative_assignment_state) ??
    asStateCode(shipment.representative_assignment_status) ??
    asStateCode(shipment.assigned_representative_state) ??
    asStateCode(
      shipment.assigned_representative &&
        typeof shipment.assigned_representative === 'object' &&
        'assignment_state' in shipment.assigned_representative
        ? (shipment.assigned_representative as AssignedRepresentative & { assignment_state?: string })
            .assignment_state
        : null
    )
  )
}

export function getRepresentativeAssignmentStateLabel(state: string | null | undefined): string | null {
  if (!state) return null
  if (state in REPRESENTATIVE_ASSIGNMENT_STATE_LABELS) {
    return REPRESENTATIVE_ASSIGNMENT_STATE_LABELS[state]
  }
  if (KNOWN_ASSIGNMENT_STATES.has(state.toUpperCase())) {
    return REPRESENTATIVE_ASSIGNMENT_STATE_LABELS[state.toUpperCase()]
  }
  return null
}

export function assignedRepresentativeName(
  shipment?: Pick<Shipment, 'assigned_representative'> | null
): string | null {
  const name = shipment?.assigned_representative?.name?.trim()
  return name || null
}

export function getAssignedRepresentativeDisplay(
  shipment?: Pick<
    Shipment,
    | 'assigned_representative'
    | 'representative_assignment_state'
    | 'representative_assignment_status'
    | 'assigned_representative_state'
  > | null
): string {
  return assignedRepresentativeName(shipment) ?? 'غير مسند لمندوب'
}

export function isRepresentativeCoverageMismatchState(state: string | null | undefined): boolean {
  return state?.trim().toUpperCase() === REPRESENTATIVE_COVERAGE_MISMATCH
}

export function isRepresentativeUnassignedState(state: string | null | undefined): boolean {
  return state?.trim().toUpperCase() === REPRESENTATIVE_UNASSIGNED
}
