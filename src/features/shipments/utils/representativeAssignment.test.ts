import { describe, expect, it } from 'vitest'
import {
  getAssignedRepresentativeDisplay,
  getRepresentativeAssignmentStateLabel,
  isRepresentativeCoverageMismatchState,
  isRepresentativeUnassignedState,
  resolveRepresentativeAssignmentState,
} from './representativeAssignment'

describe('representative assignment labels', () => {
  it('maps ManagementExceptionCode values to user-friendly Arabic labels', () => {
    expect(getRepresentativeAssignmentStateLabel('REPRESENTATIVE_UNASSIGNED')).toBe(
      'غير مسند لمندوب'
    )
    expect(getRepresentativeAssignmentStateLabel('REPRESENTATIVE_COVERAGE_MISMATCH')).toBe(
      'المندوب خارج نطاق التغطية'
    )
    expect(getRepresentativeAssignmentStateLabel('UNKNOWN_CODE')).toBeNull()
  })

  it('recognizes the two exception codes', () => {
    expect(isRepresentativeUnassignedState('REPRESENTATIVE_UNASSIGNED')).toBe(true)
    expect(isRepresentativeCoverageMismatchState('REPRESENTATIVE_COVERAGE_MISMATCH')).toBe(true)
  })

  it('derives unassigned from ShipmentResource when no representative is present', () => {
    expect(resolveRepresentativeAssignmentState({ assigned_representative: null })).toBe(
      'REPRESENTATIVE_UNASSIGNED'
    )
    expect(
      resolveRepresentativeAssignmentState({
        assigned_representative: { id: 9, name: 'خالد المندوب', email: 'khaled@example.com' },
      })
    ).toBeNull()
  })

  it('prefers an explicit exception code when Backend still sends one', () => {
    expect(
      resolveRepresentativeAssignmentState({
        assigned_representative: { id: 9, name: 'خالد المندوب', email: 'khaled@example.com' },
        representative_assignment_state: 'REPRESENTATIVE_COVERAGE_MISMATCH',
      })
    ).toBe('REPRESENTATIVE_COVERAGE_MISMATCH')
  })

  it('shows assigned_representative.name from ShipmentResource', () => {
    expect(
      getAssignedRepresentativeDisplay({
        assigned_representative: { id: 9, name: 'خالد المندوب', email: 'khaled@example.com' },
      })
    ).toBe('خالد المندوب')
    expect(getAssignedRepresentativeDisplay({ assigned_representative: null })).toBe(
      'غير مسند لمندوب'
    )
    expect(getAssignedRepresentativeDisplay({ assigned_representative_id: 9 })).toBe('مسند لمندوب')
  })
})
