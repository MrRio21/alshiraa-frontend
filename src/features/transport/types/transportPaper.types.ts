import type { DriverPortPermit } from '@/features/hr/types/hr.types'

/** One permit per port (drivers and vehicles). */
export type TransportPortPermit = DriverPortPermit

/** A permit as the form sends it. */
export interface TransportPortPermitInput {
  port_id: number
  permit_number: string
  issue_date: string
  expiry_date: string
}

/** One file of an extra paper. */
export interface TransportExtraPaperFile {
  id: number
  name: string
  mime: string | null
  size: number | null
}

/** A paper the user added to a driver or a vehicle and named, with its own files. */
export interface TransportExtraPaper {
  id: number
  name: string
  number: string | null
  issue_date: string | null
  expiry_date: string | null
  notes: string | null
  files: TransportExtraPaperFile[]
}

/** An extra paper as the form sends it: no id for a new one; only the new files. */
export interface TransportExtraPaperInput {
  id?: number
  name: string
  number: string | null
  issue_date: string | null
  expiry_date: string | null
  notes: string | null
  files?: File[]
  removed_file_ids?: number[]
}

