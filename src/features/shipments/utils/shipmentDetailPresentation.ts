import axios from 'axios'
import { getErrorMessage } from '@/lib/axios'
import { STAGE_LABELS } from './shipmentLabels'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'

/** Presentation-only department labels. Not used for authorization. */
export const RESPONSIBLE_DEPARTMENT_LABELS: Partial<Record<ShipmentStage, string>> = {
  operation: 'العمليات',
  entry: 'الإدخال',
  follow_up: 'خدمة العملاء',
  transport: 'النقل',
  yard: 'الساحة',
  closure: 'الحسابات',
}

export const WORKFLOW_STRIP_STEPS: { stage: ShipmentStage; label: string }[] = [
  { stage: 'operation', label: 'العمليات' },
  { stage: 'entry', label: 'الإدخال' },
  { stage: 'follow_up', label: 'خدمة العملاء' },
  { stage: 'transport', label: 'النقل' },
]

const STRIP_STAGE_SET = new Set<ShipmentStage>(
  WORKFLOW_STRIP_STEPS.map((step) => step.stage)
)

const LATER_STAGES: ShipmentStage[] = ['yard', 'closure', 'closed', 'settled']

export function getResponsibleDepartmentLabel(stage: ShipmentStage | null | undefined): string {
  if (!stage) return '—'
  return t(RESPONSIBLE_DEPARTMENT_LABELS[stage]) ?? t(STAGE_LABELS[stage]) ?? stage
}

/** Detail-page stage label. List pages keep STAGE_LABELS unchanged. */
export function getDetailStageLabel(stage: ShipmentStage | null | undefined): string {
  if (!stage) return '—'
  return t(RESPONSIBLE_DEPARTMENT_LABELS[stage]) ?? t(STAGE_LABELS[stage]) ?? stage
}

export function isBeyondTransportStrip(stage: ShipmentStage | null | undefined): boolean {
  return stage != null && LATER_STAGES.includes(stage)
}

export function isWorkflowStripStage(stage: ShipmentStage | null | undefined): boolean {
  return stage != null && STRIP_STAGE_SET.has(stage)
}

export type StripStepState = 'completed' | 'current' | 'upcoming'

export function getStripStepState(
  stepStage: ShipmentStage,
  currentStage: ShipmentStage
): StripStepState {
  if (isBeyondTransportStrip(currentStage)) return 'completed'
  if (currentStage === 'cancelled') {
    const currentIndex = WORKFLOW_STRIP_STEPS.findIndex((s) => s.stage === currentStage)
    const stepIndex = WORKFLOW_STRIP_STEPS.findIndex((s) => s.stage === stepStage)
    if (currentIndex === -1) return 'upcoming'
    if (stepIndex < currentIndex) return 'completed'
    if (stepIndex === currentIndex) return 'current'
    return 'upcoming'
  }
  const currentIndex = WORKFLOW_STRIP_STEPS.findIndex((s) => s.stage === currentStage)
  const stepIndex = WORKFLOW_STRIP_STEPS.findIndex((s) => s.stage === stepStage)
  if (currentIndex === -1) return 'upcoming'
  if (stepIndex < currentIndex) return 'completed'
  if (stepIndex === currentIndex) return 'current'
  return 'upcoming'
}

export function getNextActionSummary(shipment: Pick<Shipment, 'current_stage'>): string {
  switch (shipment.current_stage) {
    case 'operation':
      return t('إكمال بيانات التشغيل والتحويل إلى الإدخال')
    case 'entry':
      return t('الشحنة لدى قسم الإدخال')
    case 'follow_up':
      return t('الشحنة لدى خدمة العملاء')
    case 'transport':
      return t('الشحنة لدى قسم النقل')
    case 'yard':
      return t('الشحنة في مرحلة الساحة')
    case 'closure':
      return t('الشحنة لدى الحسابات — أصدر الفاتورة ثم أغلق الشحنة')
    case 'closed':
      return t('الشحنة مغلقة')
    case 'settled':
      return t('تم تحصيل كل فواتير الشحنة')
    case 'cancelled':
      return t('الشحنة ملغاة')
    default:
      return getDetailStageLabel(shipment.current_stage)
  }
}

export function getStageOwnershipMessage(stage: ShipmentStage): string {
  switch (stage) {
    case 'entry':
      return t('الشحنة حالياً لدى قسم الإدخال .')
    case 'follow_up':
      return t('الشحنة حالياً لدى خدمة العملاء. لا تُعرض إجراءات التشغيل في هذه المرحلة.')
    case 'transport':
      return t('الشحنة حالياً لدى قسم النقل. جاهزية النقل تُعرض في تبويبها دون إنشاء أمر نقل تلقائي.')
    case 'yard':
      return t('الشحنة في مرحلة الساحة. لا تُعرض إجراءات التشغيل.')
    case 'closure':
      return t('الشحنة لدى الحسابات. الفوترة ثم الإغلاق من صلاحية الحسابات.')
    case 'closed':
      return t('الشحنة مغلقة. البيانات للعرض فقط.')
    case 'settled':
      return t('الشحنة مسوّاة بعد تحصيل الفواتير. البيانات للعرض فقط.')
    case 'cancelled':
      return t('الشحنة ملغاة. البيانات للعرض فقط.')
    default:
      return `المرحلة الحالية: ${getDetailStageLabel(stage)}`
  }
}

export function hasBlNumber(shipment: Pick<Shipment, 'bl_number'>): boolean {
  return Boolean(shipment.bl_number?.trim())
}

export function userFacingError(error: unknown, fallback: string): string {
  const message = getErrorMessage(error, fallback)
  if (/SQLSTATE|SQL:|Illuminate\\|Exception\b|stack trace|PDOException/i.test(message)) {
    return fallback
  }
  return message
}

export function isHttpStatus(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status
}

export function entityName(
  entity: { name_ar?: string | null; name_en?: string | null; name?: string | null } | null | undefined,
  id: number | null | undefined
): string {
  const name = localizedName(entity)
  if (name !== '—') return name
  if (id) return `#${id}`
  return '—'
}
