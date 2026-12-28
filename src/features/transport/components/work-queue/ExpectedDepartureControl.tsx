import { DateInput } from '@/components/ui/date-input'
import { useState } from 'react'
import { CalendarClock, Loader2, Save, X } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { useSetTransportExpectedDeparture } from '../../hooks/useTransportWorkQueue'
import {
  datetimeLocalToIso,
  formatExpectedDepartureDisplay,
  toDatetimeLocalValue,
} from '../../utils/transportWorkQueue.helpers'
import { t } from '@/i18n/t'

interface ExpectedDepartureControlProps {
  shipmentId: number
  value: string | null | undefined
}

export function ExpectedDepartureControl({ shipmentId, value }: ExpectedDepartureControlProps) {
  const { mutate, isPending } = useSetTransportExpectedDeparture()
  const saved = toDatetimeLocalValue(value)
  const display = formatExpectedDepartureDisplay(value)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(saved)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const dirty = draft !== saved

  const beginEdit = () => {
    setDraft(saved)
    setFieldError(null)
    setEditing(true)
  }

  const cancelEdit = () => {
    setDraft(saved)
    setFieldError(null)
    setEditing(false)
  }

  const save = (next: string | null) => {
    setFieldError(null)
    mutate(
      {
        shipmentId,
        payload: {
          expected_departure_at: next === null ? null : datetimeLocalToIso(next),
        },
      },
      {
        onSuccess: () => setEditing(false),
        onError: (error) => {
          const errors = getValidationErrors(error)
          const message = errors?.expected_departure_at?.[0]
          if (message) setFieldError(message)
        },
      }
    )
  }

  return (
    <Can permission={TRANSPORT_WORK_QUEUE_PERMISSIONS.setExpectedDeparture} fallback={null}>
      <div className="flex min-w-0 flex-col items-stretch gap-0.5 sm:items-end">
        <p className="text-[11px] font-medium text-slate-500">{t('موعد الخروج المتوقع')}</p>
        {editing ? (
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-wrap items-center justify-end gap-1">
              <DateInput
                type="datetime-local"
                className="input w-full max-w-full py-1 text-xs sm:max-w-[11.5rem]"
                dir="ltr"
                value={draft}
                disabled={isPending}
                onChange={(event) => setDraft(event.target.value)}
              />
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={isPending || !dirty || !draft}
                onClick={() => save(draft)}
              >
                {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                
                {t('حفظ')}
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={isPending} onClick={cancelEdit}>
                
                {t('إلغاء')}
              </button>
              {saved && (
                <button
                  type="button"
                  className="btn-ghost btn-sm text-slate-500"
                  disabled={isPending}
                  onClick={() => {
                    setDraft('')
                    save(null)
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {fieldError && <p className="text-xs text-red-600">{fieldError}</p>}
          </div>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            onClick={beginEdit}
          >
            <CalendarClock className="h-3.5 w-3.5 text-navy-700" />
            {display ?? t('تحديد موعد خروج')}
          </button>
        )}
      </div>
    </Can>
  )
}
