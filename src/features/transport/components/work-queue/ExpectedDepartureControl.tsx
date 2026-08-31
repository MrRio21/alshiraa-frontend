import { useState } from 'react'
import { Loader2, Save, X } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { useSetTransportExpectedDeparture } from '../../hooks/useTransportWorkQueue'
import {
  datetimeLocalToIso,
  formatExpectedDepartureDisplay,
  toDatetimeLocalValue,
} from '../../utils/transportWorkQueue.helpers'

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
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-500">موعد الخروج المتوقع</p>
      <Can
        permission={TRANSPORT_WORK_QUEUE_PERMISSIONS.setExpectedDeparture}
        fallback={
          <p className="mt-0.5 text-sm font-semibold text-slate-800">
            {display ?? 'لم يتم تحديد الموعد'}
          </p>
        }
      >
        {editing ? (
          <div className="mt-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="datetime-local"
                className="input max-w-[200px] py-1 text-sm"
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
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={isPending}
                onClick={cancelEdit}
              >
                إلغاء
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
                  مسح
                </button>
              )}
            </div>
          </div>
        ) : display ? (
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-sm font-semibold text-slate-800">{display}</p>
            <button
              type="button"
              className="text-xs font-medium text-[#1B4F9C] hover:underline"
              onClick={beginEdit}
            >
              تعديل
            </button>
          </div>
        ) : (
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-sm text-slate-400">لم يتم تحديد الموعد</p>
            <button
              type="button"
              className="text-xs font-medium text-[#1B4F9C] hover:underline"
              onClick={beginEdit}
            >
              تحديد الموعد
            </button>
          </div>
        )}
      </Can>
      {fieldError && <p className="mt-1 text-xs text-red-600">{fieldError}</p>}
    </div>
  )
}
