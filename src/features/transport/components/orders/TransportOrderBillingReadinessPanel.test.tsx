import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { transportOrderService } from '../../api/transportOrderService'
import type { TransportOrderBillingReadiness } from '../../types/transportOrder.type'
import { TransportOrderBillingReadinessPanel } from './TransportOrderBillingReadinessPanel'

const HELD: TransportOrderBillingReadiness = {
  ready: false,
  missing_requirements: ['empty_returns_pending', 'empty_return_proof_missing'],
  details: {
    empty_returns: {
      pending: [{ shipment_container_id: 1, container_number: 'MSCU1111111', state: 'pending', state_label: 'بانتظار إرجاع الفارغ' }],
      proof_missing: [{ shipment_container_id: 2, container_number: 'MSCU2222222', state: 'awaiting_proof', state_label: 'بانتظار الإثبات' }],
      override: null,
    },
  },
}

const OVERRIDDEN: TransportOrderBillingReadiness = {
  ready: true,
  missing_requirements: [],
  details: {
    empty_returns: {
      ...HELD.details!.empty_returns!,
      override: { at: '2026-11-30T08:00:00Z', by: { id: 4, name: 'مدير العمليات' }, reason: 'العميل طلب الفاتورة الآن' },
    },
  },
}

function renderPanel(billing: TransportOrderBillingReadiness, permissions: string[]) {
  seedAuthUser({ roles: ['manager'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TransportOrderBillingReadinessPanel orderId={5} billing={billing} isLoading={false} error={null} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const BASE = ['transport-orders.billing-readiness', 'transport-empty-returns.index']

afterEach(() => {
  vi.restoreAllMocks()
})

describe('TransportOrderBillingReadinessPanel — empties', () => {
  it('names the containers whose empty holds the invoice', () => {
    renderPanel(HELD, BASE)

    expect(screen.getByText('يوجد حاويات لم يُرجع فارغها بعد')).toBeInTheDocument()
    expect(screen.getByText('يوجد فوارغ أُرجعت بدون إثبات إرجاع')).toBeInTheDocument()
    expect(screen.getByText('MSCU1111111')).toBeInTheDocument()
    expect(screen.getByText('MSCU2222222')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'صفحة الفوارغ' })[0]).toHaveAttribute('href', '/transport/empty-returns')
    // No override without the permission.
    expect(screen.queryByRole('button', { name: /تجاوز شرط الفوارغ/ })).toBeNull()
  })

  it('lets a manager override with a reason', async () => {
    renderPanel(HELD, [...BASE, 'transport-orders.empty-return-override'])
    const override = vi.spyOn(transportOrderService, 'overrideEmptyReturns').mockResolvedValue(OVERRIDDEN)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /تجاوز شرط الفوارغ/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /تأكيد التجاوز/ }))
    expect(within(dialog).getByText('اكتب سبب التجاوز')).toBeInTheDocument()
    expect(override).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText('سبب التجاوز'), 'العميل طلب الفاتورة الآن')
    await user.click(within(dialog).getByRole('button', { name: /تأكيد التجاوز/ }))

    expect(override).toHaveBeenCalledWith(5, 'العميل طلب الفاتورة الآن')
  })

  it('shows who overrode the empties and why on a ready order, and lets it be removed', async () => {
    renderPanel(OVERRIDDEN, [...BASE, 'transport-orders.empty-return-override'])
    const revoke = vi.spyOn(transportOrderService, 'revokeEmptyReturnOverride').mockResolvedValue(HELD)
    const user = userEvent.setup()

    expect(screen.getByText('جاهز للفوترة')).toBeInTheDocument()
    expect(screen.getByText('تم تجاوز شرط الفوارغ للفوترة')).toBeInTheDocument()
    expect(screen.getByText('العميل طلب الفاتورة الآن')).toBeInTheDocument()
    expect(screen.getByText(/مدير العمليات/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /إلغاء التجاوز/ }))
    expect(revoke).toHaveBeenCalledWith(5)
  })
})
