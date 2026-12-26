import { axiosInstance } from '@/lib/axios'
import type { MoveYardEntryInput, YardMap, YardZone, YardZoneInput } from '../types/yardMap.type'

const zones = (yardId: number) => `/yards/${yardId}/yard-zones`

// The dialogs show refusals themselves, with the places that caused them.
const quiet = { skipGlobalErrorHandler: true }

export const yardMapService = {
  map: async (yardId: number): Promise<YardMap> => (await axiosInstance.get<YardMap>(`/yards/${yardId}/map`)).data,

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
