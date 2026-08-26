export type {
  MarkPaymentRequestPaidInput,
  PaidFrom,
  PaymentRequest,
  PaymentRequestStatus,
  UpdatePaymentRequestInput,
} from '@/features/shipments/types/clearanceWorkflow.type'

export interface PaymentRequestListParams {
  status?: 'pending' | 'paid'
  page?: number
  per_page?: number
  shipment_id?: number
  client_id?: number
  charge_type_id?: number
}
