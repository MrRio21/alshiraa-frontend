import { axiosInstance } from '@/lib/axios'
import type { MoveYardEntryInput, YardMap, YardZone, YardZoneInput } from '../types/yardMap.type'

const zones = (yardId: number) => `/yards/${yardId}/yard-zones`

// Shown where they happen: the dialogs name the places that caused a refusal.
const quiet = { skipGlobalErrorHandler: true }

export const yardMapService = {
  map: async (yardId: number): Promise<YardMap> => (await axiosInstance.get<YardMap>(`/yards/${yardId}/map`)).data,

  /** Ids of the entries inside the yard that match. */
  search: async (yardId: number, search: string): Promise<number[]> =>
    (await axiosInstance.get<{ entry_ids: number[] }>(`/yards/${yardId}/map/search`, { params: { search }, ...quiet })).data.entry_ids,

  zones: async (yardId: number): Promise<YardZone[]> => (await axiosInstance.get<YardZone[]>(zones(yardId))).data,

  createZone: async (yardId: number, data: YardZoneInput): Promise<YardZone> =>
    (await axiosInstance.post<YardZone>(zones(yardId), data, quiet)).data,

  updateZone: async (yardId: number, id: number, data: Partial<YardZoneInput>): Promise<YardZone> =>
    (await axiosInstance.put<YardZone>(`${zones(yardId)}/${id}`, data, quiet)).data,

  removeZone: async (yardId: number, id: number): Promise<void> => {
    await axiosInstance.delete(`${zones(yardId)}/${id}`, quiet)
  },

  moveEntry: async (entryId: number, data: MoveYardEntryInput): Promise<void> => {
    await axiosInstance.post(`/yard-entries/${entryId}/move`, data, quiet)
  },
}
