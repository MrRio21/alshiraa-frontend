import { useMemo, useState } from 'react'
import { Check, Circle, Loader2, RefreshCw, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { shipmentKeys } from '@/lib/query-keys'
import {
  useTransferShipmentStage,
  useTransportReadiness,
} from '../../hooks/useClearanceWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { entityName } from '../../utils/shipmentDetailPresentation'
import { formatShipmentNumber, HOUSE_BL_LABEL, STAGE_LABELS, showsHouseBl } from '../../utils/shipmentLabels'
import { getPaymentResponsibilityLabel } from '../../utils/paymentResponsibility'
import {
  buildTransportReadinessChecklist,
  isShipmentTransportReady,
  isTransportOperationalStage,
  shipmentTransportStatusPresentation,
  toneBadgeClass,
  type TransportFixTab,
} from '../../utils/transportReadinessPresentation'
import { isTransportNotRequired } from '../../utils/shipmentTransportRequirement'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface TransportReadinessCardProps {
  shipment: Shipment
  enabled?: boolean
  onNavigateTab?: (tab: TransportFixTab) => void
}

export function TransportReadinessCard({
  shipment,
  enabled = true,
  onNavigateTab,
}: TransportReadinessCardProps) {
  const shipmentId = shipment.id
  const queryClient = useQueryClient()
  const { data, isLoading, isFetching, isError, error, refetch } = useTransportReadiness(
    shipmentId,
    enabled
  )
  const { mutate: transfer, isPending } = useTransferShipmentStage(shipmentId, {
    getSuccessMessage: () => t('تم التحويل إلى مرحلة النقل'),
  })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [transferError, setTransferError] = useState<string | null>(null)

  const ready = isShipmentTransportReady(data)
  const transportNotRequired = isTransportNotRequired(shipment)
  const status = shipmentTransportStatusPresentation({
    stage: shipment.current_stage,
    ready,
    transportNotRequired,
  })
  const checklist = useMemo(
    () =>
      transportNotRequired
        ? []
        : buildTransportReadinessChecklist(
            data,
            shipment.payment_responsibility != null
              ? String(shipment.payment_responsibility)
              : null
          ),
    [data, shipment.payment_responsibility, transportNotRequired]
  )
  const unmet = checklist.filter((item) => !item.met)
  const met = checklist.filter((item) => item.met)
  const canTransfer = ready && shipment.current_stage === 'follow_up' && !transportNotRequired
  const operational = isTransportOperationalStage(shipment.current_stage) && !transportNotRequired
  const summary = shipment.transport_summary
  const order = summary?.order

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.documentRequirements(shipmentId) })
    void refetch()
  }

  const submitTransfer = () => {
    setTransferError(null)
    transfer(
      { to_stage: 'transport' },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
        },
        onError: (err) => {
          const fields = getValidationErrors(err)
          const missingCodes = fields?.missing_requirements
          if (missingCodes?.length) {
            setTransferError(`متطلبات ناقصة: ${missingCodes.join('، ')}`)
            return
          }
          setTransferError(getErrorMessage(err, t('فشل التحويل إلى النقل')))
        },
      }
    )
  }

  if (isLoading) {
    return (
      <section className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-12">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </section>
    )
  }

  if (isError) {
    return (
      <section className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4">
        <p className="text-sm text-red-700">
          {getErrorMessage(error, t('تعذر تحميل جاهزية النقل لهذه الشحنة.'))}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={refresh}>
          
          {t('إعادة المحاولة')}
        </Button>
      </section>
    )
  }

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">{t('حالة النقل لهذه المعاملة')}</h2>
              <span
                className={cn(
                  'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
                  toneBadgeClass(status.tone)
                )}
              >
                {t(status.label)}
              </span>
            </div>
            <p className="text-xs text-slate-500">{status.hint}</p>
            <p className="font-mono text-[11px] text-slate-400" dir="ltr">
              #{shipmentId} · {formatShipmentNumber(shipment)} ·{' '}
              {t(STAGE_LABELS[shipment.current_stage]) ?? shipment.current_stage}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Can permission="shipment-transport-readiness.show">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={refresh}
              >
                {isFetching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                
                {t('تحديث')}
              </Button>
            </Can>
            {canTransfer ? (
              <Can permission="shipment-stages.transfer">
                <Button
                  type="button"
                  className="btn-primary h-8"
                  onClick={() => {
                    setTransferError(null)
                    setConfirmOpen(true)
                  }}
                >
                  <Truck className="h-3.5 w-3.5" />
                  
                  {t('تحويل إلى النقل')}
                </Button>
              </Can>
            ) : null}
            {order?.id ? (
              <Link
                to={`/transport/orders/${order.id}`}
                className="btn-secondary btn-sm"
              >
                
                {t('أمر النقل')} {order.order_number ?? `#${order.id}`}
              </Link>
            ) : operational ? (
              <Link
                to={`/transport/work-queue`}
                className="btn-secondary btn-sm"
              >
                
                {t('قائمة عمل النقل')}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-b border-slate-100 bg-slate-100 sm:grid-cols-5">
          <MetaCell label={t('العميل')} value={entityName(shipment.client, shipment.client_id)} />
          <MetaCell label={t('البوليصة')} value={shipment.bl_number?.trim() || '—'} mono />
          {showsHouseBl(shipment.cargo_form) ? (
            <MetaCell
              label={HOUSE_BL_LABEL}
              value={shipment.secondary_bl_number?.trim() || '—'}
              mono
            />
          ) : null}
          <MetaCell
            label={t('أمر النقل')}
            value={
              order
                ? `${order.order_number ?? `#${order.id}`}${
                    order.status_label ? ` · ${order.status_label}` : ''
                  }`
                : '—'
            }
            mono={Boolean(order)}
          />
          <MetaCell
            label={t('آخر حالة رحلة')}
            value={
              summary?.latest_trip_status_label ??
              summary?.latest_trip_client_status_label ??
              '—'
            }
          />
        </div>

        {!operational ? (
          <div className="px-4 py-3">
            {unmet.length === 0 && met.length === 0 ? (
              <p className="text-sm text-slate-500">
                {ready
                  ? t('لا توجد متطلبات ناقصة من تقييم الجاهزية.')
                  : t('لم تُرجع واجهة الجاهزية بنوداً تفصيلية بعد.')}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ChecklistColumn
                  title={`ناقص (${unmet.length})`}
                  empty={t('لا نواقص')}
                  items={unmet}
                  unmet
                  onNavigateTab={onNavigateTab}
                />
                <ChecklistColumn
                  title={`مكتمل (${met.length})`}
                  empty="—"
                  items={met}
                  unmet={false}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="px-4 py-3 text-sm text-slate-600">
            
            {t('الجاهزية اكتملت سابقاً. تفاصيل التنفيذ مرتبطة بأمر النقل والرحلات أدناه لنفس الشحنة #')}
            {shipmentId}.
          </div>
        )}
      </section>

      <Dialog open={confirmOpen} onOpenChange={(open) => !isPending && setConfirmOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('تأكيد التحويل إلى النقل')}</DialogTitle>
            <DialogDescription>
              
              {t('التحويل يدوي بعد اكتمال الجاهزية، ولا يُنشئ أمر نقل أو رحلة تلقائياً.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>
              
              {t('المعاملة:')}{' '}
              <span className="font-mono font-medium">{formatShipmentNumber(shipment)}</span>
            </p>
            <p>{t('العميل:')} {entityName(shipment.client, shipment.client_id)}</p>
            <p>{t('مسؤولية السداد:')} {getPaymentResponsibilityLabel(shipment)}</p>
            <p>{t('حالة الجاهزية:')} {ready ? t('جاهزة') : t('غير جاهزة')}</p>
            {transferError ? (
              <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
                {transferError}
              </p>
            ) : null}
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setConfirmOpen(false)}
            >
              
              {t('إلغاء')}
            </Button>
            <Button type="button" className="btn-primary" disabled={isPending} onClick={submitTransfer}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('تأكيد التحويل')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function MetaCell({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="min-w-0 bg-white px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p
        className={cn(
          'mt-0.5 break-words text-sm font-medium text-slate-800',
          mono && 'font-mono text-xs'
        )}
        title={value}
      >
        {value}
      </p>
    </div>
  )
}

function ChecklistColumn({
  title,
  empty,
  items,
  unmet,
  onNavigateTab,
}: {
  title: string
  empty: string
  items: ReturnType<typeof buildTransportReadinessChecklist>
  unmet: boolean
  onNavigateTab?: (tab: TransportFixTab) => void
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-slate-600">{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-1">
          {items.map((item) => {
            const row = (
              <>
                {unmet ? (
                  <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                ) : (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                )}
                <span>{t(item.label)}</span>
              </>
            )
            if (unmet && onNavigateTab) {
              return (
                <li key={`${item.code}-${t(item.label)}`}>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.fixTab)}
                    className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-start text-sm text-amber-900 hover:bg-amber-50"
                  >
                    {row}
                  </button>
                </li>
              )
            }
            return (
              <li
                key={`${item.code}-${t(item.label)}`}
                className={cn(
                  'flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm',
                  unmet ? 'text-amber-900' : 'text-emerald-900'
                )}
              >
                {row}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
