import { useState } from 'react'
import { Loader2, Save, X } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { useSetTransportExpectedDeparture } from '../../hooks/useTransportWorkQueue'
import {
  datetimeLocalToIso,
  toDatetimeLocalValue,
} from '../../utils/transportWorkQueue.helpers'

interface ExpectedDepartureControlProps {
  shipmentId: number
  value: string | null | undefined
}

export function ExpectedDepartureControl({ shipmentId, value }: ExpectedDepartureControlProps) {
  const { mutate, isPending } = useSetTransportExpectedDeparture()
  const saved = toDatetimeLocalValue(value)
  const [draft, setDraft] = useState(saved)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const dirty = draft !== saved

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
        onError: (error) => {
          const errors = getValidationErrors(error)
          const message = errors?.expected_departure_at?.[0]
          if (message) setFieldError(message)
        },
      }
    )
  }

  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-600">موعد المغادرة المتوقع</p>
      <p className="text-[11px] text-slate-400 mb-1.5">
        الوقت المتوقع لمغادرة الشحنة موقع الاستلام / الميناء
      </p>
      <Can
        permission={TRANSPORT_WORK_QUEUE_PERMISSIONS.setExpectedDeparture}
        fallback={
          <p className="text-sm text-slate-700" dir="ltr">
            {saved ? saved.replace('T', ' ') : 'غير محدد'}
          </p>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="datetime-local"
            className="input max-w-[220px] py-1.5 text-sm"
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
            حفظ
          </button>
          {saved && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={isPending}
              onClick={() => {
                setDraft('')
                save(null)
              }}
            >
              <X className="h-3.5 w-3.5" />
              مسح
            </button>
          )}
        </div>
      </Can>
      {fieldError && <p className="mt-1 text-xs text-red-600">{fieldError}</p>}
    </div>
  )
}
