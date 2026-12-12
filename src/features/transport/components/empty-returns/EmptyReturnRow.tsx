import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileCheck2, Loader2, Paperclip, Pencil, Truck, Undo2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { ContainerReturnDate } from '../shared/ContainerReturnDate'
import { formatTransportDate, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import {
  downloadEmptyReturnProof,
  TRANSPORT_EMPTY_RETURN_PERMISSIONS,
  useUploadEmptyReturnProof,
} from '../../hooks/useTransportEmptyReturns'
import {
  EMPTY_RETURN_PROOF_ACCEPT,
  type TransportEmptyReturnRow,
} from '../../types/transportEmptyReturn.type'
import { EmptyReturnTripDialog } from './EmptyReturnTripDialog'
import { EmptyReturnConfirmDialog, EmptyReturnUndoDialog } from './EmptyReturnConfirmDialog'
import { t } from '@/i18n/t'

/** Status chips follow the identity: green done, amber attention, navy moving, steel pending. */
const STATE_STYLES: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-700 ring-slate-200',
  returning: 'bg-navy-50 text-navy-800 ring-navy-200',
  at_yard: 'bg-sky-50 text-sky-800 ring-sky-200',
  awaiting_proof: 'bg-amber-50 text-amber-800 ring-amber-200',
  returned: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
}

const ACTION = 'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50'
const PRIMARY = `${ACTION} bg-navy-700 text-white hover:bg-navy-800`
const SECONDARY = `${ACTION} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`

export function EmptyReturnRow({ row }: { row: TransportEmptyReturnRow }) {
  const [tripOpen, setTripOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [undoOpen, setUndoOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const upload = useUploadEmptyReturnProof()
  const hasPermission = useAuthStore((auth) => auth.hasPermission)
  const canDecide =
    hasPermission(TRANSPORT_TRIP_PERMISSIONS.store) || hasPermission(TRANSPORT_EMPTY_RETURN_PERMISSIONS.confirm)

  const state = row.state
  const confirmation = row.confirmation ?? null
  const returned = state === 'awaiting_proof' || state === 'returned'
  const emptyTrip = row.empty_trip ?? null

  return (
    <tr className="align-top hover:bg-slate-50/60">
      <td className="px-3 py-3">
        <p dir="ltr" className="text-right font-mono text-[13px] font-semibold text-slate-900">
          {row.container_number}
        </p>
        <p className="mt-0.5 text-[11.5px] text-slate-500">
          {[row.container_size, row.container_type].filter(Boolean).join(' · ') || '—'}
        </p>
      </td>

      <td className="px-3 py-3">
        {row.transport_order ? (
          <Link
            to={`/transport/orders/${row.transport_order.id}`}
            className="font-mono text-[13px] font-semibold text-navy-700 hover:underline"
          >
            {row.shipment?.transaction_number ?? row.transport_order.order_number}
          </Link>
        ) : (
          <span className="font-mono text-[13px] font-semibold text-slate-800">
            {row.shipment?.transaction_number ?? '—'}
          </span>
        )}
        <p className="mt-0.5 max-w-[180px] truncate text-[11.5px] text-slate-500" title={row.client?.name ?? ''}>
          {row.client?.name ?? '—'}
        </p>
      </td>

      <td className="px-3 py-3">
        <p className="text-[13px] tabular-nums text-slate-700">
          {row.delivered_at ? formatTransportDateTime(row.delivered_at) : '—'}
        </p>
        {row.delivery_trip ? (
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            <Link
              to={`/transport/trips/${row.delivery_trip.id}`}
              dir="ltr"
              className="font-mono text-slate-600 hover:text-navy-700 hover:underline"
            >
              {row.delivery_trip.trip_number}
            </Link>
            {row.delivery_trip.driver?.name || row.delivery_trip.carrier?.name ? (
              <span> · {row.delivery_trip.driver?.name ?? row.delivery_trip.carrier?.name}</span>
            ) : null}
          </p>
        ) : null}
      </td>

      <td className="px-3 py-3">
        {returned ? (
          <div>
            <p className="text-[13px] tabular-nums text-slate-700">
              {confirmation?.returned_on ? formatTransportDate(confirmation.returned_on) : '—'}
            </p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {confirmation?.direct ? t('تأكيد مباشر') : t('برحلة فارغ')}
            </p>
          </div>
        ) : (
          <ContainerReturnDate date={row.return_due_date} />
        )}
      </td>

      <td className="px-3 py-3">
        <span
          className={cn(
            'inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset',
            STATE_STYLES[state] ?? STATE_STYLES.pending
          )}
        >
          {row.state_label}
        </span>
        {emptyTrip && !returned ? (
          <p className="mt-1 text-[11.5px] text-slate-500">
            <Link
              to={`/transport/trips/${emptyTrip.id}`}
              dir="ltr"
              className="font-mono text-slate-600 hover:text-navy-700 hover:underline"
            >
              {emptyTrip.trip_number}
            </Link>
            <span> · {emptyTrip.destination_label}</span>
            {state === 'returning' && emptyTrip.status_label ? <span> · {emptyTrip.status_label}</span> : null}
          </p>
        ) : null}
        {emptyTrip?.yard_reason && !returned ? (
          <p className="mt-1 max-w-[220px] text-[11.5px] text-slate-600" title={emptyTrip.yard_reason}>
            <span className="font-semibold">{t('سبب الساحة:')}</span>{' '}
            <span className="line-clamp-2">{emptyTrip.yard_reason}</span>
          </p>
        ) : null}
        {emptyTrip ? (
          <p className="mt-1 text-[11px] font-semibold text-amber-800">{t('تُحتسب على العميل')}</p>
        ) : null}
        {confirmation?.direct && (confirmation.movement?.driver || confirmation.movement?.carrier) ? (
          <p className="mt-1 text-[11px] text-slate-500">
            {t('نُقل بدون رحلة (ليس على حساب العميل):')}{' '}
            {confirmation.movement?.driver
              ? [confirmation.movement.driver.name, confirmation.movement.vehicle?.plate_number].filter(Boolean).join(' / ')
              : confirmation.movement?.carrier?.name}
          </p>
        ) : null}
        {returned ? (
          <p className="mt-1 max-w-[200px] truncate text-[11.5px] text-slate-500" title={confirmation?.proof_name ?? ''}>
            {confirmation?.has_proof ? (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
                {confirmation.proof_name}
              </span>
            ) : (
              t('لم يُرفع إيميل الرجوع بعد')
            )}
          </p>
        ) : null}
      </td>

      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1.5">
          {(state === 'pending' || state === 'at_yard') && canDecide ? (
            <button type="button" className={PRIMARY} onClick={() => setTripOpen(true)}>
              <Truck className="h-3.5 w-3.5" />
              {t('إجراء الفارغ')}
            </button>
          ) : null}

          {state === 'returning' && emptyTrip ? (
            <Link to={`/transport/trips/${emptyTrip.id}`} className={SECONDARY}>
              <Truck className="h-3.5 w-3.5" />
              {t('متابعة الرحلة')}
            </Link>
          ) : null}

          {returned ? (
            <>
              <Can permission={TRANSPORT_EMPTY_RETURN_PERMISSIONS.confirm}>
                <button
                  type="button"
                  className={confirmation?.has_proof ? SECONDARY : PRIMARY}
                  disabled={upload.isPending}
                  onClick={() => fileInput.current?.click()}
                >
                  {upload.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Paperclip className="h-3.5 w-3.5" />
                  )}
                  {confirmation?.has_proof ? t('استبدال الإثبات') : t('رفع الإثبات')}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept={EMPTY_RETURN_PROOF_ACCEPT}
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) upload.mutate({ id: row.id, file })
                  }}
                />
              </Can>
              {confirmation?.has_proof ? (
                <button type="button" className={SECONDARY} onClick={() => downloadEmptyReturnProof(row.id)}>
                  <Download className="h-3.5 w-3.5" />
                  {t('الإثبات')}
                </button>
              ) : null}
              <Can permission={TRANSPORT_EMPTY_RETURN_PERMISSIONS.confirm}>
                <button
                  type="button"
                  className={SECONDARY}
                  onClick={() => setEditOpen(true)}
                  title={t('تعديل تاريخ الإرجاع أو الملاحظات')}
                  aria-label={t('تعديل')}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </Can>
              {confirmation?.direct ? (
                <Can permission={TRANSPORT_EMPTY_RETURN_PERMISSIONS.undo}>
                  <button
                    type="button"
                    className={SECONDARY}
                    onClick={() => setUndoOpen(true)}
                    title={t('إلغاء التأكيد')}
                    aria-label={t('إلغاء التأكيد')}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                  </button>
                </Can>
              ) : null}
            </>
          ) : null}
        </div>

        {tripOpen ? (
          <EmptyReturnTripDialog
            row={row}
            open={tripOpen}
            onOpenChange={setTripOpen}
            onChooseConfirm={() => {
              setTripOpen(false)
              setConfirmOpen(true)
            }}
          />
        ) : null}
        {confirmOpen ? (
          <EmptyReturnConfirmDialog row={row} mode="confirm" open={confirmOpen} onOpenChange={setConfirmOpen} />
        ) : null}
        {editOpen ? (
          <EmptyReturnConfirmDialog row={row} mode="edit" open={editOpen} onOpenChange={setEditOpen} />
        ) : null}
        {undoOpen ? <EmptyReturnUndoDialog row={row} open={undoOpen} onOpenChange={setUndoOpen} /> : null}
      </td>
    </tr>
  )
}
