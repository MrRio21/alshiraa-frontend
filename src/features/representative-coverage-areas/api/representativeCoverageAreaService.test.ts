import { describe, expect, it } from 'vitest'
import { normalizePaginatedResponse } from '@/lib/normalizePagination'
import {
  getCoverageAreaDisplayName,
  type RepresentativeCoverageArea,
} from '../types/representativeCoverageArea.type'

describe('representative coverage area index contract', () => {
  it('parses ApiResponse::paginated items from GET /representative-coverage-areas', () => {
    const parsed = normalizePaginatedResponse<RepresentativeCoverageArea>({
      items: [
        {
          id: 1,
          code: 'jeddah_rabigh',
          name: 'جدة ورابغ',
          name_ar: 'جدة ورابغ',
          name_en: 'Jeddah & Rabigh',
          is_active: true,
          created_at: '2026-09-11T00:00:00.000000Z',
          updated_at: '2026-09-11T00:00:00.000000Z',
        },
        {
          id: 2,
          code: 'riyadh',
          name: 'الرياض',
          name_ar: 'الرياض',
          name_en: 'Riyadh',
          is_active: true,
          created_at: '2026-09-11T00:00:00.000000Z',
          updated_at: '2026-09-11T00:00:00.000000Z',
        },
      ],
      pagination: {
        current_page: 1,
        from: 1,
        last_page: 1,
        per_page: 200,
        to: 2,
        total: 2,
      },
    })

    expect(parsed.data).toHaveLength(2)
    expect(parsed.data[0]).toMatchObject({
      id: 1,
      code: 'jeddah_rabigh',
      name_ar: 'جدة ورابغ',
      name_en: 'Jeddah & Rabigh',
      is_active: true,
    })
    expect(getCoverageAreaDisplayName(parsed.data[0])).toBe('جدة ورابغ')
    expect(parsed.meta.total).toBe(2)
    expect(parsed.meta.per_page).toBe(200)
  })
})
