import { axiosInstance } from '@/lib/axios'
import type {
  ConfirmEmptyReturnPayload,
  ConfirmExtensionPayload,
  ContainerExtensionRequest,
  ContainerExtensionShipmentDetails,
  ContainerExtensionWorkspaceParams,
  ContainerExtensionWorkspaceResponse,
  CreateExtensionRequestPayload,
  EmptyReturnConfirmation,
  UploadExtensionInvoicePayload,
} from '../types/containerExtension.type'
import {
  normalizeShipmentDetails,
  normalizeWorkspaceResponse,
  workspaceQueryParams,
} from '../utils/apiResponse'

/** Workspace aggregates can exceed the global 15s Axios timeout on a local Laravel stack. */
const WORKSPACE_TIMEOUT_MS = 60_000

function appendIds(form: FormData, key: string, ids: number[]) {
  ids.forEach((id) => {
    form.append(`${key}[]`, String(id))
  })
}

export const containerExtensionService = {
  workspace: async (
    params?: ContainerExtensionWorkspaceParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionWorkspaceResponse> => {
    const res = await axiosInstance.get<ContainerExtensionWorkspaceResponse>(
      '/container-extensions/workspace',
      {
        params: workspaceQueryParams(params),
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        timeout: WORKSPACE_TIMEOUT_MS,
      }
    )
    return normalizeWorkspaceResponse(res.data)
  },

  shipment: async (
    shipmentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionShipmentDetails> => {
    const res = await axiosInstance.get<ContainerExtensionShipmentDetails>(
      `/container-extensions/shipments/${shipmentId}`,
      {
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        timeout: WORKSPACE_TIMEOUT_MS,
      }
    )
    return normalizeShipmentDetails(res.data)
  },

  createRequest: async (
    shipmentId: number,
    payload: CreateExtensionRequestPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionRequest> => {
    const res = await axiosInstance.post<ContainerExtensionRequest>(
      `/shipments/${shipmentId}/container-extension-requests`,
      {
        container_ids: payload.container_ids,
        requested_until: payload.requested_until,
        notes: payload.notes?.trim() || undefined,
      },
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  markRequested: async (
    requestId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionRequest> => {
    const res = await axiosInstance.patch<ContainerExtensionRequest>(
      `/container-extension-requests/${requestId}`,
      { status: 'requested' },
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  confirm: async (
    requestId: number,
    payload: ConfirmExtensionPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionRequest> => {
    const form = new FormData()
    form.append('confirmed_until', payload.confirmed_until)
    appendIds(form, 'container_ids', payload.container_ids)
    form.append('confirmation_file', payload.confirmation_file)
    const res = await axiosInstance.post<ContainerExtensionRequest>(
      `/container-extension-requests/${requestId}/confirm`,
      form,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler, timeout: 120_000 }
    )
    return res.data
  },

  uploadInvoice: async (
    requestId: number,
    payload: UploadExtensionInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ContainerExtensionRequest> => {
    const form = new FormData()
    form.append('invoice_file', payload.invoice_file)
    if (payload.invoice_number?.trim()) form.append('invoice_number', payload.invoice_number.trim())
    if (payload.issuer_name?.trim()) form.append('issuer_name', payload.issuer_name.trim())
    if (payload.amount?.trim()) form.append('amount', payload.amount.trim())
    if (payload.notes?.trim()) form.append('notes', payload.notes.trim())
    const res = await axiosInstance.post<ContainerExtensionRequest>(
      `/container-extension-requests/${requestId}/invoices`,
      form,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler, timeout: 120_000 }
    )
    return res.data
  },

  confirmEmptyReturn: async (
    containerId: number,
    payload: ConfirmEmptyReturnPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<EmptyReturnConfirmation> => {
    const form = new FormData()
    form.append('returned_on', payload.returned_on)
    if (payload.confirmation_file) form.append('confirmation_file', payload.confirmation_file)
    if (payload.notes?.trim()) form.append('notes', payload.notes.trim())
    const res = await axiosInstance.post<EmptyReturnConfirmation>(
      `/shipment-containers/${containerId}/empty-return`,
      form,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler, timeout: 120_000 }
    )
    return res.data
  },

  confirmationFileUrl: (requestId: number, confirmationId: number) =>
    `/container-extension-requests/${requestId}/confirmations/${confirmationId}/file`,

  invoiceFileUrl: (requestId: number, chargeId: number) =>
    `/container-extension-requests/${requestId}/invoices/${chargeId}/file`,

  emptyReturnFileUrl: (containerId: number) =>
    `/shipment-containers/${containerId}/empty-return/file`,
}
