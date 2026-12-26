import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import { hasFiles, toFormData } from '@/lib/formData'
import type {
  YardEntry,
  CreateYardEntryInput,
  UpdateYardEntryInput,
} from '../types/yardEntry.type'

const UPLOAD_TIMEOUT = 120_000

const crud = createCrudService<
  YardEntry,
  CreateYardEntryInput,
  UpdateYardEntryInput
>('/yard-entries')

export const yardEntryService = {
  ...crud,
  /** Multipart when it carries the driver's ID copy. */
  create: async (data: CreateYardEntryInput): Promise<YardEntry> => {
    if (!hasFiles(data)) return crud.create(data)
    const res = await axiosInstance.post<YardEntry>('/yard-entries', toFormData(data), { timeout: UPLOAD_TIMEOUT })
    return res.data
  },
  update: async (id: number, data: UpdateYardEntryInput): Promise<YardEntry> => {
    if (!hasFiles(data)) return crud.update(id, data)
    const res = await axiosInstance.post<YardEntry>(`/yard-entries/${id}`, toFormData(data, 'PUT'), { timeout: UPLOAD_TIMEOUT })
    return res.data
  },
  /** The day and counter of that day's (YYYY-MM-DD) next entry, without its place; saving takes it. */
  nextNumber: async (day: string): Promise<string> => {
    const res = await axiosInstance.get<{ entry_number: string }>('/yard-entries/next-number', { params: { entered_at: day } })
    return res.data.entry_number
  },
}
