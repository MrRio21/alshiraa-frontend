import { axiosInstance } from '@/lib/axios'
import type { PlaceOption, PlaceType } from '../types/place.type'

/** GET /places/options — every city, port and yard (optionally one type). */
export async function fetchPlaceOptions(type?: PlaceType): Promise<PlaceOption[]> {
  // The axios interceptor already unwraps the { success, data } envelope.
  const res = await axiosInstance.get<PlaceOption[]>('/places/options', {
    params: type ? { type } : undefined,
    skipGlobalErrorHandler: true,
  })
  return Array.isArray(res.data) ? res.data : []
}
