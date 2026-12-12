import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ConfirmTransportEmptyReturnPayload,
  CreateTransportEmptyReturnTripPayload,
  TransportEmptyReturnCounts,
  TransportEmptyReturnListParams,
  TransportEmptyReturnRow,
  UpdateTransportEmptyReturnPayload,
} from '../types/transportEmptyReturn.type'
import type { TransportTrip } from '../types/transportTrip.type'
import { parseContentDispositionFilename } from '../utils/transportPod.helpers'

const ENDPOINT = '/transport/empty-returns'

const EMPTY_COUNTS: TransportEmptyReturnCounts = {
  pending: 0,
  returning: 0,
  awaiting_proof: 0,
  returned: 0,
  overdue: 0,
}

function proofFormData(fields: Record<string, string | null | undefined>, file?: File | null): FormData {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value != null && value !== '') form.append(key, value)
  }
  if (file) form.append('proof_file', file)
  return form
}

export const transportEmptyReturnService = {
  getAll: async (
    params: TransportEmptyReturnListParams
  ): Promise<PaginatedResponse<TransportEmptyReturnRow> & { counts: TransportEmptyReturnCounts }> => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<TransportEmptyReturnRow> & { counts?: TransportEmptyReturnCounts }
    >(ENDPOINT, { params: { ...params, overdue: params.overdue ? 1 : undefined } })
    const raw = res.data as {
      counts?: TransportEmptyReturnCounts
      data?: { counts?: TransportEmptyReturnCounts }
    }
    const counts = raw?.counts ?? raw?.data?.counts ?? EMPTY_COUNTS
    return { ...normalizePaginatedResponse(res.data), counts }
  },

  getById: async (containerId: number): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.get<TransportEmptyReturnRow>(`${ENDPOINT}/${containerId}`)
    return res.data
  },

  confirm: async (
    containerId: number,
    payload: ConfirmTransportEmptyReturnPayload
  ): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.post<TransportEmptyReturnRow>(
      `${ENDPOINT}/${containerId}/confirm`,
      proofFormData(
        {
          returned_on: payload.returned_on,
          notes: payload.notes,
          from_place_id: payload.from_place_id?.toString(),
          to_place_id: payload.to_place_id?.toString(),
          vehicle_id: payload.vehicle_id?.toString(),
          driver_id: payload.driver_id?.toString(),
          carrier_id: payload.carrier_id?.toString(),
        },
        payload.proof_file
      )
    )
    return res.data
  },

  update: async (
    containerId: number,
    payload: UpdateTransportEmptyReturnPayload
  ): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.patch<TransportEmptyReturnRow>(`${ENDPOINT}/${containerId}`, payload)
    return res.data
  },

  undo: async (containerId: number, reason?: string | null): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.delete<TransportEmptyReturnRow>(`${ENDPOINT}/${containerId}`, {
      data: { reason: reason || null },
    })
    return res.data
  },

  uploadProof: async (containerId: number, file: File): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.post<TransportEmptyReturnRow>(
      `${ENDPOINT}/${containerId}/proof`,
      proofFormData({}, file)
    )
    return res.data
  },

  deleteProof: async (containerId: number): Promise<TransportEmptyReturnRow> => {
    const res = await axiosInstance.delete<TransportEmptyReturnRow>(`${ENDPOINT}/${containerId}/proof`)
    return res.data
  },

  downloadProof: async (containerId: number): Promise<{ blob: Blob; filename: string }> => {
    const res = await axiosInstance.get<Blob>(`${ENDPOINT}/${containerId}/proof`, {
      responseType: 'blob',
      skipGlobalErrorHandler: true,
    })
    const disposition = res.headers['content-disposition'] as string | undefined
    return {
      blob: res.data,
      filename: parseContentDispositionFilename(disposition) ?? 'empty-return-proof',
    }
  },

  createTrip: async (
    containerId: number,
    payload: CreateTransportEmptyReturnTripPayload
  ): Promise<{ trip: TransportTrip; container: TransportEmptyReturnRow }> => {
    const res = await axiosInstance.post<{ trip: TransportTrip; container: TransportEmptyReturnRow }>(
      `${ENDPOINT}/${containerId}/trips`,
      payload
    )
    return res.data
  },
}
