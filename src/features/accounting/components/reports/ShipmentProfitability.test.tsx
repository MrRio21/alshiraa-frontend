import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { financialReportsService } from '../../api/financialReportsService'
import type { ProfitAmounts, ShipmentProfitability, ShipmentProfitabilityReport } from '../../types/financialReport.type'
import { ShipmentProfitabilityTable, ShipmentProfitCard } from './ShipmentProfitabilityResults'

const amounts = (patch: Partial<ProfitAmounts>): ProfitAmounts => ({
  transport_revenue: '0.00', services_revenue: '0.00', other_revenue: '0.00', transport_cost: '0.00', services_cost: '0.00', other_cost: '0.00',
  revenue: '0.00', cost: '0.00', profit: '0.00', margin: null, ...patch,
})

const report: ShipmentProfitabilityReport = {
  report: 'shipment-profitability', from: '2026-12-01', to: '2026-12-31', party: null,
  rows: [
    { shipment_id: 1, transaction_number: 'TX-A', bl_number: 'BL-1', client: 'عميل', ...amounts({ transport_revenue: '1000.00', revenue: '1000.00', transport_cost: '700.00', cost: '700.00', profit: '300.00', margin: '30.0' }) },
    { shipment_id: 2, transaction_number: 'TX-B', bl_number: null, client: 'عميل تاني', ...amounts({ services_cost: '250.00', cost: '250.00', profit: '-250.00' }) },
  ],
  totals: amounts({ revenue: '1000.00', cost: '950.00', profit: '50.00', margin: '5.0' }),
}

const detail: ShipmentProfitability = {
  shipment: { id: 1, transaction_number: 'TX-A', bl_number: 'BL-1', client: 'عميل' },
  from: null, to: null,
  ...amounts({ revenue: '1000.00', cost: '700.00', profit: '300.00', margin: '30.0' }),
  lines: [
    { date: '2026-12-14', document: 'فاتورة عميل', number: 'INV-1', account: { code: '4001', name: 'إيرادات النقل' }, description: null, revenue: '1000.00', cost: null },
    { date: '2026-12-14', document: 'سند صرف', number: 'PV-1', account: { code: '5001002', name: 'مصروفات الرحلات' }, description: null, revenue: null, cost: '700.00' },
  ],
}

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

describe('shipment profitability', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('lists shipments with profit and margin, a loss in red, and opens a shipment’s lines for the period', async () => {
    const one = vi.spyOn(financialReportsService, 'shipmentProfitability').mockResolvedValue(detail)
    const user = userEvent.setup()
    wrap(<ShipmentProfitabilityTable data={report} />)

    const rowB = screen.getByRole('button', { name: 'TX-B' }).closest('tr') as HTMLElement
    expect(rowB.querySelector('td.text-red-600')).toHaveTextContent('250')
    expect(screen.getByText('30.0%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'TX-A' }))
    expect(one).toHaveBeenCalledWith(1, { from: '2026-12-01', to: '2026-12-31' })
    const lines = await screen.findByTestId('profit-lines')
    expect(within(lines).getByText('INV-1')).toBeInTheDocument()
    expect(within(lines).getByText('PV-1')).toBeInTheDocument()
  })

  it('the shipment card shows its profit to date', async () => {
    const one = vi.spyOn(financialReportsService, 'shipmentProfitability').mockResolvedValue(detail)
    wrap(<ShipmentProfitCard shipmentId={1} />)

    const card = await screen.findByTestId('shipment-profit-card')
    expect(await within(card).findByText('30.0%')).toBeInTheDocument()
    expect(card).toHaveTextContent('300')
    expect(one).toHaveBeenCalledWith(1, undefined)
  })
})
