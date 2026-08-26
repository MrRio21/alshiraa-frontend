export interface NotificationAction {
  type?: string
  id?: number | string
  shipment_id?: number
  [key: string]: unknown
}

export interface AppNotification {
  id: string
  module?: string | null
  event_type: string
  title_ar: string | null
  title_en: string | null
  body_ar?: string | null
  body_en?: string | null
  severity?: number | string | null
  severity_key?: string | null
  related_type?: string | null
  related_id?: number | string | null
  shipment_id?: number | null
  transaction_number?: string | null
  action?: NotificationAction | null
  meta?: Record<string, unknown> | null
  read_at: string | null
  created_at: string | null
}

export type NotificationPayload = AppNotification

export interface NotificationsListParams {
  page?: number
  per_page?: number
  unread_only?: boolean
  module?: string
}
