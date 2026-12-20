import type { BaseEntity, CreateInput, PaginationParams } from '@/types/api.type'
import type { TransportCarrierSummary } from './transportCarrier.types'
import type { TransportExtraPaper, TransportExtraPaperInput, TransportPortPermit, TransportPortPermitInput } from './transportPaper.types'

export type TransportDriverType = 'company' | 'external'

export interface TransportDriver extends BaseEntity {
  carrier_id: number | null
  driver_code: string
  name_ar: string
  name_en: string | null
  phone: string | null
  identity_number: string | null
  license_number: string | null
  license_expiry_date: string | null
  /** Original name of the stored copy; null when none was uploaded. */
  license_file_name?: string | null
  /** The driver operating card («كارت تشغيل السائق»). */
  driver_card_number?: string | null
  driver_card_issue_date?: string | null
  driver_card_expiry_date?: string | null
  driver_card_file_name?: string | null
  /** Loaded on the single driver (show). */
  port_permits?: TransportPortPermit[]
  /** Papers the user added and named (loaded on show). */
  extra_papers?: TransportExtraPaper[]
  driver_type: TransportDriverType
  is_active: boolean
  carrier?: TransportCarrierSummary | null
  /** Company drivers are HR employees; their personal data is edited from HR. */
  employee_id?: number | null
  is_managed_by_hr?: boolean
}

/** The copies kept on the driver row. */
export type TransportDriverFileKind = 'license' | 'driver_card'

/** The driver's papers as the form sends them (a copy only when a new one was picked). */
export interface TransportDriverPapersInput {
  license_file?: File
  driver_card_file?: File
  port_permits?: TransportPortPermitInput[]
  /** The full list: a stored paper left out is deleted. */
  extra_papers?: TransportExtraPaperInput[]
}

type ReadOnlyDriverKeys =
  | 'carrier'
  | 'employee_id'
  | 'is_managed_by_hr'
  | 'license_file_name'
  | 'extra_papers'
  | 'driver_card_file_name'
  | 'port_permits'

export type CreateTransportDriverInput = Omit<CreateInput<TransportDriver>, ReadOnlyDriverKeys> & TransportDriverPapersInput
export type UpdateTransportDriverInput = Partial<CreateTransportDriverInput>

export interface TransportDriverListParams extends PaginationParams {
  driver_type?: TransportDriverType | ''
  carrier_id?: number | ''
  license_expiry_from?: string
  license_expiry_to?: string
  /** Licence, operating card or a port permit ending within N days (expired ones included). */
  expiring_within_days?: number
}
