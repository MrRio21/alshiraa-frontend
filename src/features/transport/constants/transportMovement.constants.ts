import type {
  TransportMovementDestinationType,
  TransportMovementExecutionInput,
  TransportTripStatus,
} from '../types/transportTrip.type'
import { t } from '@/i18n/t'

export const MOVEMENT_EXECUTION_OPTIONS: {
  value: TransportMovementExecutionInput
  label: string
}[] = [
  { value: 'internal', label: 'نقل داخلي' },
  { value: 'external', label: 'ناقل خارجي' },
]

export const MOVEMENT_DESTINATION_OPTIONS: {
  value: TransportMovementDestinationType
  label: string
}[] = [
  { value: 'customer', label: 'تسليم العميل' },
  { value: 'company_yard', label: 'ساحة الشركة' },
  { value: 'external_yard', label: 'ساحة خارجية' },
  { value: 'empty_return', label: 'تسليم الفارغ' },
]

export const MOVEMENT_YARD_KIND_OPTIONS: {
  value: Exclude<TransportMovementDestinationType, 'customer' | 'empty_return'>
  label: string
}[] = [
  { value: 'company_yard', label: 'ساحة الشركة' },
  { value: 'external_yard', label: 'ساحة خارجية' },
]

export const LEGACY_RENTED_LABEL = 'نقل مستأجر — سجل سابق'
export const CARRIER_SUPPLIER_REQUIRED_MESSAGE =
  'شركة النقل غير مكتملة الإعداد. يرجى ربطها بمورد قبل استخدامها.'
export const CARRIER_EDIT_ACTION_LABEL = 'تعديل شركة النقل'
export const CONTAINER_DISPATCH_PRICE_ACTION = 'تحديد السعر'
export const CONTAINER_DISPATCH_PLANNING_ACTION = 'استكمال البيانات'
export const CONTAINER_DISPATCH_ACTION = 'تجهيز النقل'
export const CONTAINER_NEXT_MOVEMENT_ACTION = 'متابعة النقل'

export function getMovementExecutionLabel(
  value?: string | null,
  options?: { legacyRented?: boolean }
): string {
  if (!value) return '—'
  if (value === 'rented' || options?.legacyRented) return t(LEGACY_RENTED_LABEL)
  if (value === 'internal' || value === 'company') return t('نقل داخلي')
  if (value === 'external' || value === 'external_carrier') return t('ناقل خارجي')
  return t(MOVEMENT_EXECUTION_OPTIONS.find((option) => option.value === value)?.label ?? value)
}

export function getMovementDestinationLabel(value?: string | null): string {
  if (!value) return '—'
  return t(
    MOVEMENT_DESTINATION_OPTIONS.find((option) => option.value === value)?.label ?? value
  )
}

export function getYardArrivalActionLabel(): string {
  return t('تأكيد الوصول للساحة')
}

export function getCustomerArrivalActionLabel(): string {
  return t('تأكيد الوصول للعميل')
}

export function getMovementTransitionActionLabel(
  nextStatus: TransportTripStatus | string,
  destinationType?: string | null
): string {
  if (nextStatus === 'at_yard') return getYardArrivalActionLabel()
  if (nextStatus === 'delivered') return getCustomerArrivalActionLabel()
  if (nextStatus === 'heading_to_pickup') return t('بدء التوجه للاستلام')
  if (nextStatus === 'in_transit') return t('تأكيد أن الشحنة في الطريق')
  if (nextStatus === 'completed') {
    if (destinationType === 'empty_return') return t('تأكيد تسليم الفارغ')
    return destinationType === 'company_yard' || destinationType === 'external_yard'
      ? t('إكمال حركة الساحة')
      : t('إكمال النقل')
  }
  return String(nextStatus)
}
