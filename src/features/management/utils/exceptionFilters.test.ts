import { describe, expect, it } from 'vitest'
import {
  exceptionFiltersFromSearchParams,
  exceptionFiltersToApiParams,
  exceptionFiltersToSearchParams,
} from './exceptionFilters'

describe('exception filters', () => {
  it('builds backend params from filter state', () => {
    const params = exceptionFiltersToApiParams(
      {
        search: 'HLCU',
        severity: 'high',
        category: 'assignment',
        stage: 'operation',
        assignee_id: '12',
        department_id: '3',
        client_id: '9',
        age_range: 'over_2d',
        page: 2,
      },
      25
    )

    expect(params).toEqual({
      page: 2,
      per_page: 25,
      search: 'HLCU',
      severity: 'high',
      category: 'assignment',
      stage: 'operation',
      assignee_id: 12,
      department_id: 3,
      client_id: 9,
      min_age_minutes: 2880,
    })
  })

  it('round-trips URL search params', () => {
    const url = new URLSearchParams(
      'severity=medium&stage=entry&age_range=4h_24h&page=3&search=TXN'
    )
    const filters = exceptionFiltersFromSearchParams(url)
    expect(filters.severity).toBe('medium')
    expect(filters.stage).toBe('entry')
    expect(filters.age_range).toBe('4h_24h')
    expect(filters.page).toBe(3)

    const api = exceptionFiltersToApiParams(filters)
    expect(api.min_age_minutes).toBe(240)
    expect(api.max_age_minutes).toBe(1440)
    expect(api.page).toBe(3)

    expect(exceptionFiltersToSearchParams(filters).get('severity')).toBe('medium')
  })
})
