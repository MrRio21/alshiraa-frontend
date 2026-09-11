import { axiosInstance } from '@/lib/axios'
import { downloadAuthorizedFile } from '@/features/finance/utils/authorizedDownload'
import type { ShipmentCharge } from '../types/clearanceWorkflow.type'

function base(shipmentId: number) {
  return `/shipments/${shipmentId}/charge-invoices`
}

function normalizeInvoiceList(raw: unknown): ShipmentCharge[] {
  if (Array.isArray(raw)) return raw as ShipmentCharge[]
  if (raw && typeof raw === 'object') {
    const payload = raw as { data?: unknown }
    if (Array.isArray(payload.data)) return payload.data as ShipmentCharge[]
  }
  return []
}

export interface UploadShipmentInvoiceInput {
  charge_type_id: number
  file: File
  amount?: number | null
  invoice_number?: string | null
  issuer_name?: string | null
  notes?: string | null
}

export const shipmentInvoiceService = {
  list: async (
    shipmentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentCharge[]> => {
    const res = await axiosInstance.get<ShipmentCharge[] | { data?: ShipmentCharge[] }>(
      base(shipmentId),
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizeInvoiceList(res.data)
  },

  upload: async (
    shipmentId: number,
    data: UploadShipmentInvoiceInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentCharge> => {
    const form = new FormData()
    form.append('charge_type_id', String(data.charge_type_id))
    form.append('file', data.file)
    if (data.amount != null) form.append('amount', String(data.amount))
    if (data.invoice_number?.trim()) form.append('invoice_number', data.invoice_number.trim())
    if (data.issuer_name?.trim()) form.append('issuer_name', data.issuer_name.trim())
    if (data.notes?.trim()) form.append('notes', data.notes.trim())

    const res = await axiosInstance.post<ShipmentCharge>(base(shipmentId), form, {
      timeout: 120_000,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  download: async (shipmentId: number, invoiceId: number): Promise<Blob> => {
    return downloadAuthorizedFile(`${base(shipmentId)}/${invoiceId}/file`)
  },
}
