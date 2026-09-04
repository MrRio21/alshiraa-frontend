import { DetailField } from './DetailLayout'

/** Backward-compatible dense row used across detail tabs. */
export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return <DetailField label={label} value={value} />
}
