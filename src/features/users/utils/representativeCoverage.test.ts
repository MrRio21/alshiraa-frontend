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
    expect(isRepresentativeDepartmentCode('representative')).toBe(true)
    expect(isRepresentativeDepartmentCode('rep')).toBe(false)
    expect(isRepresentativeDepartmentCode('entry')).toBe(false)
  })

  it('resolves Representative from the selected department id', () => {
    const departments = [
      { id: 4, code: 'entry' },
      { id: 7, code: 'representative' },
    ]
    expect(isRepresentativeDepartment(7, departments)).toBe(true)
    expect(isRepresentativeDepartment(4, departments)).toBe(false)
    expect(isRepresentativeDepartment(null, departments)).toBe(false)
    expect(isRepresentativeDepartment(0, departments)).toBe(false)
    expect(isRepresentativeDepartment(7, [], { id: 7, code: 'representative' })).toBe(true)
  })

  it('preloads coverage ids from UserResource.representative_coverage_areas', () => {
    expect(
      extractCoverageAreaIds({
        representative_coverage_areas: [
          { id: 1, code: 'jeddah', name_ar: 'جدة ورابغ', name_en: 'Jeddah & Rabigh', is_active: true },
          { id: 3, code: 'dammam', name_ar: 'الدمام', name_en: 'Dammam', is_active: true },
          { id: 1, code: 'jeddah', name_ar: 'جدة ورابغ', name_en: 'Jeddah & Rabigh', is_active: true },
        ],
      })
    ).toEqual([1, 3])
    expect(extractCoverageAreaIds({ representative_coverage_areas: [] })).toEqual([])
  })

  it('sends coverage ids when creating or editing a Representative', () => {
    expect(coveragePayload(true, [1, 2])).toEqual({ representative_coverage_area_ids: [1, 2] })
  })

  it('omits coverage when creating a non-Representative or changing away from Representative', () => {
    expect(coveragePayload(false, [1, 2])).toEqual({})
    expect(coveragePayload(false, [])).toEqual({})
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
