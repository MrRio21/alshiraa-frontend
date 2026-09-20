import { describe, expect, it } from 'vitest'
import {
  contractFloor,
  feeInputIsValid,
  feeIsBelowFloor,
  formatFeeDefault,
  parseFeeAmount,
  splitAmountAcross,
  tripFeesMeetFloor,
  isCompanyPaidShipmentCharge,
  buildReviewInvoicePreview,
  financeTransportContractDefault,
  brokerCommissionAmount,
} from './invoiceFeeReview'

describe('invoiceFeeReview', () => {
  it('defaults a contract amount for the review fields', () => {
    expect(formatFeeDefault('1800.00')).toBe('1800.00')
    expect(formatFeeDefault(0)).toBe('')
    expect(contractFloor('1800.50')).toBe(1800.5)
  })

  it('uses contract as the finance transport default and ignores operational customer_price', () => {
    expect(
      financeTransportContractDefault(
        [{ contract_minimum_price: 900 }, { contract_minimum_price: 900 }],
        100
      )
    ).toBe(1800)
    expect(financeTransportContractDefault([], 2200)).toBe(2200)
    expect(financeTransportContractDefault([{ contract_minimum_price: null }], null)).toBe(0)
  })

  it('blocks amounts below the contract floor and allows equal or higher', () => {
    expect(feeIsBelowFloor('1799.99', 1800)).toBe(true)
    expect(feeIsBelowFloor('1800', 1800)).toBe(false)
    expect(feeIsBelowFloor('1900', 1800)).toBe(false)
    expect(feeInputIsValid('1800', 1800, true)).toBe(true)
    expect(feeInputIsValid('1700', 1800, true)).toBe(false)
    expect(feeInputIsValid('', 0, true)).toBe(false)
    expect(parseFeeAmount('2,500.00')).toBe(2500)
  })

  it('splits a contract total across trips and checks the combined floor', () => {
    expect(splitAmountAcross(1800, 2)).toEqual([900, 900])
    expect(splitAmountAcross(1000, 3)).toEqual([333.33, 333.33, 333.34])
    expect(tripFeesMeetFloor(['900', '900'], 1800)).toBe(true)
    expect(tripFeesMeetFloor(['800', '900'], 1800)).toBe(false)
  })

  it('includes other shipment fees only when the company paid them', () => {
    expect(
      isCompanyPaidShipmentCharge({
        payment_responsibility: 'company',
        payment_status: 'paid',
        is_rebillable: true,
        amount: 250,
      })
    ).toBe(true)
    expect(
      isCompanyPaidShipmentCharge({
        payment_responsibility: 'client',
        payment_status: 'paid',
        is_rebillable: true,
        amount: 250,
      })
    ).toBe(false)
    expect(
      isCompanyPaidShipmentCharge({
        payment_responsibility: 'company',
        payment_status: 'pending',
        is_rebillable: true,
        amount: 250,
      })
    ).toBe(false)
  })

  it('builds an invoice form preview with VAT on services only', () => {
    const preview = buildReviewInvoicePreview({
      includeClearance: true,
      clearanceAmount: 2000,
      trips: [{ id: 1, tripNumber: 'T-1', amount: 1800 }],
      extraServices: [{ id: 9, name: 'فحص', amount: 100 }],
      reimbursements: [{ id: 4, name: 'رسوم ميناء', amount: 300 }],
      taxRate: 15,
      appliesVat: true,
    })
    expect(preview.subtotalService).toBe(3900)
    expect(preview.subtotalReimbursement).toBe(300)
    expect(preview.taxAmount).toBe(585)
    expect(preview.total).toBe(4785)
    expect(preview.lines.some((line) => line.kind === 'reimbursement' && line.tax === 0)).toBe(true)
  })

  it('computes broker commission from service amounts only', () => {
    expect(brokerCommissionAmount(1500, 10)).toBe(150)
    expect(brokerCommissionAmount(1500, 0)).toBe(0)
    expect(brokerCommissionAmount(0, 10)).toBe(0)
  })
})
