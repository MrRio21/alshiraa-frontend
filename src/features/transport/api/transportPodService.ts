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

export const transportPodService = {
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

  downloadPdf: async (
    tripId: number,
    fallback: TransportPodPdfFallbackContext = {},
    shipmentContainerId?: number | null
  ): Promise<TransportPodPdfDownloadResult> => {
    const res = await axiosInstance.get<Blob>(`${tripPodEndpoint(tripId)}/download`, {
      responseType: 'blob',
      headers: { Accept: 'application/pdf' },
      skipGlobalErrorHandler: true,
      params: containerQuery(shipmentContainerId),
    })

    const disposition = res.headers['content-disposition'] as string | undefined
    const filename =
      parseContentDispositionFilename(disposition) ?? buildPodPdfFallbackFilename(fallback)

    return { blob: res.data, filename }
  },
} as const

export function isPodNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404
}
