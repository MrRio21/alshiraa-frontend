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
  ShipmentStageLog,
  TransferStageInput,
} from '../types/clearanceWorkflow.type'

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

export const shipmentStageService = {
  transfer: async (shipmentId: number, data: TransferStageInput): Promise<Shipment> => {
    const res = await axiosInstance.post<Shipment>(
      `${base(shipmentId)}/transfer-stage`,
      data,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  history: async (shipmentId: number): Promise<ShipmentStageLog[]> => {
    const res = await axiosInstance.get<ShipmentStageLog[]>(
      `${base(shipmentId)}/stage-history`
    )
    return res.data
  },
}

export const shipmentAssignmentService = {
  assign: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').AssignShipmentInput
  ): Promise<Shipment> => {
    const res = await axiosInstance.post<Shipment>(`${base(shipmentId)}/assign`, data)
    return res.data
  },

  history: async (
    shipmentId: number
  ): Promise<import('../types/clearanceWorkflow.type').ShipmentAssignmentLog[]> => {
    const res = await axiosInstance.get<
      import('../types/clearanceWorkflow.type').ShipmentAssignmentLog[]
    >(`${base(shipmentId)}/assignment-history`)
    return res.data
  },
}

export const shipmentClearanceService = {
  get: (shipmentId: number) =>
    getOrNull<import('../types/clearanceWorkflow.type').ShipmentClearance>(
      `${base(shipmentId)}/clearance`
    ),

  create: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateShipmentClearanceInput
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentClearance
    >(`${base(shipmentId)}/clearance`, data, { skipGlobalErrorHandler: true })
    return res.data
  },

  update: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').UpdateShipmentClearanceInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentClearance
    >(`${base(shipmentId)}/clearance`, data)
    return res.data
  },
}

export const shipmentRequirementService = {
  listDocumentRequirements: async (
    shipmentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<
        import('../types/clearanceWorkflow.type').ShipmentDocumentRequirement
      >
    >(`${base(shipmentId)}/document-requirements`, {
      params: { per_page: 100 },
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  createDocumentRequirement: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateDocumentRequirementInput
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentDocumentRequirement
    >(`${base(shipmentId)}/document-requirements`, data)
    return res.data
  },

  updateDocumentRequirement: async (
    shipmentId: number,
    requirementId: number,
    data: import('../types/clearanceWorkflow.type').UpdateDocumentRequirementInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentDocumentRequirement
    >(`${base(shipmentId)}/document-requirements/${requirementId}`, data)
    return res.data
  },

  removeDocumentRequirement: async (shipmentId: number, requirementId: number) => {
    await axiosInstance.delete(
      `${base(shipmentId)}/document-requirements/${requirementId}`
    )
  },

  listStageRequirements: async (
    shipmentId: number,
    params?: { from_stage?: string; to_stage?: string }
  ) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<
        import('../types/clearanceWorkflow.type').ShipmentStageRequirement
      >
    >(`${base(shipmentId)}/stage-requirements`, { params: { per_page: 100, ...params } })
    return normalizePaginatedResponse(res.data)
  },
}

export const shipmentDocumentService = {
  list: async (shipmentId: number, options?: { skipGlobalErrorHandler?: boolean }): Promise<PaginatedResponse<
    import('../types/clearanceWorkflow.type').ShipmentDocument
  >> => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<import('../types/clearanceWorkflow.type').ShipmentDocument>
    >(`${base(shipmentId)}/documents`, {
      params: { per_page: 100 },
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  upload: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').UploadShipmentDocumentInput,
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
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentDocument
    >(`${base(shipmentId)}/documents`, form, {
      timeout: 120_000,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  /** New file for the same document (keeps its type, container and name). */
  replaceFile: async (shipmentId: number, documentId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentDocument
    >(`${base(shipmentId)}/documents/${documentId}/file`, form, { timeout: 120_000 })
    return res.data
  },

  update: async (
    shipmentId: number,
    documentId: number,
    data: import('../types/clearanceWorkflow.type').UpdateShipmentDocumentInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentDocument
    >(`${base(shipmentId)}/documents/${documentId}`, data)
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

export const shipmentUpdateService = {
  list: async (shipmentId: number) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<import('../types/clearanceWorkflow.type').ShipmentUpdate>
    >(`${base(shipmentId)}/updates`, { params: { per_page: 100 } })
    return normalizePaginatedResponse(res.data)
  },

  create: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateShipmentUpdateInput
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentUpdate
    >(`${base(shipmentId)}/updates`, data)
    return res.data
  },

  update: async (
    updateId: number,
    data: import('../types/clearanceWorkflow.type').UpdateShipmentUpdateInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentUpdate
    >(`/shipment-updates/${updateId}`, data)
    return res.data
  },
}

export const shipmentDeliveryService = {
  getDetails: (shipmentId: number) =>
    getOrNull<import('../types/clearanceWorkflow.type').ShipmentDeliveryDetail>(
      `${base(shipmentId)}/delivery-details`
    ),

  createDetails: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateDeliveryDetailInput
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentDeliveryDetail
    >(`${base(shipmentId)}/delivery-details`, data, { skipGlobalErrorHandler: true })
    return res.data
  },

  updateDetails: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').UpdateDeliveryDetailInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentDeliveryDetail
    >(`${base(shipmentId)}/delivery-details`, data, { skipGlobalErrorHandler: true })
    return res.data
  },

  saveDetails: async (
    shipmentId: number,
    exists: boolean,
    data: import('../types/clearanceWorkflow.type').CreateDeliveryDetailInput
  ) => {
    if (exists) {
      try {
        return await shipmentDeliveryService.updateDetails(shipmentId, data)
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          return shipmentDeliveryService.createDetails(shipmentId, data)
        }
        throw error
      }
    }
    try {
      return await shipmentDeliveryService.createDetails(shipmentId, data)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        return shipmentDeliveryService.updateDetails(shipmentId, data)
      }
      throw error
    }
  },

  listOrders: async (shipmentId: number) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<
        import('../types/clearanceWorkflow.type').ShipmentDeliveryOrder
      >
    >(`${base(shipmentId)}/delivery-orders`, { params: { per_page: 100 } })
    return normalizePaginatedResponse(res.data)
  },

  createOrder: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateDeliveryOrderInput
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentDeliveryOrder
    >(`${base(shipmentId)}/delivery-orders`, data)
    return res.data
  },

  updateOrder: async (
    shipmentId: number,
    orderId: number,
    data: import('../types/clearanceWorkflow.type').UpdateDeliveryOrderInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentDeliveryOrder
    >(`${base(shipmentId)}/delivery-orders/${orderId}`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  removeOrder: async (shipmentId: number, orderId: number) => {
    await axiosInstance.delete(`${base(shipmentId)}/delivery-orders/${orderId}`)
  },
}

export const shipmentChargeService = {
  list: async (shipmentId: number, options?: { skipGlobalErrorHandler?: boolean }) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<import('../types/clearanceWorkflow.type').ShipmentCharge>
    >(`${base(shipmentId)}/charges`, {
      params: { per_page: 100 },
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  create: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreateShipmentChargeInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentCharge
    >(`${base(shipmentId)}/charges`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  update: async (
    shipmentId: number,
    chargeId: number,
    data: import('../types/clearanceWorkflow.type').UpdateShipmentChargeInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentCharge
    >(`${base(shipmentId)}/charges/${chargeId}`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  remove: async (shipmentId: number, chargeId: number) => {
    await axiosInstance.delete(`${base(shipmentId)}/charges/${chargeId}`)
  },

  uploadInvoice: async (shipmentId: number, chargeId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').ShipmentCharge
    >(`${base(shipmentId)}/charges/${chargeId}/invoice`, form, {
      timeout: 120_000,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  downloadInvoice: async (shipmentId: number, chargeId: number): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>(`${base(shipmentId)}/charges/${chargeId}/invoice`, {
      responseType: 'blob',
      skipGlobalErrorHandler: true,
    })
    return res.data
  },
}

export const shipmentPaymentRequestService = {
  list: async (shipmentId: number) => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<import('../types/clearanceWorkflow.type').PaymentRequest>
    >('/payment-requests', { params: { shipment_id: shipmentId, per_page: 100 } })
    return normalizePaginatedResponse(res.data)
  },

  create: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').CreatePaymentRequestInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.post<
      import('../types/clearanceWorkflow.type').PaymentRequest
    >(`${base(shipmentId)}/payment-requests`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  update: async (
    paymentRequestId: number,
    data: import('../types/clearanceWorkflow.type').UpdatePaymentRequestInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').PaymentRequest
    >(`/payment-requests/${paymentRequestId}`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },
}

export const shipmentFinishWithoutTransportService = {
  finish: async (shipmentId: number, notes?: string | null): Promise<Shipment> => {
    const res = await axiosInstance.post<Shipment>(
      `${base(shipmentId)}/finish-without-transport`,
      notes?.trim() ? { notes: notes.trim() } : {},
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}

export const transportReadinessService = {
  evaluate: async (shipmentId: number) => {
    const res = await axiosInstance.get<
      import('../types/clearanceWorkflow.type').TransportReadiness
    >(`${base(shipmentId)}/transport-readiness`)
    return res.data
  },
}

export const shipmentClosureCheckService = {
  get: (shipmentId: number) =>
    getOrNull<import('../types/clearanceWorkflow.type').ShipmentClosureCheck>(
      `${base(shipmentId)}/closure-checks`
    ),

  update: async (
    shipmentId: number,
    data: import('../types/clearanceWorkflow.type').UpdateClosureCheckInput
  ) => {
    const res = await axiosInstance.put<
      import('../types/clearanceWorkflow.type').ShipmentClosureCheck
    >(`${base(shipmentId)}/closure-checks`, data)
    return res.data
  },
}
