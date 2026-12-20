import type { ExtraPaperFormInput, PortPermitFormInput } from '../schemas/paper.schema'
import type {
  TransportExtraPaper,
  TransportExtraPaperInput,
  TransportPortPermit,
  TransportPortPermitInput,
} from '../types/transportPaper.types'

let counter = 0

/** A key for a card added in this form (stored papers use their id, so keys never clash). */
export function newPaperUid(): string {
  counter += 1
  return `new-${counter}`
}

export function emptyExtraPaper(): ExtraPaperFormInput {
  return {
    id: null,
    uid: newPaperUid(),
    name: '',
    number: '',
    issue_date: '',
    expiry_date: '',
    notes: '',
    files: [],
    stored_files: [],
    removed_file_ids: [],
  }
}

export function toPaperFormValues(paper: TransportExtraPaper): ExtraPaperFormInput {
  return {
    id: paper.id,
    uid: `paper-${paper.id}`,
    name: paper.name,
    number: paper.number ?? '',
    issue_date: paper.issue_date ?? '',
    expiry_date: paper.expiry_date ?? '',
    notes: paper.notes ?? '',
    files: [],
    stored_files: paper.files.map((file) => ({ id: file.id, name: file.name })),
    removed_file_ids: [],
  }
}

/** What the API takes for a card: only the new files, and the stored ones to remove. */
export function toPaperPayload(paper: ExtraPaperFormInput): TransportExtraPaperInput {
  return {
    ...(paper.id !== null ? { id: paper.id } : {}),
    name: paper.name.trim(),
    number: paper.number || null,
    issue_date: paper.issue_date || null,
    expiry_date: paper.expiry_date || null,
    notes: paper.notes || null,
    files: paper.files,
    removed_file_ids: paper.removed_file_ids,
  }
}

export function toPermitFormValues(permit: TransportPortPermit): PortPermitFormInput {
  return {
    port_id: permit.port_id,
    permit_number: permit.permit_number,
    issue_date: permit.issue_date ?? '',
    expiry_date: permit.expiry_date ?? '',
  }
}

/** The schema makes sure every row has a port before submit. */
export function toPermitPayload(permit: PortPermitFormInput): TransportPortPermitInput {
  return {
    port_id: permit.port_id as number,
    permit_number: permit.permit_number,
    issue_date: permit.issue_date,
    expiry_date: permit.expiry_date,
  }
}
