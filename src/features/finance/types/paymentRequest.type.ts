import type { PaymentRequest } from '@/features/shipments/types/clearanceWorkflow.type'

export type {
  MarkPaymentRequestPaidInput,
  PaidFrom,
  PaymentRequest,
  PaymentRequestStatus,
  UpdatePaymentRequestInput,
} from '@/features/shipments/types/clearanceWorkflow.type'

/** Query params for GET /payment-requests (IndexPaymentRequestsRequest). */
export interface PaymentRequestListParams {
  transaction_number?: string
  client_id?: number
  shipment_id?: number
  status?: 'pending' | 'paid' | 'cancelled'
  only_unpaid?: boolean | 0 | 1
  page?: number
  per_page?: number
}

export interface PaymentRequestShipmentSummary {
  shipment_id: number
  transaction_number?: string | null
  bl_number?: string | null
  client?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  fees_total: number
  fees_unpaid: number
  unpaid_amount?: string | number | null
}

export interface ConfirmPaymentItem {
  id: number
  amount: number
  notes?: string | null
}

/** GET /payment-requests/confirm-payment */
export interface ConfirmPaymentPreview {
  items: PaymentRequest[]
}

export interface ConfirmPaymentPayload {
  account_id: number
  notes?: string | null
  receipt?: File | null
  items: ConfirmPaymentItem[]
}
