import { describe, expect, it } from 'vitest'
import {
  auditDateRangeForPreset,
  auditFiltersFromSearchParams,
  auditFiltersToApiParams,
  auditFiltersToSearchParams,
  formatLocalDate,
} from './auditFilters'

describe('audit filters', () => {
  it('builds backend params from filter state', () => {
    const params = auditFiltersToApiParams(
      {
        search: 'HLCU',
        severity: 'high',
        category: 'shipments',
        date_preset: 'custom',
        date_from: '2026-09-01',
        date_to: '2026-09-07',
        actor_id: '5',
        action: 'SHIPMENT_DELETED',
        module: 'logistics',
        entity_type: 'shipment',
        shipment_id: '123',
        user_id: '22',
        page: 2,
      },
      25
    )

    expect(params).toEqual({
      page: 2,
      per_page: 25,
      search: 'HLCU',
      severity: 'high',
      category: 'shipments',
      action: 'SHIPMENT_DELETED',
      module: 'logistics',
      auditable_type: 'shipment',
      actor_id: 5,
      shipment_id: 123,
      user_id: 22,
      date_from: '2026-09-01',
      date_to: '2026-09-07',
    })
  })

  it('round-trips URL search params used by Management Exceptions', () => {
    const url = new URLSearchParams(
      'severity=critical&category=security&action=ROLE_PRIVILEGED_ASSIGNED&shipment_id=123&page=3&search=TXN'
    )
    const filters = auditFiltersFromSearchParams(url)
    expect(filters.severity).toBe('critical')
    expect(filters.category).toBe('security')
    expect(filters.action).toBe('ROLE_PRIVILEGED_ASSIGNED')
    expect(filters.shipment_id).toBe('123')
    expect(filters.page).toBe(3)

    const next = auditFiltersToSearchParams(filters)
    expect(next.get('severity')).toBe('critical')
    expect(next.get('shipment_id')).toBe('123')
    expect(next.get('page')).toBe('3')
  })

  it('accepts entity_type as an alias for auditable_type', () => {
    const filters = auditFiltersFromSearchParams(new URLSearchParams('entity_type=user&user_id=22'))
    expect(filters.entity_type).toBe('user')
    expect(filters.user_id).toBe('22')
    expect(auditFiltersToApiParams(filters).auditable_type).toBe('user')
    expect(auditFiltersToApiParams(filters).user_id).toBe(22)
  })

  it('translates date presets into date_from and date_to', () => {
    const now = new Date(2026, 8, 7)
    expect(auditDateRangeForPreset('today', now)).toEqual({
      date_from: '2026-09-07',
      date_to: '2026-09-07',
    })
    expect(auditDateRangeForPreset('last_7_days', now)).toEqual({
      date_from: '2026-09-01',
      date_to: '2026-09-07',
    })
    expect(auditDateRangeForPreset('last_30_days', now)).toEqual({
      date_from: '2026-08-09',
      date_to: '2026-09-07',
    })
    expect(formatLocalDate(now)).toBe('2026-09-07')

    const api = auditFiltersToApiParams({
      search: '',
      severity: '',
      category: '',
      date_preset: 'today',
      date_from: '',
      date_to: '',
      actor_id: '',
      action: '',
      module: '',
      entity_type: '',
      shipment_id: '',
      user_id: '',
      page: 1,
    })
    expect(api.date_from).toBe(formatLocalDate(new Date()))
    expect(api.date_to).toBe(formatLocalDate(new Date()))
  })

  it('does not invent a multi-severity backend parameter', () => {
    const api = auditFiltersToApiParams({
      search: '',
      severity: 'critical',
      category: '',
      date_preset: '',
      date_from: '',
      date_to: '',
      actor_id: '',
      action: '',
      module: '',
      entity_type: '',
      shipment_id: '',
      user_id: '',
      page: 1,
    })
    expect(api.severity).toBe('critical')
    expect(Object.keys(api)).not.toContain('severities')
  })
})
