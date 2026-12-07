import axios from 'axios'
import { axiosInstance } from '@/lib/axios'
import { downloadAuthorizedFile } from '@/features/finance/utils/authorizedDownload'
import { shipmentDocumentFilePath } from '../utils/openShipmentDocument'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { Shipment } from '../types/shipment.type'
import type {
  ShipmentCharge,
  ShipmentDeliveryDetail,
  ShipmentDocument,
  TransferStageInput,
  UploadShipmentDocumentInput,
} from '../types/shipmentWorkflow.type'

function base(shipmentId: number) {
  return `/shipments/${shipmentId}`
}

async function getOrNull<T>(url: string): Promise<T | null> {
  try {
    const res = await axiosInstance.get<T>(url, { skipGlobalErrorHandler: true })
    return res.data
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

/** transport → closure (accounts) → closed. */
export const shipmentStageService = {
  transfer: async (shipmentId: number, data: TransferStageInput): Promise<Shipment> => {
    const res = await axiosInstance.post<Shipment>(
      `${base(shipmentId)}/transfer-stage`,
      data,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}

export const shipmentDocumentService = {
  list: async (
    shipmentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ShipmentDocument>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentDocument>>(
      `${base(shipmentId)}/documents`,
      {
        params: { per_page: 100 },
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  upload: async (
    shipmentId: number,
    data: UploadShipmentDocumentInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const form = new FormData()
    form.append('document_type_id', String(data.document_type_id))
    form.append('file', data.file)
    if (data.shipment_container_id != null) {
      form.append('shipment_container_id', String(data.shipment_container_id))
    }
    if (data.is_client_visible != null) {
      form.append('is_client_visible', data.is_client_visible ? '1' : '0')
    }
    if (data.original_name) form.append('original_name', data.original_name)
    if (data.title) form.append('title', data.title)
    const res = await axiosInstance.post<ShipmentDocument>(`${base(shipmentId)}/documents`, form, {
      timeout: 120_000,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  /** New file for the same document (keeps its type, container and name). */
  replaceFile: async (shipmentId: number, documentId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<ShipmentDocument>(
      `${base(shipmentId)}/documents/${documentId}/file`,
      form,
      { timeout: 120_000 }
    )
    return res.data
  },

  remove: async (
    shipmentId: number,
    documentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    await axiosInstance.delete(`${base(shipmentId)}/documents/${documentId}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
  },

  download: async (shipmentId: number, documentId: number): Promise<Blob> => {
    return downloadAuthorizedFile(shipmentDocumentFilePath(shipmentId, documentId))
  },
}

export const shipmentDeliveryService = {
  getDetails: (shipmentId: number) =>
    getOrNull<ShipmentDeliveryDetail>(`${base(shipmentId)}/delivery-details`),
}

export const shipmentChargeService = {
  list: async (shipmentId: number, options?: { skipGlobalErrorHandler?: boolean }) => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentCharge>>(
      `${base(shipmentId)}/charges`,
      {
        params: { per_page: 100 },
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  downloadInvoice: async (shipmentId: number, chargeId: number): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>(`${base(shipmentId)}/charges/${chargeId}/invoice`, {
      responseType: 'blob',
      skipGlobalErrorHandler: true,
    })
    return res.data
  },
}
