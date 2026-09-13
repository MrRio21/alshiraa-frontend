import type {
  ClearanceReadyToIssueItem,
  ClearanceReadyToIssueLine,
} from '../types/clientInvoice.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export function formatFinancePartyName(
  party?: {
    name_ar?: string | null
    name?: string | null
    name_en?: string | null
    code?: string | null
  } | null
): string {
  return (
    party?.name_ar?.trim() ||
    party?.name?.trim() ||
    party?.name_en?.trim() ||
    party?.code?.trim() ||
    '—'
  )
}

export function formatInvoiceMoney(
  amount: string | number | null | undefined,
  currencyCode?: string | null
): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = typeof amount === 'number' ? amount : Number.parseFloat(String(amount))
  if (Number.isNaN(numeric)) return '—'
  const formatted = numeric.toLocaleString(getDateLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return currencyCode ? `${formatted} ${currencyCode}` : formatted
}

export function formatInvoiceDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(getDateLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const PRICING_SOURCE_LABELS: Record<string, string> = {
  charge: 'من رسم التخليص',
  contract_snapshot: 'من العقد (لقطة)',
  contract_live: 'من العقد (حي)',
  manual: 'يدوي',
  none: 'غير محدد',
}

export function clearancePricingSourceLabel(source?: string | null): string {
  if (!source) return '—'
  return t(PRICING_SOURCE_LABELS[source]) ?? source
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function moneyString(value: number): string {
  return roundMoney(value).toFixed(2)
}

/**
 * Rebuild ready-to-issue draft totals/lines when the user edits clearance service fee.
 * Reimbursement lines stay as returned by the API; service fee + its VAT are recalculated.
 */
export function applyClearanceServiceOverride(
  draft: ClearanceReadyToIssueItem,
  serviceAmountRaw: string
): ClearanceReadyToIssueItem {
  const trimmed = serviceAmountRaw.trim()
  if (trimmed === '') return draft

  const serviceAmount = Number(trimmed)
  if (!Number.isFinite(serviceAmount) || serviceAmount < 0) return draft

  const taxRate = Number(draft.tax_rate) || 0
  const reimbursementLines = draft.reimbursement_lines ?? []
  const existingService = draft.service_lines?.[0]
  const serviceTaxable = existingService?.is_taxable !== false && taxRate > 0
  const serviceTax = serviceTaxable ? roundMoney((serviceAmount * taxRate) / 100) : 0

  const serviceLine: ClearanceReadyToIssueLine = {
    line_type: 'service',
    shipment_charge_id: existingService?.shipment_charge_id ?? null,
    charge_type_id: existingService?.charge_type_id ?? null,
    name_ar: existingService?.name_ar ?? t('رسوم التخليص'),
    name_en: existingService?.name_en ?? 'Clearance Fee',
    amount: moneyString(serviceAmount),
    is_taxable: serviceTaxable,
    tax_rate: moneyString(taxRate),
    tax_amount: moneyString(serviceTax),
  }

  let reimbTotal = 0
  let reimbTax = 0
  for (const line of reimbursementLines) {
    reimbTotal += Number(line.amount) || 0
    reimbTax += Number(line.tax_amount) || 0
  }
  reimbTotal = roundMoney(reimbTotal)
  reimbTax = roundMoney(reimbTax)

  const taxAmount = roundMoney(serviceTax + reimbTax)
  const subtotal = roundMoney(serviceAmount + reimbTotal)
  const total = roundMoney(subtotal + taxAmount)

  const baseResolved = Number(draft.pricing?.resolved_service_amount ?? draft.subtotal_service) || 0
  const changed = roundMoney(serviceAmount) !== roundMoney(baseResolved)

  return {
    ...draft,
    pricing: {
      ...draft.pricing,
      manual_amount: moneyString(serviceAmount),
      resolved_service_amount: moneyString(serviceAmount),
      resolved_source: changed ? 'manual' : draft.pricing?.resolved_source,
    },
    service_lines: serviceAmount > 0 ? [serviceLine] : [],
    reimbursement_lines: reimbursementLines,
    lines: [...(serviceAmount > 0 ? [serviceLine] : []), ...reimbursementLines],
    subtotal_service: moneyString(serviceAmount),
    subtotal_reimbursement: moneyString(reimbTotal),
    subtotal: moneyString(subtotal),
    tax_amount: moneyString(taxAmount),
    total: moneyString(total),
  }
}
