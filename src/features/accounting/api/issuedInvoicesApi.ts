import { axiosInstance } from '@/lib/axios'
import type { ClientInvoice, ClientInvoiceNote, ClientInvoiceNoteInput } from '../types/clientInvoice.type'

/** A blob request's error body is JSON text: parse it so validation errors read as usual. */
async function withJsonBody(error: unknown): Promise<unknown> {
  const response = (error as { response?: { data?: unknown } })?.response
  if (response?.data instanceof Blob) {
    try {
      response.data = JSON.parse(await response.data.text())
    } catch {
      // not JSON
    }
  }
  return error
}

/** The watermarked preview PDF; nothing is saved. */
export async function previewInvoice(base: string, data: unknown): Promise<Blob> {
  try {
    const res = await axiosInstance.post<Blob>(`${base}/preview`, data, { responseType: 'blob', timeout: 120_000, skipGlobalErrorHandler: true })
    return res.data
  } catch (error) {
    throw await withJsonBody(error)
  }
}

/** What transport and yard invoices share once issued: reading, notes, cancelling and PDFs. */
export function issuedInvoicesApi(base: string, notesBase: string) {
  return {
    get: async (id: number): Promise<ClientInvoice> => {
      const res = await axiosInstance.get<ClientInvoice>(`${base}/${id}`)
      return res.data
    },

    cancel: async (id: number, reason: string | null): Promise<ClientInvoice> => {
      const res = await axiosInstance.post<ClientInvoice>(`${base}/${id}/cancel`, { reason })
      return res.data
    },

    /** The due date only: what the tax invoice prints never changes. */
    updateDueDate: async (id: number, dueDate: string): Promise<ClientInvoice> => {
      const res = await axiosInstance.patch<ClientInvoice>(`${base}/${id}/details`, { due_date: dueDate })
      return res.data
    },

    addNote: async (id: number, data: ClientInvoiceNoteInput): Promise<ClientInvoiceNote> => {
      const res = await axiosInstance.post<ClientInvoiceNote>(`${base}/${id}/notes`, data)
      return res.data
    },

    pdfPath: (id: number): string => `${base}/${id}/pdf`,
    notePdfPath: (noteId: number): string => `${notesBase}/${noteId}/pdf`,
  }
}
