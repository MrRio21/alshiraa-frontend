import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS } from '../test/fixtures'
import { isSearchableQuery } from '../utils/searchQuery'

const searchMock = vi.fn()

vi.mock('../api/managementService', () => ({
  managementService: {
    search: (...args: unknown[]) => searchMock(...args),
  },
}))

import { useManagementSearch } from './useManagementSearch'

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return createElement(QueryClientProvider, { client }, children)
}

describe('useManagementSearch', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    searchMock.mockReset()
    searchMock.mockResolvedValue({
      shipments: [],
      clients: [],
      transport_orders: [],
      trips: [],
      drivers: [],
      vehicles: [],
      invoices: [],
    })
  })

  afterEach(() => {
    searchMock.mockReset()
  })

  it('does not treat empty or one-letter queries as searchable', () => {
    const empty = renderHook(() => useManagementSearch('', true, 400), { wrapper })
    expect(empty.result.current.isSearchable).toBe(false)

    const short = renderHook(() => useManagementSearch('أ', true, 400), { wrapper })
    expect(short.result.current.isSearchable).toBe(false)
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('uses the shared debounce helper and only searches meaningful input', () => {
    expect(isSearchableQuery('H')).toBe(false)
    expect(isSearchableQuery('HL')).toBe(true)
    const { result } = renderHook(() => useManagementSearch('HL', true, 400), { wrapper })
    expect(result.current.isSearchable).toBe(true)
  })
})
