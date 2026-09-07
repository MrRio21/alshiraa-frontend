import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { searchFixture } from '../../test/fixtures'
import { getSearchResultPath } from '../../utils/searchRoutes'
import { ManagementSearchResults } from './ManagementSearchResults'

function renderResults(
  props: Partial<ComponentProps<typeof ManagementSearchResults>> = {},
  onSelect = vi.fn()
) {
  return {
    onSelect,
    ...render(
      <MemoryRouter>
        <Routes>
          <Route
            path="/"
            element={
              <ManagementSearchResults
                query="HL"
                isSearchable
                isFetching={false}
                waitingForDebounce={false}
                isError={false}
                data={searchFixture}
                activeIndex={0}
                onSelect={onSelect}
                {...props}
              />
            }
          />
          <Route path="/shipments/:id" element={<div>Shipment 991</div>} />
        </Routes>
      </MemoryRouter>
    ),
  }
}

describe('ManagementSearchResults', () => {
  it('groups results by entity and exposes the shipment route', async () => {
    const user = userEvent.setup()
    const { onSelect } = renderResults()

    expect(screen.getByText('الشحنات')).toBeInTheDocument()
    expect(screen.getByText('العملاء')).toBeInTheDocument()
    expect(screen.getByText('HLCU991')).toBeInTheDocument()
    expect(screen.getByText('BLSEARCH991 · شركة النور · المتابعة · بيان 1234567890')).toBeInTheDocument()
    expect(getSearchResultPath({ entity_type: 'shipment', id: 991 })).toBe('/shipments/991')

    await user.click(screen.getByText('HLCU991'))
    expect(onSelect).toHaveBeenCalledWith(searchFixture.shipments[0])
  })

  it('shows the empty result state', () => {
    renderResults({
      data: {
        shipments: [],
        clients: [],
        transport_orders: [],
        trips: [],
        drivers: [],
        vehicles: [],
        invoices: [],
      },
    })
    expect(screen.getByText('لا توجد نتائج مطابقة')).toBeInTheDocument()
  })
})
