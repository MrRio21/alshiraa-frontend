import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { PaymentRequestTable } from './PaymentRequestTable'
import type { PaymentRequestShipmentSummary } from '../types/paymentRequest.type'

function makeShipment(
  overrides: Partial<PaymentRequestShipmentSummary> = {}
): PaymentRequestShipmentSummary {
  return {
    shipment_id: 44,
    transaction_number: 'TXN-100',
    bl_number: 'BL-1',
    client: { id: 3, name_ar: 'عميل الاختبار' },
    fees_total: 2,
    fees_unpaid: 2,
    unpaid_amount: '350.00',
    ...overrides,
  }
}

describe('PaymentRequestTable', () => {
  beforeEach(() => {
    seedAuthUser({ permissions: ['payment-requests.update', 'shipment-charges.show'] })
  })

  it('lists shipments with unpaid and total fee counts', async () => {
    const user = userEvent.setup()
    const onOpenDetails = vi.fn()
    const onPayAllUnpaid = vi.fn()

    render(
      <PaymentRequestTable
        shipments={[makeShipment()]}
        isLoading={false}
        onOpenDetails={onOpenDetails}
        onPayAllUnpaid={onPayAllUnpaid}
      />
    )

    expect(screen.getByText('TXN-100')).toBeInTheDocument()
    expect(screen.getByText('عميل الاختبار')).toBeInTheDocument()
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('button', { name: 'التفاصيل' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'سداد الكل (2)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'التفاصيل' }))
    expect(onOpenDetails).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'سداد الكل (2)' }))
    expect(onPayAllUnpaid).toHaveBeenCalledTimes(1)
  })
})
