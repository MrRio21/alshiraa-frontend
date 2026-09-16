import axios from 'axios'
import type { ApiEnvelope } from '@/types/global.type'
import { getErrorMessage } from '@/lib/axios'
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../utils/transportOrder.helpers'
import { normalizePodDeliveryStatus } from '../constants/transportPod.constants'
import type {
  CreateTransportPodPayload,
  TransportPod,
  TransportPodPdfFallbackContext,
} from '../types/transportPod.type'
import type { TransportPodFormValues } from '../schemas/transportPod.schema'
import { t } from '@/i18n/t'

/** Backend `editable` is the only lock. PDF generation does not lock the record. */
export function isPodLocked(pod: Pick<TransportPod, 'editable'>): boolean {
  return pod.editable === false
}

export function isPodDraft(pod: Pick<TransportPod, 'status' | 'finalized'>): boolean {
  if (pod.finalized === true) return false
  if (pod.finalized === false) return true
  return (pod.status ?? 'draft') === 'draft'
}

export function isPodFinalized(pod: Pick<TransportPod, 'status' | 'finalized'>): boolean {
  if (pod.finalized === true) return true
  return pod.status === 'finalized'
}

export function countPodEvidence(
  pod: Pick<TransportPod, 'signature' | 'stamp'>
): number {
  return Number(Boolean(pod.signature?.url)) + Number(Boolean(pod.stamp?.url))
}

export interface PodFormPrefillContext {
  tripDeliveredAt?: string | null
  orderReceiverName?: string | null
  orderReceiverPhone?: string | null
  deliveryReceiverName?: string | null
  deliveryReceiverPhone?: string | null
}

function firstNonEmpty(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    const trimmed = value?.trim()
    if (trimmed) return trimmed
  }
  return null
}

export function podToFormDefaults(
  pod: TransportPod,
  prefill: PodFormPrefillContext = {}
): TransportPodFormValues {
  const deliveryStatus = normalizePodDeliveryStatus(pod.delivery_status)
  const deliveredAt =
    pod.delivered_at ||
    pod.trip?.delivered_at ||
    prefill.tripDeliveredAt ||
    null
  return {
    receiver_name: firstNonEmpty(
      pod.receiver_name,
      pod.document?.receiver_name,
      prefill.orderReceiverName,
      prefill.deliveryReceiverName
    ),
    receiver_phone: firstNonEmpty(
      pod.receiver_phone,
      pod.document?.receiver_phone,
      prefill.orderReceiverPhone,
      prefill.deliveryReceiverPhone
    ),
    receiver_job_title: pod.receiver_job_title ?? null,
    delivered_at: deliveredAt ? toDatetimeLocalValue(deliveredAt) : null,
    delivery_status: deliveryStatus,
    delivered_quantity:
      pod.delivered_quantity != null ? Number(pod.delivered_quantity) : null,
    shortage_quantity: pod.shortage_quantity != null ? Number(pod.shortage_quantity) : null,
    damaged_quantity: pod.damaged_quantity != null ? Number(pod.damaged_quantity) : null,
    notes: pod.notes ?? null,
  }
}

export function hasSignedPod(
  pod: Pick<TransportPod, 'signed_pod'> | null | undefined
): boolean {
  return Boolean(pod?.signed_pod?.original_filename || pod?.signed_pod?.uploaded_at)
}

/** Business UX states for printable POD vs delivery confirmation. */
export type PodBusinessState = 'ready_to_print' | 'awaiting_proof' | 'confirmed' | 'none'

export function podBusinessState(
  pod: TransportPod | null | undefined,
  tripStatus?: string | null
): PodBusinessState {
  if (!pod) return 'none'
  if (isPodFinalized(pod)) return 'confirmed'
  const delivered =
    tripStatus === 'delivered' ||
    tripStatus === 'completed' ||
    pod.trip?.status === 'delivered' ||
    pod.trip?.status === 'completed'
  if (delivered) return 'awaiting_proof'
  return 'ready_to_print'
}

export function podBusinessStateLabel(state: PodBusinessState): string {
  switch (state) {
    case 'ready_to_print':
      return t('جاهز للطباعة')
    case 'awaiting_proof':
      return t('بانتظار إثبات التسليم')
    case 'confirmed':
      return t('تم إثبات التسليم')
    default:
      return '—'
  }
}

export function podFormToPayload(values: TransportPodFormValues): CreateTransportPodPayload {
  const delivered = values.delivery_status === 'delivered'
  const payload: CreateTransportPodPayload = {
    delivered_at: values.delivered_at ? fromDatetimeLocalValue(values.delivered_at) : null,
    delivery_status: normalizePodDeliveryStatus(values.delivery_status),
    delivered_quantity: values.delivered_quantity,
    shortage_quantity: delivered ? 0 : values.shortage_quantity,
    damaged_quantity: delivered ? 0 : values.damaged_quantity,
    notes: values.notes,
  }
  if (values.receiver_name) payload.receiver_name = values.receiver_name
  if (values.receiver_phone) payload.receiver_phone = values.receiver_phone
  if (values.receiver_job_title) payload.receiver_job_title = values.receiver_job_title
  return payload
}

export function withPodContainerId(
  payload: CreateTransportPodPayload,
  shipmentContainerId?: number | null
): CreateTransportPodPayload {
  if (shipmentContainerId == null) return payload
  return { ...payload, shipment_container_id: shipmentContainerId }
}

export function findPodForContainer(
  pods: TransportPod[] | undefined,
  shipmentContainerId: number | null
): TransportPod | null {
  if (!pods?.length) return null
  return (
    pods.find((pod) => (pod.shipment_container_id ?? null) === shipmentContainerId) ?? null
  )
}

export function historicalTripLevelPods(
  pods: TransportPod[] | undefined,
  seaContainer: boolean
): TransportPod[] {
  if (!seaContainer || !pods?.length) return []
  return pods.filter((pod) => pod.shipment_container_id == null)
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

export function sanitizePodFilename(value: string): string {
  const ascii = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  const clean = ascii.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '')
  return clean || 'POD'
}

export function buildPodPdfFallbackFilename(
  context: TransportPodPdfFallbackContext = {}
): string {
  const provided = context.downloadFilename?.trim()
  if (provided) return provided.endsWith('.pdf') ? provided : `${provided}.pdf`
  const client = sanitizePodFilename(context.clientName?.trim() || 'Shipment')
  const container = context.containerNumber?.trim()
  if (container) {
    return `${client}_${sanitizePodFilename(container)}_POD.pdf`
  }
  const transaction = sanitizePodFilename(context.transactionNumber?.trim() || 'document')
  return `${client}_${transaction}_POD.pdf`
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

export function openBlobInNewTab(blob: Blob): boolean {
  const url = URL.createObjectURL(blob)
  const opened = window.open(url, '_blank', 'noopener')
  if (!opened) {
    URL.revokeObjectURL(url)
    return false
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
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

export function firstValidationMessage(
  fields: Record<string, string[]> | null | undefined
): string | null {
  if (!fields) return null
  for (const messages of Object.values(fields)) {
    if (messages[0]) return messages[0]
  }
  return null
}

export function podClientName(pod?: Pick<TransportPod, 'client' | 'document'> | null): string | null {
  return pod?.document?.client_name?.trim() || pod?.client?.name?.trim() || pod?.client?.name_ar?.trim() || null
}

export function podTransactionNumber(
  pod?: Pick<TransportPod, 'shipment' | 'document'> | null
): string | null {
  return (
    pod?.document?.transaction_number?.trim() ||
    pod?.shipment?.transaction_number?.trim() ||
    null
  )
}

export function podContainerNumber(
  pod?: Pick<TransportPod, 'container' | 'document'> | null
): string | null {
  return (
    pod?.document?.container_number?.trim() ||
    pod?.container?.container_number?.trim() ||
    null
  )
}
