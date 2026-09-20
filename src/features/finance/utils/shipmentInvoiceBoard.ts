import { t } from '@/i18n/t'
import type {
  ClientInvoice,
  ShipmentInvoiceBoardCard,
  ShipmentInvoiceBoardOpportunity,
  ShipmentInvoiceBoardReason,
} from '../types/clientInvoice.type'

export type ShipmentInvoiceBoardPhase = 'ready' | 'waiting' | 'issued' | 'partial' | 'paid'

export interface ShipmentInvoiceBoardSummary {
  phase: ShipmentInvoiceBoardPhase
  total: string | number | null
  currency?: string | null
  includes: string[]
  invoice: ClientInvoice | null
  reasons: ShipmentInvoiceBoardReason[]
  canIssue: boolean
  needsClearanceServiceAmount: boolean
  includeClearance: boolean
  includeTransport: boolean
  includeYard: boolean
  transportOrderId: number | null
  yardExitId: number | null
  clearanceContractMinimum: number
  clearanceDefaultAmount: number
  transportContractMinimum: number
  transportDefaultAmount: number
}

function flattenInvoices(card: ShipmentInvoiceBoardCard): ClientInvoice[] {
  return [
    ...(card.invoices?.issued ?? []),
    ...(card.invoices?.partially_paid ?? []),
    ...(card.invoices?.paid ?? []),
    ...(card.invoices?.cancelled ?? []),
  ]
}

function combinedOpportunity(
  list: ShipmentInvoiceBoardOpportunity[] | undefined
): ShipmentInvoiceBoardOpportunity | undefined {
  return list?.find((row) => row.source === 'combined')
}

function includesFromOpportunity(opp?: ShipmentInvoiceBoardOpportunity | null): string[] {
  if (!opp) return [t('فاتورة الشحنة')]
  const parts: string[] = []
  if (opp.needs_clearance_service_amount || opp.source === 'combined') parts.push(t('تخليص'))
  if ((opp.transport_orders_ready ?? 0) > 0) parts.push(t('نقل'))
  if ((opp.yard_exits_count ?? 0) > 0) parts.push(t('ساحة'))
  if ((opp.extra_services_count ?? 0) > 0) parts.push(t('خدمات إضافية'))
  return parts.length > 0 ? parts : [t('فاتورة الشحنة')]
}

function feeReviewFromOpportunity(opp?: ShipmentInvoiceBoardOpportunity | null) {
  const clearanceFloor = Number(opp?.contract_minimum_amount ?? 0) || 0
  const transportFloor = Number(opp?.transport_contract_minimum ?? 0) || 0
  return {
    clearanceContractMinimum: clearanceFloor,
    clearanceDefaultAmount:
      Number(opp?.clearance_default_amount ?? 0) || clearanceFloor,
    transportContractMinimum: transportFloor,
    transportDefaultAmount:
      Number(opp?.transport_default_amount ?? 0) || transportFloor,
  }
}

function baseFromOpportunity(
  opp: ShipmentInvoiceBoardOpportunity | undefined,
  extras: Partial<ShipmentInvoiceBoardSummary>
): ShipmentInvoiceBoardSummary {
  const includeTransport = (opp?.transport_orders_ready ?? 0) > 0
  const includeYard = (opp?.yard_exits_count ?? 0) > 0
  return {
    phase: 'waiting',
    total: null,
    includes: includesFromOpportunity(opp),
    invoice: null,
    reasons: [],
    canIssue: false,
    needsClearanceServiceAmount: opp?.needs_clearance_service_amount !== false,
    includeClearance: true,
    includeTransport,
    includeYard,
    transportOrderId: opp?.transport_order_id ?? null,
    yardExitId: opp?.yard_exit_id ?? null,
    ...feeReviewFromOpportunity(opp),
    ...extras,
  }
}

export function summarizeBoardCard(card: ShipmentInvoiceBoardCard): ShipmentInvoiceBoardSummary {
  const invoices = flattenInvoices(card)
  const active = invoices.find((invoice) => invoice.status && invoice.status !== 'cancelled') ?? null
  const ready = combinedOpportunity(card.ready_to_issue)
  const waiting = combinedOpportunity(card.not_ready_to_issue)
  const opp = ready ?? waiting

  if (active?.status === 'paid') {
    return baseFromOpportunity(opp, {
      phase: 'paid',
      total: active.total ?? opp?.total ?? null,
      currency: active.currency_code,
      invoice: active,
      needsClearanceServiceAmount: false,
    })
  }

  if (active?.status === 'partially_paid') {
    return baseFromOpportunity(opp, {
      phase: 'partial',
      total: active.remaining_amount ?? active.total ?? opp?.total ?? null,
      currency: active.currency_code,
      invoice: active,
      needsClearanceServiceAmount: false,
    })
  }

  if (active?.status === 'issued') {
    return baseFromOpportunity(opp, {
      phase: 'issued',
      total: active.remaining_amount ?? active.total ?? opp?.total ?? null,
      currency: active.currency_code,
      invoice: active,
      needsClearanceServiceAmount: false,
    })
  }

  if (ready && ready.can_issue !== false) {
    return baseFromOpportunity(ready, {
      phase: 'ready',
      total: ready.total ?? null,
      reasons: ready.reasons ?? [],
      canIssue: true,
    })
  }

  return baseFromOpportunity(waiting, {
    phase: 'waiting',
    total: waiting?.total ?? null,
    reasons: waiting?.reasons ?? [],
    canIssue: false,
  })
}

export function boardReasonText(reason: ShipmentInvoiceBoardReason): string {
  if (reason.code === 'shipment_not_issued_to_accounts' || reason.code === 'shipment_not_closed') {
    return t('سلّم الشحنة للحسابات أولاً (جاهزة للحسابات)')
  }
  return reason.message || reason.code
}
