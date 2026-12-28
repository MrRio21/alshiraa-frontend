import { DateInput } from '@/components/ui/date-input'
import { useState } from 'react'
import { History, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getValidationErrors } from '@/lib/axios'
import { businessDatetimeLocalToIso, formatBusinessDateTime, toBusinessDatetimeLocal } from '@/lib/businessTime'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  useDeleteVehicleDriverAssignment,
  useSaveVehicleDriverAssignment,
  useVehicleDriverAssignments,
} from '../../hooks/useTransportVehicles'
import { TransportDriverSelect } from '../shared/TransportDriverSelect'
import type { TransportVehicleDriverAssignment } from '../../types/transportVehicle.types'
import { t } from '@/i18n/t'

type DialogState = { mode: 'create' } | { mode: 'edit'; period: TransportVehicleDriverAssignment } | null

/**
 * Who drove the vehicle and when. Fuel and other vehicle costs are charged to
 * the driver of the period they fall in. The current period follows the
 * vehicle's default driver (changed from the vehicle form); past periods are
 * added here, e.g. to cover a month before tracking began.
 */
export function VehicleDriverAssignmentsPanel({ vehicleId }: { vehicleId: number }) {
  const canEdit = useAuthStore((s) => s.hasPermission('transport-vehicles.update'))
  const { data: periods, isLoading } = useVehicleDriverAssignments(vehicleId)
  const remove = useDeleteVehicleDriverAssignment(vehicleId)
  const [dialog, setDialog] = useState<DialogState>(null)

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-navy-700">
          <History className="h-5 w-5" />
          <h2 className="font-semibold text-slate-800">{t('تاريخ السائقين')}</h2>
        </div>
        {canEdit && (
          <Button type="button" variant="outline" size="sm" onClick={() => setDialog({ mode: 'create' })}>
            <Plus className="h-4 w-4 ms-2" />
            {t('إضافة فترة سابقة')}
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {t('الفترة الحالية تتغير من «السائق الافتراضي» في بيانات المركبة. لا يرتبط السائق بمركبتين في نفس الوقت.')}
      </p>

      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
        {isLoading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : !periods?.length ? (
          <p className="p-6 text-center text-sm text-slate-400">{t('لا توجد فترات سائقين')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t('السائق')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('من')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('إلى')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('ملاحظات')}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {periods.map((period) => (
                <tr key={period.id} data-testid={`driver-period-${period.id}`}>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className="font-medium text-slate-800">{period.driver?.name ?? `#${period.driver_id}`}</span>
                    {period.driver?.driver_code && (
                      <span className="ms-2 text-xs text-slate-400" dir="ltr">
                        {period.driver.driver_code}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatBusinessDateTime(period.started_at)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {period.is_open ? <CurrentPill /> : formatBusinessDateTime(period.ended_at)}
                  </td>
                  <td className="px-3 py-2 text-slate-600 max-w-[16rem] truncate" title={period.notes ?? undefined}>
                    {period.notes || '—'}
                  </td>
                  <td className="px-3 py-2">
                    {canEdit && (
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          title={t('تعديل')}
                          aria-label={t('تعديل الفترة')}
                          onClick={() => setDialog({ mode: 'edit', period })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {!period.is_open && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            title={t('حذف')}
                            aria-label={t('حذف الفترة')}
                            disabled={remove.isPending}
                            onClick={() => {
                              if (confirm(t('حذف هذه الفترة؟'))) remove.mutate(period.id)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {dialog && <PeriodDialog vehicleId={vehicleId} state={dialog} onClose={() => setDialog(null)} />}
    </div>
  )
}

function CurrentPill() {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset',
        'bg-[#2E9B6A]/[0.08] text-[#22774F] ring-[#2E9B6A]/15'
      )}
    >
      {t('حتى الآن')}
    </span>
  )
}

function PeriodDialog({
  vehicleId,
  state,
  onClose,
}: {
  vehicleId: number
  state: NonNullable<DialogState>
  onClose: () => void
}) {
  const editing = state.mode === 'edit' ? state.period : null
  const isOpenPeriod = editing?.is_open ?? false
  const save = useSaveVehicleDriverAssignment(vehicleId)
  const [driverId, setDriverId] = useState<number | null>(editing?.driver_id ?? null)
  const [startedAt, setStartedAt] = useState(toBusinessDatetimeLocal(editing?.started_at))
  const [endedAt, setEndedAt] = useState(toBusinessDatetimeLocal(editing?.ended_at))
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = () => {
    const next: Record<string, string> = {}
    if (!driverId) next.driver_id = t('هذا الحقل مطلوب')
    if (!startedAt) next.started_at = t('هذا الحقل مطلوب')
    if (!isOpenPeriod && !endedAt) next.ended_at = t('هذا الحقل مطلوب')
    if (!isOpenPeriod && startedAt && endedAt && endedAt <= startedAt) next.ended_at = t('النهاية يجب أن تكون بعد البداية')
    setErrors(next)
    if (Object.keys(next).length > 0 || !driverId) return

    save.mutate(
      {
        assignmentId: editing?.id,
        data: {
          driver_id: driverId,
          started_at: businessDatetimeLocalToIso(startedAt) ?? startedAt,
          ended_at: isOpenPeriod ? null : businessDatetimeLocalToIso(endedAt),
          notes: notes.trim() || null,
        },
      },
      {
        onSuccess: onClose,
        onError: (error) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k, m[0] ?? ''])))
        },
      }
    )
  }

  const error = (key: string) => (errors[key] ? <p className="text-xs text-red-600">{errors[key]}</p> : null)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('تعديل فترة السائق') : t('إضافة فترة سابقة')}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>{t('السائق')}</Label>
            {/* The current period's driver follows the vehicle form; past periods may name a driver no longer active. */}
            <TransportDriverSelect value={driverId} onChange={setDriverId} activeOnly={false} disabled={isOpenPeriod} />
            {isOpenPeriod && (
              <p className="text-[11.5px] text-slate-400">{t('لتغيير السائق الحالي عدّل «السائق الافتراضي» في بيانات المركبة')}</p>
            )}
            {error('driver_id')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="period_start">{t('من')}</Label>
            <DateInput
              id="period_start"
              type="datetime-local"
              className="input w-full"
              dir="ltr"
              value={startedAt}
              max={endedAt || undefined}
              onChange={(e) => setStartedAt(e.target.value)}
            />
            {error('started_at')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="period_end">{t('إلى')}</Label>
            {isOpenPeriod ? (
              <div className="flex h-10 items-center">
                <CurrentPill />
              </div>
            ) : (
              <DateInput
                id="period_end"
                type="datetime-local"
                className="input w-full"
                dir="ltr"
                value={endedAt}
                min={startedAt || undefined}
                onChange={(e) => setEndedAt(e.target.value)}
              />
            )}
            {error('ended_at')}
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="period_notes">{t('ملاحظات')}</Label>
            <textarea
              id="period_notes"
              className="input w-full min-h-[64px]"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            {error('notes')}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="button" disabled={save.isPending} onClick={submit}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {t('حفظ')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
