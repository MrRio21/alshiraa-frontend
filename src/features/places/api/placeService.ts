import { axiosInstance } from '@/lib/axios'
import type { PlaceOption, PlaceType } from '../types/place.type'

/** GET /places/options — every city, port and yard (optionally one type). */
export async function fetchPlaceOptions(type?: PlaceType): Promise<PlaceOption[]> {
  const res = await axiosInstance.get<{ data: PlaceOption[] }>('/places/options', {
    params: type ? { type } : undefined,
    skipGlobalErrorHandler: true,
  })
  return res.data.data ?? []
}
