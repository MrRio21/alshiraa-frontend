import axios from 'axios'
import { axiosInstance } from '@/lib/axios'
import { normalizeListResponse } from '@/lib/normalizePagination'
import type {
  CreateTransportPodPayload,
  FinalizeTransportPodPayload,
  TransportPod,
  TransportPodPdfDownloadResult,
  TransportPodPdfFallbackContext,
  UpdateTransportPodPayload,
} from '../types/transportPod.type'
import {
  buildPodPdfFallbackFilename,
  parseContentDispositionFilename,
} from '../utils/transportPod.helpers'

const tripPodEndpoint = (tripId: number) => `/transport-trips/${tripId}/pod`
const tripPodsEndpoint = (tripId: number) => `/transport-trips/${tripId}/pods`
const orderPodsEndpoint = (orderId: number) => `/transport-orders/${orderId}/pods`
const orderPodEndpoint = (orderId: number, podId: number) =>
  `/transport-orders/${orderId}/pods/${podId}`

function containerQuery(shipmentContainerId?: number | null) {
  if (shipmentContainerId == null) return undefined
  return { shipment_container_id: shipmentContainerId }
}

function withContainerPayload<T extends object>(
  payload: T,
  shipmentContainerId?: number | null
): T {
  if (shipmentContainerId == null) return payload
  return { ...payload, shipment_container_id: shipmentContainerId }
}

async function downloadPdfBlob(
  url: string,
  params: Record<string, number> | undefined,
  fallback: TransportPodPdfFallbackContext
): Promise<TransportPodPdfDownloadResult> {
  const res = await axiosInstance.get<Blob>(url, {
    responseType: 'blob',
    headers: { Accept: 'application/pdf' },
    skipGlobalErrorHandler: true,
    params,
  })

  const disposition = res.headers['content-disposition'] as string | undefined
  const filename =
    parseContentDispositionFilename(disposition) ?? buildPodPdfFallbackFilename(fallback)

  return { blob: res.data, filename }
}

async function downloadSignedBlob(
  url: string,
  params?: Record<string, number>
): Promise<TransportPodPdfDownloadResult> {
  const res = await axiosInstance.get<Blob>(url, {
    responseType: 'blob',
    skipGlobalErrorHandler: true,
    params,
  })

  const disposition = res.headers['content-disposition'] as string | undefined
  const contentType = (res.headers['content-type'] as string | undefined) ?? res.data.type
  const filename =
    parseContentDispositionFilename(disposition) ??
    (contentType?.includes('pdf') ? 'signed-pod.pdf' : 'signed-pod')

  return { blob: res.data, filename }
}

export const transportPodService = {
  listByOrderId: async (orderId: number): Promise<TransportPod[]> => {
    const res = await axiosInstance.get(orderPodsEndpoint(orderId))
    return normalizeListResponse<TransportPod>(res.data)
  },

  getByOrderId: async (orderId: number, podId: number): Promise<TransportPod> => {
    const res = await axiosInstance.get<TransportPod>(orderPodEndpoint(orderId, podId))
    return res.data
  },

  listByTripId: async (tripId: number): Promise<TransportPod[]> => {
    const res = await axiosInstance.get(tripPodsEndpoint(tripId))
    return normalizeListResponse<TransportPod>(res.data)
  },

  getByTripId: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.get<TransportPod>(tripPodEndpoint(tripId), {
      params: containerQuery(shipmentContainerId),
    })
    return res.data
  },

  create: async (
    tripId: number,
    payload: CreateTransportPodPayload,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(
      tripPodEndpoint(tripId),
      withContainerPayload(payload, shipmentContainerId)
    )
    return res.data
  },

  update: async (
    tripId: number,
    payload: UpdateTransportPodPayload,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.patch<TransportPod>(
      tripPodEndpoint(tripId),
      withContainerPayload(payload, shipmentContainerId)
    )
    return res.data
  },

  finalize: async (
    tripId: number,
    payload: FinalizeTransportPodPayload = {},
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/finalize`,
      withContainerPayload(payload, shipmentContainerId)
    )
    return res.data
  },

  uploadSignature: async (
    tripId: number,
    file: File,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    if (shipmentContainerId != null) {
      form.append('shipment_container_id', String(shipmentContainerId))
    }
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/signature`,
      form,
      { params: containerQuery(shipmentContainerId) }
    )
    return res.data
  },

  deleteSignature: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(`${tripPodEndpoint(tripId)}/signature`, {
      params: containerQuery(shipmentContainerId),
    })
    return res.data
  },

  uploadStamp: async (
    tripId: number,
    file: File,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    if (shipmentContainerId != null) {
      form.append('shipment_container_id', String(shipmentContainerId))
    }
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/stamp`,
      form,
      { params: containerQuery(shipmentContainerId) }
    )
    return res.data
  },

  deleteStamp: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(`${tripPodEndpoint(tripId)}/stamp`, {
      params: containerQuery(shipmentContainerId),
    })
    return res.data
  },

  uploadSigned: async (
    tripId: number,
    file: File,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    if (shipmentContainerId != null) {
      form.append('shipment_container_id', String(shipmentContainerId))
    }
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/signed`,
      form,
      { params: containerQuery(shipmentContainerId) }
    )
    return res.data
  },

  deleteSigned: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(`${tripPodEndpoint(tripId)}/signed`, {
      params: containerQuery(shipmentContainerId),
    })
    return res.data
  },

  downloadSigned: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPodPdfDownloadResult> => {
    return downloadSignedBlob(
      `${tripPodEndpoint(tripId)}/signed/download`,
      containerQuery(shipmentContainerId)
    )
  },

  uploadSignedForOrder: async (
    orderId: number,
    podId: number,
    file: File
  ): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<TransportPod>(
      `${orderPodEndpoint(orderId, podId)}/signed`,
      form
    )
    return res.data
  },

  deleteSignedForOrder: async (orderId: number, podId: number): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(
      `${orderPodEndpoint(orderId, podId)}/signed`
    )
    return res.data
  },

  downloadSignedForOrder: async (
    orderId: number,
    podId: number
  ): Promise<TransportPodPdfDownloadResult> => {
    return downloadSignedBlob(`${orderPodEndpoint(orderId, podId)}/signed/download`)
  },

  generatePdf: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/generate`,
      withContainerPayload({}, shipmentContainerId),
      { params: containerQuery(shipmentContainerId) }
    )
    return res.data
  },

  regeneratePdf: async (
    tripId: number,
    shipmentContainerId?: number | null
  ): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(
      `${tripPodEndpoint(tripId)}/regenerate`,
      withContainerPayload({}, shipmentContainerId),
      { params: containerQuery(shipmentContainerId) }
    )
    return res.data
  },

  /** Send our POD to the driver of the trip carrying it. */
  sendToDriverForOrder: async (orderId: number, podId: number): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(`${orderPodEndpoint(orderId, podId)}/send-to-driver`)
    return res.data
  },

  generatePdfForOrder: async (orderId: number, podId: number): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(
      `${orderPodEndpoint(orderId, podId)}/generate`
    )
    return res.data
  },

  downloadPdf: async (
    tripId: number,
    fallback: TransportPodPdfFallbackContext = {},
    shipmentContainerId?: number | null
  ): Promise<TransportPodPdfDownloadResult> => {
    return downloadPdfBlob(
      `${tripPodEndpoint(tripId)}/download`,
      containerQuery(shipmentContainerId),
      fallback
    )
  },

  downloadPdfForOrder: async (
    orderId: number,
    podId: number,
    fallback: TransportPodPdfFallbackContext = {}
  ): Promise<TransportPodPdfDownloadResult> => {
    return downloadPdfBlob(`${orderPodEndpoint(orderId, podId)}/download`, undefined, fallback)
  },
} as const

export function isPodNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404
}
