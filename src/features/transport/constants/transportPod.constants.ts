import type { TransportPodDeliveryStatus } from '../types/transportPod.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_POD_PERMISSIONS = {
  show: 'transport-pod.show',
  store: 'transport-pod.store',
  update: 'transport-pod.update',
  generate: 'transport-pod.generate',
  download: 'transport-pod.download',
} as const

export const POD_FILE_LIMITS_LABEL = 'JPEG / PNG / WEBP — حتى 5 ميجابايت'
export const POD_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024
export const POD_ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const
export const POD_ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const


export const TRANSPORT_POD_DELIVERY_STATUS_OPTIONS = [
  { value: 'delivered' as const, label: 'تم التسليم' },
  { value: 'partial' as const, label: 'جزئي' },
  { value: 'rejected' as const, label: 'مرفوض' },
]

export const TRANSPORT_POD_DELIVERY_STATUS_LABELS = Object.fromEntries(
  TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.map((o) => [o.value, o.label])
) as Record<string, string>

export function getPodDeliveryStatusLabel(
  status: string,
  label?: string | null
): string {
  return label ?? TRANSPORT_POD_DELIVERY_STATUS_LABELS[status] ?? status
}

export function getTransportPodDeliveryStatusLabel(
  status: TransportPodDeliveryStatus | string
): string {
  return (
    TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status)
  )
}

export function getTransportPodDeliveryStatusVariant(
  status: TransportPodDeliveryStatus | string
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
