import { describe, expect, it } from 'vitest'
import { summarizeBoardCard } from '../utils/shipmentInvoiceBoard'
import type { ShipmentInvoiceBoardCard } from '../types/clientInvoice.type'

function emptyCard(overrides: Partial<ShipmentInvoiceBoardCard> = {}): ShipmentInvoiceBoardCard {
  return {
    shipment_id: 80,
    transaction_number: 'CLC8001',
    client: { id: 1, name_ar: 'شركة التجارة المتحدة' },
    ready_to_issue: [],
    not_ready_to_issue: [],
    invoices: { issued: [], partially_paid: [], paid: [], cancelled: [] },
    ...overrides,
  }
}

describe('summarizeBoardCard', () => {
  it('treats a combined opportunity as one ready invoice row', () => {
    const summary = summarizeBoardCard(
      emptyCard({
        ready_to_issue: [
          {
            source: 'combined',
            can_issue: true,
            total: '1500.00',
            needs_clearance_service_amount: true,
            contract_minimum_amount: '2000.00',
            clearance_default_amount: '2000.00',
            transport_contract_minimum: '1800.00',
            transport_default_amount: '1800.00',
            transport_orders_ready: 1,
            yard_exits_count: 0,
            extra_services_count: 0,
          },
        ],
      })
    )

    expect(summary.phase).toBe('ready')
    expect(summary.canIssue).toBe(true)
    expect(summary.total).toBe('1500.00')
    expect(summary.includes).toContain('تخليص')
    expect(summary.includes).toContain('نقل')
    expect(summary.clearanceDefaultAmount).toBe(2000)
    expect(summary.transportContractMinimum).toBe(1800)
  })

  it('shows why a shipment is waiting instead of nested lines', () => {
    const summary = summarizeBoardCard(
      emptyCard({
        not_ready_to_issue: [
          {
            source: 'combined',
            can_issue: false,
            total: '0.00',
            reasons: [{ code: 'shipment_not_issued_to_accounts', message: 'يجب تسليم الشحنة للحسابات' }],
          },
        ],
      })
    )

    expect(summary.phase).toBe('waiting')
    expect(summary.canIssue).toBe(false)
    expect(summary.reasons[0]?.code).toBe('shipment_not_issued_to_accounts')
  })

  it('uses the issued invoice as the single row after issue', () => {
    const summary = summarizeBoardCard(
      emptyCard({
        invoices: {
          issued: [
            {
              id: 9,
              invoice_number: 'INV-1',
              status: 'issued',
              total: '1500.00',
              currency_code: 'SAR',
              created_at: '',
              updated_at: '',
            },
          ],
          partially_paid: [],
          paid: [],
          cancelled: [],
        },
      })
    )

    expect(summary.phase).toBe('issued')
    expect(summary.invoice?.invoice_number).toBe('INV-1')
    expect(summary.canIssue).toBe(false)
  })
})
