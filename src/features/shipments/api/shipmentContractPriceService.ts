import { axiosInstance } from '@/lib/axios'
import type {
  ApplyContractPriceInput,
  ShipmentContractPrice,
} from '../types/shipment.type'

export const shipmentContractPriceService = {
  get: async (shipmentId: number): Promise<ShipmentContractPrice> => {
    const res = await axiosInstance.get<ShipmentContractPrice>(
      `/shipments/${shipmentId}/contract-price`
    )
    return res.data
  },

  apply: async (
    shipmentId: number,
    data: ApplyContractPriceInput
  ): Promise<ShipmentContractPrice> => {
    const res = await axiosInstance.post<ShipmentContractPrice>(
      `/shipments/${shipmentId}/apply-contract-price`,
      data
    )
    return res.data
  },
}
