import { describe, expect, it } from 'vitest'
import {
  getAssignedRepresentativeDisplay,
  getRepresentativeAssignmentStateLabel,
  isRepresentativeCoverageMismatchState,
  resolveRepresentativeAssignmentState,
} from './representativeAssignment'

describe('representative assignment labels', () => {
  it('maps backend codes to user-friendly Arabic labels', () => {
    expect(getRepresentativeAssignmentStateLabel('REPRESENTATIVE_UNASSIGNED')).toBe(
      'غير مسند لمندوب'
    )
    expect(getRepresentativeAssignmentStateLabel('REPRESENTATIVE_COVERAGE_MISMATCH')).toBe(
      'المندوب خارج نطاق التغطية'
    )
    expect(getRepresentativeAssignmentStateLabel('UNKNOWN_CODE')).toBeNull()
  })

  it('reads assignment state from the current backend field names', () => {
    expect(
      resolveRepresentativeAssignmentState({
        representative_assignment_state: 'REPRESENTATIVE_UNASSIGNED',
      })
    ).toBe('REPRESENTATIVE_UNASSIGNED')
    expect(
      resolveRepresentativeAssignmentState({
        representative_assignment_status: 'REPRESENTATIVE_COVERAGE_MISMATCH',
      })
    ).toBe('REPRESENTATIVE_COVERAGE_MISMATCH')
  })

  it('shows the assigned employee name and treats mismatch as preserved assignment', () => {
    expect(
      getAssignedRepresentativeDisplay({
        assigned_representative: { id: 9, name: 'خالد المندوب' },
      })
    ).toBe('خالد المندوب')
    expect(getAssignedRepresentativeDisplay({ assigned_representative: null })).toBe(
      'غير مسند لمندوب'
    )
    expect(isRepresentativeCoverageMismatchState('REPRESENTATIVE_COVERAGE_MISMATCH')).toBe(true)
  })
})
