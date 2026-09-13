import { describe, expect, it } from 'vitest'
import { REPRESENTATIVE_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import {
  coveragePayload,
  extractCoverageAreaIds,
  isRepresentativeDepartment,
  isRepresentativeDepartmentCode,
  mapCoverageFieldError,
} from './representativeCoverage'

describe('representative coverage helpers', () => {
  it('identifies the Representative department by seeded code', () => {
    expect(isRepresentativeDepartmentCode(REPRESENTATIVE_DEPARTMENT_CODE)).toBe(true)
    expect(isRepresentativeDepartmentCode('rep')).toBe(true)
    expect(isRepresentativeDepartmentCode('entry')).toBe(false)
  })

  it('resolves Representative from the selected department id', () => {
    const departments = [
      { id: 4, code: 'entry' },
      { id: 7, code: 'representative' },
    ]
    expect(isRepresentativeDepartment(7, departments)).toBe(true)
    expect(isRepresentativeDepartment(4, departments)).toBe(false)
    expect(isRepresentativeDepartment(7, [], { id: 7, code: 'representative' })).toBe(true)
  })

  it('preloads coverage ids from either ids or nested areas', () => {
    expect(
      extractCoverageAreaIds({
        representative_coverage_area_ids: [2, 5, 2],
        representative_coverage_areas: [],
      })
    ).toEqual([2, 5])
    expect(
      extractCoverageAreaIds({
        representative_coverage_area_ids: [],
        representative_coverage_areas: [
          { id: 1, name_en: 'Jeddah & Rabigh' },
          { id: 3, name_en: 'Dammam' },
        ],
      })
    ).toEqual([1, 3])
  })

  it('omits coverage from the payload when the department is not Representative', () => {
    expect(coveragePayload(false, [1, 2])).toEqual({})
    expect(coveragePayload(true, [1, 2])).toEqual({ representative_coverage_area_ids: [1, 2] })
  })

  it('maps Laravel array validation keys onto the form field', () => {
    expect(mapCoverageFieldError('representative_coverage_area_ids')).toBe(
      'representative_coverage_area_ids'
    )
    expect(mapCoverageFieldError('representative_coverage_area_ids.0')).toBe(
      'representative_coverage_area_ids'
    )
    expect(mapCoverageFieldError('department_id')).toBeNull()
  })
})
