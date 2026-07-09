import { axiosInstance } from '@/lib/axios'

export const deleteShipment = async (id: number) => {
  const response = await axiosInstance.delete(`/shipments/${id}`)
  return response.data
}
