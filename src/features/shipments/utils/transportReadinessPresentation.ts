import type { TransportReadiness } from '../types/clearanceWorkflow.type'
import type { ShipmentStage } from '../types/shipment.type'
import {
  getRequirementLabel,
  normalizeReadinessItems,
  REQUIREMENT_CODE_LABELS,
} from './clearanceWorkflowLabels'
import { readinessCodeLabel } from './followUpLabels'
import {
  normalizePaymentResponsibility,
} from './paymentResponsibility'

import { TRANSPORT_NOT_REQUIRED_LABEL_AR } from './shipmentTransportRequirement'
import { t } from '@/i18n/t'

export type TransportFixTab = 'clearance' | 'charges' | 'containers-docs'

export interface TransportReadinessCheckItem {
  code: string
  label: string
  met: boolean
  fixTab: TransportFixTab
}

export type TransportReadyTone = 'ready' | 'pending' | 'active' | 'done'

const SKIP_DETAIL_KEYS = new Set([
  'category',
  'required_charge_codes',
  'missing_charge_codes',
  'unpaid_charge_codes',
  'charges',
])

const CHARGE_CODES = [
  'customs_duty',
  'delivery_order_fee',
  'labor_charges',
  'port_fee',
  'sal_fee',
  'bulk_depot_fee',
  'cutting_fee',
] as const

/** Stage-aware status for the open shipment (API ready flag + current_stage). */
export function shipmentTransportStatusPresentation(options: {
  stage: ShipmentStage | null | undefined
  ready: boolean
  transportNotRequired?: boolean
}): { label: string; tone: TransportReadyTone; hint: string } {
  if (options.transportNotRequired) {
    return {
      label: t(TRANSPORT_NOT_REQUIRED_LABEL_AR),
      tone: 'done',
      hint: 'Clearance Only — Transport Not Required',
    }
  }
  const stage = options.stage
  if (stage === 'transport') {
    return {
      label: t('في النقل'),
      tone: 'active',
      hint: t('الشحنة محوّلة للنقل — تابع حالة الأمر والرحلات أدناه'),
    }
  }
  if (stage === 'yard' || stage === 'closure' || stage === 'closed' || stage === 'settled') {
    return {
      label: t('انتهى النقل'),
      tone: 'done',
      hint: t('مرحلة النقل اكتملت لهذه الشحنة'),
    }
  }
  if (stage === 'cancelled') {
    return {
      label: t('ملغاة'),
      tone: 'pending',
      hint: t('الشحنة ملغاة — جاهزية النقل للمرجع فقط'),
    }
  }
  if (options.ready) {
    return {
      label: t('جاهزة للتحويل'),
      tone: 'ready',
      hint: t('تقييم Backend اكتمل — يمكن التحويل إلى النقل يدوياً'),
    }
  }
  return {
    label: t('غير جاهزة'),
    tone: 'pending',
    hint: t('أكمل المتطلبات الناقصة المرتبطة بهذه الشحنة'),
  }
}

export function isShipmentTransportReady(data: TransportReadiness | undefined): boolean {
  return Boolean(data?.ready ?? data?.is_ready_for_transport)
}

export function isTransportOperationalStage(stage: ShipmentStage | null | undefined): boolean {
  return (
    stage === 'transport' ||
    stage === 'yard' ||
    stage === 'closure' ||
    stage === 'closed' ||
    stage === 'settled'
  )
}

function fixTabForCode(code: string, message = ''): TransportFixTab {
  const key = `${code} ${message}`.toLowerCase()
  if (
    key.includes('charge') ||
    key.includes('fee') ||
    key.includes('paid') ||
    CHARGE_CODES.some((c) => key.includes(c))
  ) {
    return 'charges'
  }
  if (
    key.includes('document') ||
    key.includes(t('مستند')) ||
    key.includes('container')
  ) {
    return 'containers-docs'
  }
  return 'clearance'
}

function employeeLabel(code: string, message: string, met: boolean): string {
  const mapped = t(REQUIREMENT_CODE_LABELS[code]) ?? readinessCodeLabel(code, message)
  if (mapped && mapped !== code) return mapped
  if (message && !/[A-Za-z_]{4,}/.test(message)) return message
  return met ? getRequirementLabel(code) : getRequirementLabel(code)
}

function isUnpaidCharge(code: string, message = ''): boolean {
  const haystack = `${code} ${message}`.toLowerCase()
  return haystack.includes('not_paid') || haystack.includes('not paid') || haystack.includes('unpaid')
}

/**
 * Checklist for THIS shipment from GET /shipments/{id}/transport-readiness.
 * Filters client-responsibility unpaid noise using shipment.payment_responsibility.
 */
export function buildTransportReadinessChecklist(
  data: TransportReadiness | undefined,
  paymentResponsibility?: string | null
): TransportReadinessCheckItem[] {
  if (!data) return []

  const responsibility = normalizePaymentResponsibility(paymentResponsibility)
  const items: TransportReadinessCheckItem[] = []
  const seen = new Set<string>()

  const push = (code: string, message: string, met: boolean) => {
    if (met && (code === 'STAGE_FOLLOW_UP' || code === 'stage_follow_up')) return
    if (
      !met &&
      responsibility === 'client' &&
      (code === 'REQUIRED_CHARGE_NOT_PAID' || isUnpaidCharge(code, message))
    ) {
      return
    }
    const label = employeeLabel(code, message, met)
    const key = `${label}:${met ? 1 : 0}`
    if (seen.has(key)) return
    seen.add(key)
    items.push({
      code,
      label,
      met,
      fixTab: fixTabForCode(code, message),
    })
  }

  for (const item of normalizeReadinessItems(data.missing_requirements)) {
    push(item.code, item.message || getRequirementLabel(item.code), false)
  }

  for (const item of normalizeReadinessItems(data.met_requirements)) {
    push(item.code, item.message || getRequirementLabel(item.code), true)
  }

  const details = data.details
  if (details) {
    for (const [key, value] of Object.entries(details)) {
      if (SKIP_DETAIL_KEYS.has(key) || typeof value !== 'boolean') continue
      if (key === 'stage_follow_up' && value) continue
      push(key, t(REQUIREMENT_CODE_LABELS[key]) ?? key, value)
    }
  }

  return items.sort((a, b) => Number(a.met) - Number(b.met))
}

export function transportReadinessCategoryLabel(data: TransportReadiness | undefined): string {
  const category = data?.details?.category
  if (typeof category !== 'string' || !category.trim()) return '—'
  return category
}

export function toneBadgeClass(tone: TransportReadyTone): string {
  switch (tone) {
    case 'ready':
      return 'bg-emerald-50 text-emerald-800 ring-emerald-600/15'
    case 'active':
      return 'bg-sky-50 text-sky-900 ring-sky-600/15'
    case 'done':
      return 'bg-slate-100 text-slate-700 ring-slate-500/15'
    default:
      return 'bg-amber-50 text-amber-900 ring-amber-600/15'
  }
}
