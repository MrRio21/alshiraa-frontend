import { createCrudService } from '@/lib/genericCrudService'
import { axiosInstance } from '@/lib/axios'
import type { Yard, YardOption, CreateYardInput, UpdateYardInput } from '../types/yard.type'

export const yardService = createCrudService<Yard, CreateYardInput, UpdateYardInput>('/yards')

/** Active yards for choosing one; needs no permission beyond being signed in. */
export async function fetchYardOptions(): Promise<YardOption[]> {
  const res = await axiosInstance.get<YardOption[]>('/yards/options')
  return Array.isArray(res.data) ? res.data : []
}
