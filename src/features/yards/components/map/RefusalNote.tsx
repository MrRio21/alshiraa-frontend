import { isAxiosError } from 'axios'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'

/** The server's refusal, with the slots or entries that caused it. */
export function RefusalNote({ error }: { error: unknown }) {
  if (!error) return null

  const details = isAxiosError(error)
    ? (error.response?.data?.errors as { slots?: string[]; blocking_entries?: { entry_number: string }[] } | undefined)
    : undefined
  const causes = details?.slots ?? details?.blocking_entries?.map((entry) => entry.entry_number) ?? []

  return (
    <div role="alert" className="rounded-lg border border-brand-red/40 bg-brand-red/5 px-3 py-2 text-sm text-slate-800">
      <p>{getErrorMessage(error, t('تعذر تنفيذ العملية'))}</p>
      {causes.length > 0 && (
        <p className="mt-1 text-start font-mono text-xs"><bdi dir="ltr">{causes.join(', ')}</bdi></p>
      )}
    </div>
  )
}
