export function parseFeeAmount(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (trimmed === '') return null
  const n = Number(trimmed)
  if (!Number.isFinite(n)) return null
  return Math.round(n * 100) / 100
}

export function formatFeeDefault(value: number | string | null | undefined): string {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return ''
  return n.toFixed(2)
}

export function contractFloor(value: number | string | null | undefined): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(n * 100) / 100
}

/** Invoice transport default is the contract floor only — never operational customer_price. */
export function financeTransportContractDefault(
  containers: Array<{ contract_minimum_price?: number | string | null }>,
  orderContractMinimum?: number | string | null
): number {
  const fromContainers = containers.reduce(
    (sum, row) => sum + contractFloor(row.contract_minimum_price),
    0
  )
  if (fromContainers > 0) return fromContainers
  return contractFloor(orderContractMinimum)
}

export function feeIsBelowFloor(raw: string, floor: number): boolean {
  if (!(floor > 0)) return false
  const n = parseFeeAmount(raw)
  if (n == null) return true
  return n < floor
}

export function feeInputIsValid(raw: string, floor: number, required: boolean): boolean {
  if (!required) return true
  const n = parseFeeAmount(raw)
  if (n == null || n <= 0) return false
  if (floor > 0 && n < floor) return false
  return true
}

export function splitAmountAcross(total: number, count: number): number[] {
  if (count <= 0) return []
  if (!(total > 0)) return Array.from({ length: count }, () => 0)
  const cents = Math.round(total * 100)
  const base = Math.floor(cents / count)
  const remainder = cents - base * count
  return Array.from({ length: count }, (_, index) => (base + (index === count - 1 ? remainder : 0)) / 100)
}

export function tripFeesMeetFloor(rawAmounts: string[], floor: number): boolean {
  const amounts = rawAmounts.map(parseFeeAmount)
  if (amounts.some((n) => n == null || n <= 0)) return false
  if (!(floor > 0)) return true
  const sum = amounts.reduce<number>((total, n) => total + (n ?? 0), 0)
  return sum + 1e-9 >= floor
}

export function isCompanyPaidShipmentCharge(charge: {
  payment_responsibility?: string | number | null
  payment_status?: string | null
  is_rebillable?: boolean | null
  amount?: string | number | null
}): boolean {
  const responsibility = charge.payment_responsibility
  const isCompany =
    responsibility === 'company' || responsibility === 0 || responsibility === '0'
  if (!isCompany) return false
  if (charge.is_rebillable === false) return false
  if (charge.payment_status !== 'paid') return false
  return contractFloor(charge.amount) > 0
}

export function roundInvoiceMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/** Broker commission is a percentage of billed service amounts (ex VAT / reimbursements). */
export function brokerCommissionAmount(
  serviceTotal: number,
  percentage: number | string | null | undefined
): number {
  const rate = Number(percentage)
  if (!(serviceTotal > 0) || !Number.isFinite(rate) || rate <= 0) return 0
  return roundInvoiceMoney((serviceTotal * rate) / 100)
}

export function invoiceAppliesVat(invoiceType: number | string | null | undefined): boolean {
  return Number(invoiceType) !== 2
}

export interface ReviewInvoicePreviewLine {
  key: string
  name: string
  kind: 'service' | 'reimbursement'
  amount: number
  tax: number
}

export interface ReviewInvoicePreview {
  lines: ReviewInvoicePreviewLine[]
  subtotalService: number
  subtotalReimbursement: number
  taxAmount: number
  total: number
  taxRate: number
}

export function buildReviewInvoicePreview(input: {
  includeClearance: boolean
  clearanceAmount: number
  trips: Array<{ id: number; tripNumber: string; amount: number }>
  extraServices: Array<{ id: number; name: string; amount: number }>
  reimbursements: Array<{ id: number; name: string; amount: number }>
  taxRate: number
  appliesVat: boolean
}): ReviewInvoicePreview {
  const rate = input.appliesVat && input.taxRate > 0 ? input.taxRate : 0
  const serviceTax = (amount: number) =>
    rate > 0 && amount > 0 ? roundInvoiceMoney((amount * rate) / 100) : 0

  const lines: ReviewInvoicePreviewLine[] = []
  if (input.includeClearance && input.clearanceAmount > 0) {
    lines.push({
      key: 'clearance',
      name: 'رسوم التخليص',
      kind: 'service',
      amount: roundInvoiceMoney(input.clearanceAmount),
      tax: serviceTax(input.clearanceAmount),
    })
  }
  for (const trip of input.trips) {
    if (!(trip.amount > 0)) continue
    lines.push({
      key: `trip-${trip.id}`,
      name: `خدمة نقل الرحلة ${trip.tripNumber}`,
      kind: 'service',
      amount: roundInvoiceMoney(trip.amount),
      tax: serviceTax(trip.amount),
    })
  }
  for (const extra of input.extraServices) {
    if (!(extra.amount > 0)) continue
    lines.push({
      key: `extra-${extra.id}`,
      name: extra.name,
      kind: 'service',
      amount: roundInvoiceMoney(extra.amount),
      tax: serviceTax(extra.amount),
    })
  }
  for (const row of input.reimbursements) {
    if (!(row.amount > 0)) continue
    lines.push({
      key: `charge-${row.id}`,
      name: row.name,
      kind: 'reimbursement',
      amount: roundInvoiceMoney(row.amount),
      tax: 0,
    })
  }

  const subtotalService = roundInvoiceMoney(
    lines.filter((line) => line.kind === 'service').reduce((sum, line) => sum + line.amount, 0)
  )
  const subtotalReimbursement = roundInvoiceMoney(
    lines.filter((line) => line.kind === 'reimbursement').reduce((sum, line) => sum + line.amount, 0)
  )
  const taxAmount = roundInvoiceMoney(lines.reduce((sum, line) => sum + line.tax, 0))
  return {
    lines,
    subtotalService,
    subtotalReimbursement,
    taxAmount,
    total: roundInvoiceMoney(subtotalService + subtotalReimbursement + taxAmount),
    taxRate: rate,
  }
}
