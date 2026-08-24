import { BAYAN_STATUS_LABELS } from '../../utils/shipmentLabels'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { BayanStatus, Shipment } from '../../types/shipment.type'
import { DetailRow } from './DetailRow'

export const BAYAN_NOT_RECORDED_LABEL = 'لم يُسجّل بعد'

interface BayanDisplayCardProps {
  shipment: Shipment
  hideStatus?: boolean
  /** Operation/correction: رقم البيان only, no status/dates/controls. */
  numberOnly?: boolean
}

export function formatBayanNumberDisplay(value: string | null | undefined): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : BAYAN_NOT_RECORDED_LABEL
}

export function BayanDisplayCard({
  shipment,
  hideStatus = false,
  numberOnly = false,
}: BayanDisplayCardProps) {
  const raw = shipment.bayan_number
  const hasBayan = Boolean(raw?.trim())
  const numberValue = formatBayanNumberDisplay(raw)

  if (numberOnly) {
    return (
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-1">البيان</h2>
        <DetailRow label="رقم البيان" value={numberValue} />
        {isOperationStage(shipment) && (
          <p className="text-xs text-slate-500">
            تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="card p-6 space-y-3">
      <h2 className="font-semibold text-slate-800 mb-1">البيان</h2>
      {hasBayan ? (
        <>
          <DetailRow label="رقم البيان" value={raw} />
          {!hideStatus && (
            <DetailRow
              label="حالة البيان"
              value={
                shipment.bayan_status
                  ? BAYAN_STATUS_LABELS[shipment.bayan_status as BayanStatus]
                  : '—'
              }
            />
          )}
          <DetailRow label="تاريخ البيان" value={shipment.bayan_date || '—'} />
          <DetailRow label="تاريخ البيان (هجري)" value={shipment.bayan_date_hijri || '—'} />
        </>
      ) : (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md p-3">
          لم تتم إضافة رقم البيان بعد
        </p>
      )}
      {isOperationStage(shipment) && (
        <p className="text-xs text-slate-500">
          تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.
        </p>
      )}
    </div>
  )
}
