import axios from 'axios'
import { axiosInstance } from '@/lib/axios'
import type {
  CreateTransportPodPayload,
  FinalizeTransportPodPayload,
  TransportPod,
  TransportPodPdfDownloadResult,
  UpdateTransportPodPayload,
} from '../types/transportPod.type'
import {
  buildPodPdfFallbackFilename,
  parseContentDispositionFilename,
} from '../utils/transportPod.helpers'

const tripEndpoint = (tripId: number) => `/transport-trips/${tripId}/pod`

export const transportPodService = {
  getByTripId: async (tripId: number): Promise<TransportPod> => {
    const res = await axiosInstance.get<TransportPod>(tripEndpoint(tripId))
    return res.data
  },

  create: async (tripId: number, payload: CreateTransportPodPayload): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(tripEndpoint(tripId), payload)
    return res.data
  },

  update: async (tripId: number, payload: UpdateTransportPodPayload): Promise<TransportPod> => {
    const res = await axiosInstance.patch<TransportPod>(tripEndpoint(tripId), payload)
    return res.data
  },

  finalize: async (
    tripId: number,
    payload: FinalizeTransportPodPayload = {}
  ): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(`${tripEndpoint(tripId)}/finalize`, payload)
    return res.data
  },

  uploadSignature: async (tripId: number, file: File): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<TransportPod>(`${tripEndpoint(tripId)}/signature`, form)
    return res.data
  },

  deleteSignature: async (tripId: number): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(`${tripEndpoint(tripId)}/signature`)
    return res.data
  },

  uploadStamp: async (tripId: number, file: File): Promise<TransportPod> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<TransportPod>(`${tripEndpoint(tripId)}/stamp`, form)
    return res.data
  },

  deleteStamp: async (tripId: number): Promise<TransportPod> => {
    const res = await axiosInstance.delete<TransportPod>(`${tripEndpoint(tripId)}/stamp`)
    return res.data
  },

  generatePdf: async (tripId: number): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(`${tripEndpoint(tripId)}/generate`, {})
    return res.data
  },

  regeneratePdf: async (tripId: number): Promise<TransportPod> => {
    const res = await axiosInstance.post<TransportPod>(`${tripEndpoint(tripId)}/regenerate`, {})
    return res.data
  },

  downloadPdf: async (
    tripId: number,
    podNumber?: string | null
  ): Promise<TransportPodPdfDownloadResult> => {
    const res = await axiosInstance.get<Blob>(`${tripEndpoint(tripId)}/download`, {
      responseType: 'blob',
      headers: { Accept: 'application/pdf' },
      skipGlobalErrorHandler: true,
    })

    const disposition = res.headers['content-disposition'] as string | undefined
    const filename =
      parseContentDispositionFilename(disposition) ?? buildPodPdfFallbackFilename(podNumber)

    return { blob: res.data, filename }
  },
} as const

export function isPodNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404
}
