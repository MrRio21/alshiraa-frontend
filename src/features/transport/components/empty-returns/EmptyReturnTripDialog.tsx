import { useState } from 'react'
import { CheckCircle2, Loader2, Truck, Warehouse } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { PlaceSelect } from '@/features/places/components/PlaceSelect'
import { CarrierSelect } from '../shared/CarrierSelect'
import { TransportTripFleetAssignment } from '../trips/TransportTripFleetAssignment'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import {
  TRANSPORT_EMPTY_RETURN_PERMISSIONS,
  useCreateEmptyReturnTrip,
} from '../../hooks/useTransportEmptyReturns'
import type {
  TransportEmptyLegDestination,
  TransportEmptyReturnRow,
} from '../../types/transportEmptyReturn.type'
import type { TransportMovementExecutionInput } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface EmptyReturnTripDialogProps {
  row: TransportEmptyReturnRow
  open: boolean
  onOpenChange: (open: boolean) => void
  /** "Already handed back": the parent opens the confirmation instead. */
  onChooseConfirm?: () => void
}

type EmptyDecision = TransportEmptyLegDestination | 'confirm'

const SEGMENT =
  'flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ring-1 ring-inset'
const SEGMENT_ON = 'bg-navy-700 text-white ring-navy-700'
const SEGMENT_OFF = 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'

const MIN_REASON = 3

/**
 * What happens to the empty after the customer: hand it back (often the same
 * truck right after unloading), take it to our yard first — which needs the
 * reason it is not handed back — or confirm it is already back.
 */
export function EmptyReturnTripDialog({ row, open, onOpenChange, onChooseConfirm }: EmptyReturnTripDialogProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canPlanTrip = hasPermission(TRANSPORT_TRIP_PERMISSIONS.store)
  const canConfirm = hasPermission(TRANSPORT_EMPTY_RETURN_PERMISSIONS.confirm) && Boolean(onChooseConfirm)

  const fromYard = row.state === 'at_yard'
  const delivery = row.delivery_trip ?? null
  const deliveryFleet = delivery?.driver?.name
    ? [delivery.driver.name, delivery.vehicle?.plate_number].filter(Boolean).join(' / ')
    : delivery?.carrier?.name ?? null
  // From our yard a different truck usually takes it; at the customer the
  // same one often waits for the unloading.
  const canReuseFleet = !fromYard && Boolean(deliveryFleet)

  const [decision, setDecision] = useState<EmptyDecision | null>(null)
  const [companyYardId, setCompanyYardId] = useState<number | null>(null)
  // Where the empty is handed back: any port, yard or city.
  const [returnPlaceId, setReturnPlaceId] = useState<number | null>(null)
  const [yardReason, setYardReason] = useState('')
  const [sameFleet, setSameFleet] = useState(canReuseFleet)
  const [execution, setExecution] = useState<TransportMovementExecutionInput>('internal')
  const [driverId, setDriverId] = useState<number | null>(null)
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [carrierId, setCarrierId] = useState<number | null>(null)
  const [chargeToClient, setChargeToClient] = useState(false)
  const [startNow, setStartNow] = useState(canReuseFleet)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useCreateEmptyReturnTrip()

  const destination: TransportEmptyLegDestination | null =
    decision === 'empty_return' || decision === 'company_yard' ? decision : null

  const options: Array<{ value: EmptyDecision; icon: LucideIcon; title: string; hint: string }> = []
  if (canPlanTrip) {
    options.push({
      value: 'empty_return',
      icon: Truck,
      title: fromYard ? t('إرجاع الفارغ من الساحة') : t('إرجاع الفارغ'),
      hint: t('رحلة تسلّم الفارغ — يُسجَّل الإرجاع عند إكمالها'),
    })
    if (!fromYard) {
      options.push({
        value: 'company_yard',
        icon: Warehouse,
        title: t('نقل الفارغ إلى ساحتنا'),
        hint: t('لن يُرجع الآن — يلزم ذكر السبب'),
      })
    }
  }
  if (canConfirm) {
    options.push({
      value: 'confirm',
      icon: CheckCircle2,
      title: t('تم إرجاعه بالفعل'),
      hint: t('بدون رحلة منا — سجّل تاريخ الإرجاع والإثبات'),
    })
  }

  function choose(value: EmptyDecision) {
    setFormError(null)
    if (value === 'confirm') {
      onChooseConfirm?.()
      return
    }
    setDecision(value)
  }

  function submit() {
    if (!destination) {
      setFormError(t('اختر ماذا ستفعل بالفارغ'))
      return
    }
    if (destination === 'empty_return' && !returnPlaceId) {
      setFormError(t('اختر مكان إرجاع الفارغ'))
      return
    }
    if (destination === 'company_yard' && !companyYardId) {
      setFormError(t('اختر ساحة الشركة'))
      return
    }
    if (destination === 'company_yard' && yardReason.trim().length < MIN_REASON) {
      setFormError(t('اكتب سبب عدم إرجاع الفارغ مباشرة'))
      return
    }
    if (!sameFleet && execution === 'internal' && (!driverId || !vehicleId) && startNow) {
      setFormError(t('اختر السائق والمركبة لبدء الرحلة الآن'))
      return
    }
    if (!sameFleet && execution === 'external' && !carrierId && startNow) {
      setFormError(t('اختر شركة النقل لبدء الرحلة الآن'))
      return
    }
    setFormError(null)

    mutate(
      {
        id: row.id,
        data: {
          destination_type: destination,
          company_yard_id: destination === 'company_yard' ? companyYardId : null,
          delivery_place_id: destination === 'empty_return' ? returnPlaceId : null,
          yard_reason: destination === 'company_yard' ? yardReason.trim() : null,
          same_fleet: sameFleet,
          execution_type: sameFleet ? undefined : execution,
          driver_id: !sameFleet && execution === 'internal' ? driverId : null,
          vehicle_id: !sameFleet && execution === 'internal' ? vehicleId : null,
          carrier_id: !sameFleet && execution === 'external' ? carrierId : null,
          charge_to_client: chargeToClient,
          start_now: startNow,
          notes: notes.trim() || null,
        },
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{t('إجراء الفارغ')}</DialogTitle>
          <DialogDescription>
            {t('الحاوية')}{' '}
            <span dir="ltr" className="font-mono font-semibold text-slate-700">
              {row.container_number}
            </span>{' '}
            — {fromYard ? t('في ساحتنا') : t('عند العميل')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-sm font-medium text-slate-700">{t('ماذا ستفعل بالفارغ؟')}</legend>
            <div className="grid gap-2" role="radiogroup">
              {options.map((option) => {
                const Icon = option.icon
                const selected = decision === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`empty-decision-${option.value}`}
                    onClick={() => choose(option.value)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl px-3 py-2.5 text-start ring-1 ring-inset transition-colors',
                      selected
                        ? 'bg-navy-50 ring-2 ring-navy-600'
                        : 'bg-white ring-slate-200 hover:bg-slate-50'
                    )}
                  >
                    <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', selected ? 'text-navy-700' : 'text-slate-400')} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-slate-800">{option.title}</span>
                      <span className="block text-[11.5px] text-slate-500">{option.hint}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {destination === 'empty_return' ? (
            <div className="space-y-1.5 rounded-xl border border-slate-200 p-3">
              <Label>
                {t('مكان إرجاع الفارغ')} <span className="text-red-600">*</span>
              </Label>
              <PlaceSelect value={returnPlaceId} onChange={setReturnPlaceId} />
            </div>
          ) : null}

          {destination === 'company_yard' ? (
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <div className="space-y-1.5">
                <Label>{t('الساحة')}</Label>
                <YardSelect
                  value={companyYardId}
                  onChange={setCompanyYardId}
                  allowEmpty
                  emptyLabel={t('— اختر الساحة —')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`empty-yard-reason-${row.id}`}>
                  {t('سبب عدم إرجاع الفارغ مباشرة')} <span className="text-red-600">*</span>
                </Label>
                <textarea
                  id={`empty-yard-reason-${row.id}`}
                  className="input min-h-[72px]"
                  value={yardReason}
                  onChange={(event) => setYardReason(event.target.value)}
                  placeholder={t('مثال: لا يوجد موعد إرجاع اليوم، ساحة الخط مغلقة…')}
                />
              </div>
            </div>
          ) : null}

          {destination ? (
            <>
              <div className="space-y-2">
                <Label>{t('من ينقلها')}</Label>
                {canReuseFleet ? (
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 px-3 py-2">
                    <Checkbox
                      className="mt-0.5"
                      checked={sameFleet}
                      onChange={(event) => {
                        setSameFleet(event.target.checked)
                        if (!event.target.checked) setStartNow(false)
                      }}
                    />
                    <span className="text-[13px] text-slate-700">
                      {t('نفس سائق التسليم')}
                      <span className="block text-[11.5px] text-slate-500">{deliveryFleet}</span>
                    </span>
                  </label>
                ) : null}

                {!sameFleet ? (
                  <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={cn(SEGMENT, execution === 'internal' ? SEGMENT_ON : SEGMENT_OFF)}
                        onClick={() => setExecution('internal')}
                      >
                        {t('نقل داخلي')}
                      </button>
                      <button
                        type="button"
                        className={cn(SEGMENT, execution === 'external' ? SEGMENT_ON : SEGMENT_OFF)}
                        onClick={() => setExecution('external')}
                      >
                        {t('ناقل خارجي')}
                      </button>
                    </div>
                    {execution === 'internal' ? (
                      <TransportTripFleetAssignment
                        driverId={driverId}
                        vehicleId={vehicleId}
                        onDriverChange={setDriverId}
                        onVehicleChange={setVehicleId}
                        standalone
                        dense
                      />
                    ) : (
                      <CarrierSelect value={carrierId} onChange={setCarrierId} withActiveContract />
                    )}
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <Checkbox checked={chargeToClient} onChange={(event) => setChargeToClient(event.target.checked)} />
                  {t('تُحتسب على العميل كرسوم إضافية')}
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <Checkbox checked={startNow} onChange={(event) => setStartNow(event.target.checked)} />
                  {destination === 'empty_return'
                    ? t('ابدأ الرحلة الآن — الفارغ في الطريق')
                    : t('ابدأ الرحلة الآن')}
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`empty-trip-notes-${row.id}`}>{t('ملاحظات')}</Label>
                <textarea
                  id={`empty-trip-notes-${row.id}`}
                  className="input min-h-[64px]"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t('اختياري')}
                />
              </div>
            </>
          ) : null}

          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            {t('إلغاء')}
          </Button>
          {destination ? (
            <Button type="button" onClick={submit} disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {startNow ? t('إنشاء وبدء الرحلة') : t('إنشاء الرحلة')}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
