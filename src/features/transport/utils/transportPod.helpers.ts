import axios from 'axios'
import type { ApiEnvelope } from '@/types/global.type'
import { getErrorMessage } from '@/lib/axios'
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../utils/transportOrder.helpers'
import type { TransportPod, TransportPodDeliveryStatus } from '../types/transportPod.type'
import type { TransportPodFormValues } from '../schemas/transportPod.schema'

export function isPodLocked(pod: Pick<TransportPod, 'editable' | 'pdf_generated'>): boolean {
  return !pod.editable || pod.pdf_generated
}

export function podToFormDefaults(pod: TransportPod): TransportPodFormValues {
  return {
    receiver_name: pod.receiver_name,
    receiver_phone: pod.receiver_phone ?? null,
    receiver_job_title: pod.receiver_job_title ?? null,
    delivered_at: pod.delivered_at ? toDatetimeLocalValue(pod.delivered_at) : null,
    delivery_status: pod.delivery_status as TransportPodDeliveryStatus,
    delivered_quantity:
      pod.delivered_quantity != null ? Number(pod.delivered_quantity) : null,
    shortage_quantity: pod.shortage_quantity != null ? Number(pod.shortage_quantity) : null,
    notes: pod.notes ?? null,
  }
}

export function podFormToPayload(values: TransportPodFormValues) {
  return {
    receiver_name: values.receiver_name,
    receiver_phone: values.receiver_phone,
    receiver_job_title: values.receiver_job_title,
    delivered_at: values.delivered_at ? fromDatetimeLocalValue(values.delivered_at) : null,
    delivery_status: values.delivery_status,
    delivered_quantity: values.delivered_quantity,
    shortage_quantity: values.shortage_quantity,
    notes: values.notes,
  }
}

export function createPodFormDefaults(actualDeliveryAt?: string | null): TransportPodFormValues {
  return {
    receiver_name: '',
    receiver_phone: null,
    receiver_job_title: null,
    delivered_at: actualDeliveryAt ? toDatetimeLocalValue(actualDeliveryAt) : null,
    delivery_status: 'delivered',
    delivered_quantity: null,
    shortage_quantity: null,
    notes: null,
  }
}

export function getPodDeliveryStatusLabel(
  status: TransportPodDeliveryStatus | string,
  label?: string | null
): string {
  if (label) return label
  const map: Record<string, string> = {
    delivered: 'تم التسليم',
    partial: 'جزئي',
    rejected: 'مرفوض',
  }
  return map[status] ?? String(status)
}

export function parseContentDispositionFilename(disposition?: string): string | null {
  if (!disposition) return null
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return utf8Match[1]
    }
  }
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition)
  return plainMatch?.[1] ?? null
}

export function buildPodPdfFallbackFilename(podNumber?: string | null): string {
  return `pod-${podNumber ?? 'document'}.pdf`
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function shouldRefreshPodOnError(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (error.response?.status === 409 || error.response?.status === 422)
  )
}

export async function extractBlobErrorMessage(
  error: unknown,
  fallback: string
): Promise<string> {
  if (!axios.isAxiosError(error) || !error.response?.data) {
    return getErrorMessage(error, fallback)
  }
  const data = error.response.data
  if (data instanceof Blob) {
    try {
      const text = await data.text()
      const parsed = JSON.parse(text) as ApiEnvelope<unknown>
      if (parsed?.message) return parsed.message
    } catch {
      /* ignore */
    }
  }
  return getErrorMessage(error, fallback)
}
