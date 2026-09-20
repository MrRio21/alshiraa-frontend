import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { PaymentRequestTable } from './PaymentRequestTable'
import type { PaymentRequest } from '../types/paymentRequest.type'

vi.mock('./ViewInvoiceButton', () => ({
  ViewInvoiceButton: () => <button type="button">عرض الفاتورة</button>,
}))

function makeRequest(overrides: Partial<PaymentRequest> = {}): PaymentRequest {
  return {
    id: 1,
    shipment_charge_id: 10,
    shipment_id: 44,
    status: 'pending',
    requested_by: 1,
    assigned_accountant_id: null,
    requested_at: '2026-09-19T10:00:00Z',
    paid_at: null,
    paid_by: null,
    notes: null,
    created_at: '2026-09-19T10:00:00Z',
    updated_at: '2026-09-19T10:00:00Z',
    transaction_number: 'TXN-100',
    client: { id: 3, name_ar: 'عميل الاختبار' },
    charge_type: { id: 8, name_ar: 'رسوم جمركية' },
    shipment_charge: {
      id: 10,
      shipment_id: 44,
      amount: '250',
      currency_code: 'SAR',
    } as PaymentRequest['shipment_charge'],
    ...overrides,
  }
}

describe('PaymentRequestTable', () => {
  beforeEach(() => {
    seedAuthUser({ permissions: ['payment-requests.update', 'shipment-charges.show'] })
  })

  it('shows shipment charges without expanding a nested table', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const onMarkPaid = vi.fn()
    const onMarkPaidAll = vi.fn()

    render(
      <PaymentRequestTable
        requests={[
          makeRequest(),
          makeRequest({
            id: 2,
            shipment_charge_id: 11,
            charge_type: { id: 9, name_ar: 'رسوم أرضية' },
            shipment_charge: {
              id: 11,
              shipment_id: 44,
              amount: '100',
              currency_code: 'SAR',
            } as PaymentRequest['shipment_charge'],
          }),
        ]}
        isLoading={false}
        onOpen={onOpen}
        onMarkPaid={onMarkPaid}
        onMarkPaidAll={onMarkPaidAll}
      />
    )

    expect(screen.getByText('TXN-100')).toBeInTheDocument()
    expect(screen.getByText('عميل الاختبار')).toBeInTheDocument()
    expect(screen.getAllByText('رسوم جمركية').length).toBeGreaterThan(0)
    expect(screen.getAllByText('رسوم أرضية').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'سداد الكل (2)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'سداد الكل (2)' }))
    expect(onMarkPaidAll).toHaveBeenCalledTimes(1)
    expect(onMarkPaidAll.mock.calls[0][0]).toHaveLength(2)
  })
})
