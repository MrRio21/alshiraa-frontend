import type {
  TransportPodDeliveryStatus,
  TransportPodRecordStatus,
} from '../types/transportPod.type'
import { t } from '@/i18n/t'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

/**
 * Existing Backend permissions only.
 * Finalize and evidence upload/remove reuse `transport-pod.update`
 * — there is no `transport-pod.finalize` (or evidence) permission.
 */
export const TRANSPORT_POD_PERMISSIONS = {
  show: 'transport-pod.show',
  store: 'transport-pod.store',
  update: 'transport-pod.update',
  generate: 'transport-pod.generate',
  download: 'transport-pod.download',
  sendToDriver: 'transport-pod.send-to-driver',
} as const

/** Signature / stamp image limits (legacy evidence). */
export const POD_FILE_LIMITS_LABEL = 'JPEG / PNG / WEBP — حتى 5 ميجابايت'
export const POD_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024
export const POD_ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const
export const POD_ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** Signed POD scan/photo — matches Backend `transport.pod.signed_*`. */
export const POD_SIGNED_FILE_LIMITS_LABEL = 'PDF / JPG / JPEG / PNG / WEBP — حتى 10 ميجابايت'
export const POD_SIGNED_MAX_BYTES = 10 * 1024 * 1024
export const POD_SIGNED_ALLOWED_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
] as const
export const POD_SIGNED_ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

export const TRANSPORT_POD_RECORD_STATUS_OPTIONS = [
  { value: 'draft' as const, label: 'مسودة' },
  { value: 'finalized' as const, label: 'معتمد' },
]

export const TRANSPORT_POD_DELIVERY_STATUS_OPTIONS = [
  { value: 'delivered' as const, label: 'تم التسليم بالكامل' },
  { value: 'partial' as const, label: 'تسليم جزئي' },
  { value: 'rejected' as const, label: 'مرفوض' },
]

export function normalizePodDeliveryStatus(
  status?: string | null
): TransportPodDeliveryStatus {
  const raw = status?.trim()
  if (raw === 'delivered' || raw === 'partial' || raw === 'rejected') return raw
  if (!raw) return 'delivered'
  const match = TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.find(
    (option) => option.label === raw || t(option.label) === raw
  )
  return match?.value ?? 'delivered'
}

export function getTransportPodRecordStatusLabel(
  status?: TransportPodRecordStatus | string | null
): string {
  if (!status || status === 'none') return t('لا يوجد إثبات تسليم')
  return (
    t(TRANSPORT_POD_RECORD_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status))
  )
}

export function getTransportPodRecordStatusVariant(
  status?: TransportPodRecordStatus | string | null
): BadgeVariant {
  switch (status) {
    case 'draft':
      return 'warning'
    case 'finalized':
      return 'success'
    default:
      return 'neutral'
  }
}

export function getPodDeliveryStatusLabel(
  status?: string | null,
  label?: string | null
): string {
  if (label) return t(label)
  if (!status) return '—'
  return t(TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status)
}

export function getTransportPodDeliveryStatusLabel(
  status?: TransportPodDeliveryStatus | string | null
): string {
  return getPodDeliveryStatusLabel(status)
}

export function getTransportPodDeliveryStatusVariant(
  status?: TransportPodDeliveryStatus | string | null
): BadgeVariant {
  switch (status) {
    case 'delivered':
      return 'success'
    case 'partial':
      return 'warning'
    case 'rejected':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function getPodPdfStatusLabel(pdfReady: boolean, pdfGenerated: boolean): string {
  if (pdfReady) return t('جاهز للطباعة')
  if (pdfGenerated) return t('جاهز للطباعة')
  return t('جاهز للطباعة')
}
