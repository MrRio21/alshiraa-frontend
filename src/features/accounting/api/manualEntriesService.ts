import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { ManualEntry, ManualEntryAccountOption, ManualEntryInput, ManualEntryListParams } from '../types/manualEntry.type'

const BASE = '/accounting/manual-entries'

/** Multipart body (the attachment is optional). */
function toForm(data: ManualEntryInput): FormData {
  const form = new FormData()
  form.append('entry_date', data.entry_date)
  form.append('description', data.description)
  if (data.reference) form.append('reference', data.reference)
  data.lines.forEach((line, index) => {
    form.append(`lines[${index}][account_id]`, String(line.account_id))
    if (line.debit) form.append(`lines[${index}][debit]`, line.debit)
    if (line.credit) form.append(`lines[${index}][credit]`, line.credit)
    if (line.description) form.append(`lines[${index}][description]`, line.description)
    if (line.vehicle_id) form.append(`lines[${index}][vehicle_id]`, String(line.vehicle_id))
  })
  if (data.attachment) form.append('attachment', data.attachment)
  return form
}

/** Manual journal entries (قيد يدوي). */
export const manualEntriesService = {
  list: async (params?: ManualEntryListParams): Promise<PaginatedResponse<ManualEntry>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ManualEntry>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  get: async (id: number): Promise<ManualEntry> => {
    const res = await axiosInstance.get<ManualEntry>(`${BASE}/${id}`)
    return res.data
  },

  accounts: async (): Promise<ManualEntryAccountOption[]> => {
    const res = await axiosInstance.get<ManualEntryAccountOption[]>(`${BASE}/accounts`)
    return res.data
  },

  add: async (data: ManualEntryInput): Promise<ManualEntry> => {
    const res = await axiosInstance.post<ManualEntry>(BASE, toForm(data), { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<ManualEntry> => {
    const res = await axiosInstance.post<ManualEntry>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,
}
