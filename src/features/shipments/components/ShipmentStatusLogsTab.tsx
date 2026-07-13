import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Clock } from 'lucide-react'
import { useStatusLogs, useAddStatusLog } from '../hooks/useStatusLogs'
import { statusLogSchema, type StatusLogInput } from '../schemas/shipment.schema'
import { useShipmentStatuses } from '@/features/master-data/hooks/useShipmentStatuses'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { ShipmentStatusBadge } from './ShipmentStatusBadge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const STATUS_TYPE_OPTIONS = [
  { value: 'shipment', label: 'حالة الشحنة' },
  { value: 'clearance', label: 'حالة التخليص' },
  { value: 'vessel', label: 'حالة الناقلة' },
] as const

const STATUS_TYPE_LABELS: Record<string, string> = {
  shipment: 'حالة الشحنة',
  clearance: 'حالة التخليص',
  vessel: 'حالة الناقلة',
}

interface ShipmentStatusLogsTabProps {
  shipmentId: number
}

export function ShipmentStatusLogsTab({ shipmentId }: ShipmentStatusLogsTabProps) {
  const { data: logs, isLoading, isError } = useStatusLogs(shipmentId)
  const { mutate: addStatusLog, isPending } = useAddStatusLog(shipmentId)

  const listParams = { per_page: 100 }
  const { data: shipmentStatuses } = useShipmentStatuses(listParams)
  const { data: clearanceStatuses } = useClearanceStatuses(listParams)
  const { data: vesselStatuses } = useVesselStatuses(listParams)

  const {
    register,
    handleSubmit,
    watch,
    resetField,
    reset,
    formState: { errors },
  } = useForm<StatusLogInput>({
    resolver: zodResolver(statusLogSchema),
    defaultValues: { status_type: 'shipment' },
  })

  const statusType = watch('status_type')

  useEffect(() => {
    resetField('status_id')
  }, [statusType, resetField])

  const statusOptions =
    statusType === 'shipment'
      ? shipmentStatuses?.data
      : statusType === 'clearance'
        ? clearanceStatuses?.data
        : vesselStatuses?.data

  const onSubmit = (data: StatusLogInput) => {
    addStatusLog(data, {
      onSuccess: () => reset({ status_type: 'shipment' }),
    })
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="card p-4 space-y-4"
      >
        <h3 className="font-semibold text-slate-800">إضافة سجل حالة</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>نوع الحالة</Label>
            <select {...register('status_type')} className={selectClassName}>
              {STATUS_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.status_type && (
              <p className="text-sm text-red-500">{errors.status_type.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>الحالة</Label>
            <select
              key={statusType}
              {...register('status_id', { valueAsNumber: true })}
              className={selectClassName}
            >
              <option value="" disabled>
                اختر الحالة
              </option>
              {statusOptions?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name_ar}
                </option>
              ))}
            </select>
            {errors.status_id && (
              <p className="text-sm text-red-500">{errors.status_id.message}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-1">
            <Label>ملاحظات</Label>
            <textarea
              {...register('notes')}
              className="w-full border rounded-md px-3 py-2 min-h-[38px] text-sm bg-background"
              placeholder="ملاحظات اختيارية..."
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            إضافة سجل
          </Button>
        </div>
      </form>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : isError ? (
        <div className="card p-12 text-center">
          <Clock className="h-10 w-10 text-red-300 mx-auto mb-3" />
          <h3 className="font-semibold text-red-600 mb-1">تعذّر تحميل سجل الحالات</h3>
          <p className="text-sm text-slate-400">
            حدث خطأ أثناء جلب السجلات. حاول تحديث الصفحة.
          </p>
        </div>
      ) : !logs?.length ? (
        <div className="card p-12 text-center">
          <Clock className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-600 mb-1">لا توجد سجلات</h3>
          <p className="text-sm text-slate-400">
            سجّل تغييرات حالة الشحنة أو التخليص أو الناقلة
          </p>
        </div>
      ) : (
        <div className="relative pr-6 space-y-0">
          <div className="absolute top-2 bottom-2 right-[11px] w-0.5 bg-slate-200" />
          {[...logs].reverse().map((log) => (
            <div key={log.id} className="relative pb-6 last:pb-0">
              <div className="absolute right-0 top-1.5 w-6 h-6 rounded-full bg-white border-2 border-navy-600 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-navy-600" />
              </div>
              <div className="mr-10 card p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-secondary text-xs">
                      {STATUS_TYPE_LABELS[log.status_type] ?? log.status_type}
                    </span>
                    {(log.status?.name_ar || log.status_name) && (
                      <ShipmentStatusBadge
                        label={log.status?.name_ar ?? log.status_name ?? ''}
                        color={log.status?.color ?? '#475569'}
                      />
                    )}
                  </div>
                  <span className="text-xs text-slate-500 flex-shrink-0">
                    {new Date(log.created_at).toLocaleDateString('ar-SA')}
                  </span>
                </div>
                {log.notes && (
                  <p className="text-sm text-slate-600">{log.notes}</p>
                )}
                {log.creator && (
                  <p className="text-xs text-slate-400 mt-1">بواسطة: {log.creator.name}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
